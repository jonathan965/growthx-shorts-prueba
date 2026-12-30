// Deterministic frame-based 3D throw / ballistic impact / bounce / particle / micro-freeze helper
// Safe for parallel Remotion worker rendering (pure function of frame `f`).
import * as THREE from "three";
import { NOINK } from "./ink";
import { twoTone } from "./shade";

export type V3 = [number, number, number];

export interface ThrowConfig {
  /** Flight start time (seconds) */
  startTime: number;
  /** Wall/bar impact time (seconds) */
  impactTime: number;
  /** World-space launch position (e.g. actor's hand) */
  startPos: V3;
  /** World-space impact position (e.g. iron bars or wall) */
  impactPos: V3;
  /** Peak arc height added above linear path during flight (meters) */
  arcHeight?: number;
  /** Post-impact ricochet velocity [vx, vy, vz] (m/s) */
  bounceVel?: V3;
  /** Gravity magnitude (m/s^2, default 13.5 for snappy cartoon physics) */
  gravity?: number;
  /** Floor resting Y height (default 0.095) */
  floorY?: number;
  /** Bounce energy retention on floor hits (0..1) */
  floorRestitution?: number;
  /** Angular spin velocity [rx, ry, rz] (rad/s) during flight */
  spin?: V3;
  /** Hit-stop micro-freeze duration on impact (frames, default 3) */
  freezeFrames?: number;
}

/**
 * Deterministic 3-5 frame hit-stop helper:
 * holds simulation time steady during the impact freeze window, then resumes smoothly.
 */
export function impactFreezeTime(f: number, impactFrame: number, freezeFrames = 3, fps = 30): number {
  if (f < impactFrame) return f / fps;
  if (f < impactFrame + freezeFrames) return impactFrame / fps;
  return (f - freezeFrames) / fps;
}

/**
 * Sharp 3-5 frame sign-flipping camera shake on physical impact.
 */
export function impactShakeAt(
  f: number,
  impactFrame: number,
  shakeFrames = 5,
  intensity = 1.0
): { dx: number; dy: number; roll: number } {
  const n = Math.floor(f - impactFrame);
  if (n < 0 || n >= shakeFrames) return { dx: 0, dy: 0, roll: 0 };
  const decay = (1 - n / shakeFrames) ** 1.4;
  const sign = n % 2 === 0 ? 1 : -1;
  return {
    dx: sign * 0.085 * decay * intensity,
    dy: (n % 3 === 1 ? -1 : 1) * 0.055 * decay * intensity,
    roll: sign * 0.022 * decay * intensity,
  };
}

/** Stylized two-tone 3D metal prison mug matching the 2D stickman mug */
export function createMetalMug3D(color = "#b8c1cf"): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = twoTone(new THREE.MeshPhongMaterial({ color, specular: "#f4f8ff", shininess: 32 }));
  const rimMat = twoTone(new THREE.MeshLambertMaterial({ color: "#4e331f" }));

  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.102, 0.088, 0.21, 16), bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;

  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.015, 16), rimMat);
  coffee.position.y = 0.098;

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.016, 8, 16, Math.PI * 1.15), bodyMat);
  handle.position.set(0.094, 0.005, 0);
  handle.rotation.z = -Math.PI * 0.56;
  handle.castShadow = true;

  g.add(body, coffee, handle);
  return g;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: V3;
  size: number;
}

/**
 * Reusable 3D thrown projectile with ballistic arc, hit-stop squash/stretch,
 * starburst impact flash, radial gravity particles, and damped multi-bounce ricochet.
 */
export class ThrowImpactProp {
  readonly group = new THREE.Group();
  readonly projectile: THREE.Object3D;
  readonly particles: Particle[] = [];
  readonly flashRing: THREE.Mesh;
  readonly flashCore: THREE.Mesh;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(
    projectile: THREE.Object3D,
    opts?: { particleCount?: number; particleColor?: string; sparkColor?: string }
  ) {
    this.projectile = projectile;
    this.group.add(projectile);

    const pCount = opts?.particleCount ?? 14;
    const sparkCol = opts?.sparkColor ?? "#ffd966";
    const dropCol = opts?.particleColor ?? "#ff9152";
    const pGeo = new THREE.SphereGeometry(0.032, 8, 6);
    const matSpark = new THREE.MeshBasicMaterial({ color: sparkCol });
    const matDrop = new THREE.MeshBasicMaterial({ color: dropCol });
    this.disposables.push(pGeo, matSpark, matDrop);

    for (let i = 0; i < pCount; i++) {
      // Deterministic golden-angle burst distribution pointing back & outward from wall/bars
      const a = i * 2.39996 + 0.3;
      const spd = 2.0 + ((i * 37) % 10) * 0.28;
      const isSpark = i % 2 === 0;
      const mesh = new THREE.Mesh(pGeo, isSpark ? matSpark : matDrop);
      mesh.layers.set(NOINK);
      mesh.visible = false;
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel: [
          -Math.abs(Math.cos(a)) * spd * 0.9 - 0.55,
          Math.sin(a) * spd * 0.95 + 1.15,
          0.9 + ((i * 19) % 7) * 0.28,
        ],
        size: isSpark ? 0.9 + (i % 3) * 0.35 : 0.7 + (i % 2) * 0.4,
      });
    }

    // Crisp 4-frame starburst impact ring + HDR core (triggers soft BloomEffect)
    const ringGeo = new THREE.RingGeometry(0.11, 0.22, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.8, 1.55, 0.85),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
    });
    this.flashRing = new THREE.Mesh(ringGeo, ringMat);
    this.flashRing.layers.set(NOINK);
    this.flashRing.visible = false;

    const coreGeo = new THREE.SphereGeometry(0.095, 10, 8);
    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 1.9, 1.1),
      transparent: true,
      opacity: 0.95,
    });
    this.flashCore = new THREE.Mesh(coreGeo, coreMat);
    this.flashCore.layers.set(NOINK);
    this.flashCore.visible = false;

    this.disposables.push(ringGeo, ringMat, coreGeo, coreMat);
    this.group.add(this.flashRing, this.flashCore);
  }

  update(f: number, fps: number, cfg: ThrowConfig): { impacted: boolean; inFreeze: boolean } {
    const tRaw = f / fps;
    const impactFrame = Math.round(cfg.impactTime * fps);
    const freezeF = cfg.freezeFrames ?? 3;
    const arcH = cfg.arcHeight ?? 0.42;
    const g = cfg.gravity ?? 13.5;
    const floorY = cfg.floorY ?? 0.095;
    const rest = cfg.floorRestitution ?? 0.44;
    const bVel: V3 = cfg.bounceVel ?? [-2.45, 2.35, 1.35];
    const spin: V3 = cfg.spin ?? [4.5, 3.0, -16.0];

    if (tRaw < cfg.startTime) {
      this.projectile.visible = false;
      this.flashRing.visible = false;
      this.flashCore.visible = false;
      for (const p of this.particles) p.mesh.visible = false;
      return { impacted: false, inFreeze: false };
    }

    this.projectile.visible = true;
    const inFreeze = f >= impactFrame && f < impactFrame + freezeF;
    const impacted = f >= impactFrame;

    if (f < impactFrame) {
      // Phase 1: ballistic arc from startPos -> impactPos
      const dur = Math.max(0.04, cfg.impactTime - cfg.startTime);
      const u = Math.max(0, Math.min(1, (tRaw - cfg.startTime) / dur));
      const x = cfg.startPos[0] + (cfg.impactPos[0] - cfg.startPos[0]) * u;
      const y = cfg.startPos[1] + (cfg.impactPos[1] - cfg.startPos[1]) * u + 4 * arcH * u * (1 - u);
      const z = cfg.startPos[2] + (cfg.impactPos[2] - cfg.startPos[2]) * u;
      this.projectile.position.set(x, y, z);
      this.projectile.rotation.set(spin[0] * u, spin[1] * u, spin[2] * u);
      this.projectile.scale.set(1.06, 0.96, 1.0);
    } else if (inFreeze) {
      // Phase 2: crisp 3-5 frame impact hit-stop with squash & stretch
      this.projectile.position.set(...cfg.impactPos);
      this.projectile.rotation.set(spin[0], spin[1], spin[2]);
      const k = (f - impactFrame) / Math.max(1, freezeF);
      this.projectile.scale.set(0.72 + 0.14 * k, 1.28 - 0.14 * k, 1.22 - 0.10 * k);
    } else {
      // Phase 3: post-freeze ricochet + damped multi-bounce on floorY -> settle to rest
      const dt = (f - (impactFrame + freezeF)) / fps;
      let y = cfg.impactPos[1] + bVel[1] * dt - 0.5 * g * dt * dt;
      let x = cfg.impactPos[0] + bVel[0] * dt;
      let z = cfg.impactPos[2] + bVel[2] * dt;

      // Analytic bounce solver (up to 3 bounces)
      const h0 = Math.max(0, cfg.impactPos[1] - floorY);
      const tHit1 = (bVel[1] + Math.sqrt(Math.max(0, bVel[1] * bVel[1] + 2 * g * h0))) / g;
      if (dt > tHit1) {
        let rem = dt - tHit1;
        const vHit1 = Math.abs(bVel[1] - g * tHit1);
        let vy = vHit1 * rest;
        let vx = bVel[0] * 0.58;
        let vz = bVel[2] * 0.58;
        x = cfg.impactPos[0] + bVel[0] * tHit1;
        z = cfg.impactPos[2] + bVel[2] * tHit1;
        y = floorY;

        for (let b = 0; b < 3; b++) {
          const tb = (2 * vy) / g;
          if (vy < 0.25 || rem <= tb) {
            if (vy >= 0.25) {
              x += vx * rem;
              z += vz * rem;
              y = Math.max(floorY, floorY + vy * rem - 0.5 * g * rem * rem);
            } else {
              // Final gentle roll to stop
              const rollT = Math.min(rem, 0.35);
              const rollEase = rollT - (rollT * rollT) / 0.7;
              x += vx * rollEase * 0.55;
              z += vz * rollEase * 0.55;
              y = floorY;
            }
            break;
          }
          x += vx * tb;
          z += vz * tb;
          rem -= tb;
          vy *= rest;
          vx *= 0.62;
          vz *= 0.62;
        }
      }

      const rollDecay = Math.exp(-dt * 1.45);
      const spinAngle = (1 - rollDecay) * 4.8;
      this.projectile.position.set(x, y, z);
      this.projectile.rotation.set(spin[0] + spinAngle * 1.1, spin[1] + spinAngle * 0.5, Math.PI * 0.48 + spinAngle * 1.4);
      this.projectile.scale.set(1, 1, 1);
    }

    // Impact starburst flash (4 frames right on impact)
    const flashFrame = f - impactFrame;
    if (flashFrame >= 0 && flashFrame < 4) {
      const fu = flashFrame / 4;
      this.flashRing.visible = true;
      this.flashCore.visible = true;
      this.flashRing.position.set(...cfg.impactPos);
      this.flashCore.position.set(...cfg.impactPos);
      const rs = 0.75 + fu * 2.15;
      this.flashRing.scale.set(rs, rs, rs);
      this.flashCore.scale.set(1.2 - fu * 0.85, 1.2 - fu * 0.85, 1.2 - fu * 0.85);
      (this.flashRing.material as THREE.MeshBasicMaterial).opacity = 1 - fu;
      (this.flashCore.material as THREE.MeshBasicMaterial).opacity = 1 - fu;
    } else {
      this.flashRing.visible = false;
      this.flashCore.visible = false;
    }

    // Radial impact particles (visible for ~0.55s after impact)
    const pAge = (f - impactFrame) / fps;
    if (pAge >= 0 && pAge < 0.58) {
      const pu = pAge / 0.58;
      for (const p of this.particles) {
        p.mesh.visible = true;
        const px = cfg.impactPos[0] + p.vel[0] * pAge;
        const py = Math.max(0.03, cfg.impactPos[1] + p.vel[1] * pAge - 0.5 * (g * 0.75) * pAge * pAge);
        const pz = cfg.impactPos[2] + p.vel[2] * pAge;
        p.mesh.position.set(px, py, pz);
        const sc = p.size * (1 - pu * 0.88);
        p.mesh.scale.set(sc, sc, sc);
      }
    } else {
      for (const p of this.particles) p.mesh.visible = false;
    }

    return { impacted, inFreeze };
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}
