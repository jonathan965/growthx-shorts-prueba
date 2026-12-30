// Lightweight 3D background atmosphere upgrades toward @RicksClips3000 polish on CPU:
// 1. Painted/procedural Ambient Occlusion (AO) strips along wall-floor, wall-ceiling, corners, and under props.
// 2. Subtle procedural Canvas2D Bump Maps for cinderblock walls, concrete floors, and wood planks.
// 3. Cheap additive volumetric light planes (window shafts + hanging lamp cone).
// Zero external deps, zero heavy PBR shaders — keeps stylized two-tone cartoon look fast on CPU.
import * as THREE from "three";
import { NOINK } from "./ink";

const mk = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
};

// ---------------- 1. Painted / Procedural Ambient Occlusion ----------------
export function aoGradientTex(darkAlpha = 0.44, tint = "18, 22, 38"): THREE.CanvasTexture {
  const { c, ctx } = mk(64, 256);
  ctx.clearRect(0, 0, 64, 256);
  // Smooth ease-out falloff from bottom (y=256, dark) to top (y=0, transparent)
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0.0, `rgba(${tint}, ${darkAlpha})`);
  g.addColorStop(0.28, `rgba(${tint}, ${(darkAlpha * 0.52).toFixed(3)})`);
  g.addColorStop(0.65, `rgba(${tint}, ${(darkAlpha * 0.16).toFixed(3)})`);
  g.addColorStop(1.0, `rgba(${tint}, 0.0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export function aoContactOvalTex(darkAlpha = 0.46, tint = "18, 22, 38"): THREE.CanvasTexture {
  const { c, ctx } = mk(256, 128);
  ctx.clearRect(0, 0, 256, 128);
  const g = ctx.createRadialGradient(128, 64, 18, 128, 64, 124);
  g.addColorStop(0.0, `rgba(${tint}, ${darkAlpha})`);
  g.addColorStop(0.55, `rgba(${tint}, ${(darkAlpha * 0.55).toFixed(3)})`);
  g.addColorStop(1.0, `rgba(${tint}, 0.0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export interface RoomAOBounds {
  minX: number;
  maxX: number;
  backZ: number;
  frontZ: number;
  floorY: number;
  ceilY: number;
  alpha?: number;
}

/**
 * Adds lightweight NOINK AO gradient strips along wall-floor, wall-ceiling, and back corners.
 */
export function addRoomAO(parent: THREE.Object3D, b: RoomAOBounds): THREE.Group {
  const grp = new THREE.Group();
  const alpha = b.alpha ?? 0.42;
  const tex = aoGradientTex(alpha);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const w = b.maxX - b.minX;
  const d = b.frontZ - b.backZ;
  const h = b.ceilY - b.floorY;
  const cx = (b.minX + b.maxX) / 2;
  const cz = (b.backZ + b.frontZ) / 2;
  const cy = (b.floorY + b.ceilY) / 2;

  const mkStrip = (pw: number, ph: number, pos: [number, number, number], rot: [number, number, number]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.layers.set(NOINK);
    m.renderOrder = 1;
    grp.add(m);
  };

  const eps = 0.014;
  // Wall-floor seams (bottom dark)
  mkStrip(w, 0.46, [cx, b.floorY + 0.23, b.backZ + eps], [0, 0, 0]);
  mkStrip(d, 0.46, [b.minX + eps, b.floorY + 0.23, cz], [0, Math.PI / 2, 0]);
  mkStrip(d, 0.46, [b.maxX - eps, b.floorY + 0.23, cz], [0, -Math.PI / 2, 0]);
  // Floor bounce AO lip hugging back & side walls
  mkStrip(w, 0.34, [cx, b.floorY + eps, b.backZ + 0.17], [-Math.PI / 2, 0, Math.PI]);
  mkStrip(d, 0.34, [b.minX + 0.17, b.floorY + eps, cz], [-Math.PI / 2, 0, Math.PI / 2]);
  mkStrip(d, 0.34, [b.maxX - 0.17, b.floorY + eps, cz], [-Math.PI / 2, 0, -Math.PI / 2]);

  // Wall-ceiling seams (top dark -> flip strip upside down)
  mkStrip(w, 0.40, [cx, b.ceilY - 0.20, b.backZ + eps], [0, 0, Math.PI]);
  mkStrip(d, 0.40, [b.minX + eps, b.ceilY - 0.20, cz], [0, Math.PI / 2, Math.PI]);
  mkStrip(d, 0.40, [b.maxX - eps, b.ceilY - 0.20, cz], [0, -Math.PI / 2, Math.PI]);

  // Vertical back-left & back-right room corners
  mkStrip(h, 0.48, [b.minX + 0.24, cy, b.backZ + eps * 1.4], [0, 0, Math.PI / 2]);
  mkStrip(h, 0.48, [b.maxX - 0.24, cy, b.backZ + eps * 1.4], [0, 0, -Math.PI / 2]);
  mkStrip(h, 0.48, [b.minX + eps * 1.4, cy, b.backZ + 0.24], [0, Math.PI / 2, -Math.PI / 2]);
  mkStrip(h, 0.48, [b.maxX - eps * 1.4, cy, b.backZ + 0.24], [0, -Math.PI / 2, Math.PI / 2]);

  parent.add(grp);
  return grp;
}

// ---------------- 2. Subtle Procedural Bump Maps ----------------
function seededRng(seed: number) {
  let s = seed | 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return ((s >>> 0) / 4294967296);
  };
}

export function cinderblockBumpTex(rx = 2, ry = 1.5): THREE.CanvasTexture {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#c8c8c8";
  ctx.fillRect(0, 0, 512, 512);
  const rng = seededRng(101);
  const bh = 64, bw = 128;
  for (let row = 0; row < 8; row++) {
    const y = row * bh;
    const off = (row % 2) * (bw / 2);
    for (let x = -bw; x < 512 + bw; x += bw) {
      const bx = x + off;
      const tone = 188 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${tone},${tone},${tone})`;
      ctx.fillRect(bx + 3, y + 3, bw - 6, bh - 6);
      // Recessed mortar grooves
      ctx.strokeStyle = "#3c3c3c";
      ctx.lineWidth = 6;
      ctx.strokeRect(bx, y, bw, bh);
    }
  }
  // Faint masonry micro-grain
  for (let i = 0; i < 1600; i++) {
    const g = 140 + Math.floor(rng() * 90);
    ctx.fillStyle = `rgba(${g},${g},${g},0.28)`;
    ctx.fillRect(rng() * 512, rng() * 512, 3, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function concreteBumpTex(rx = 3, ry = 3): THREE.CanvasTexture {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#bebebe";
  ctx.fillRect(0, 0, 512, 512);
  const rng = seededRng(202);
  // Subtle slab height variation
  ctx.fillStyle = "#cbcbcb";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);
  // Fine speckle
  for (let i = 0; i < 1800; i++) {
    const g = 145 + Math.floor(rng() * 85);
    ctx.fillStyle = `rgba(${g},${g},${g},0.25)`;
    ctx.fillRect(rng() * 512, rng() * 512, 2.5, 2.5);
  }
  // Recessed slab seams
  ctx.strokeStyle = "#484848";
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function woodBumpTex(rx = 2, ry = 2): THREE.CanvasTexture {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#c0c0c0";
  ctx.fillRect(0, 0, 512, 512);
  const rng = seededRng(303);
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    ctx.fillStyle = "#4a4a4a";
    ctx.fillRect(0, y, 512, 4);
    for (let s = 0; s < 14; s++) {
      const ly = y + 6 + rng() * 52;
      const g = 140 + Math.floor(rng() * 85);
      ctx.fillStyle = `rgba(${g},${g},${g},0.30)`;
      ctx.fillRect(0, ly, 512, 2);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// ---------------- 3. Cheap Additive Volumetric Light ----------------
export function lightBeamTex(rgb = "205, 232, 255", peakAlpha = 0.20): THREE.CanvasTexture {
  const { c, ctx } = mk(256, 512);
  ctx.clearRect(0, 0, 256, 512);
  // Vertical falloff top -> bottom
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, `rgba(${rgb}, ${peakAlpha})`);
  g.addColorStop(0.28, `rgba(${rgb}, ${(peakAlpha * 0.72).toFixed(3)})`);
  g.addColorStop(0.75, `rgba(${rgb}, ${(peakAlpha * 0.22).toFixed(3)})`);
  g.addColorStop(1.0, `rgba(${rgb}, 0.0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  // Soft horizontal edge feathering via destination-in mask
  ctx.globalCompositeOperation = "destination-in";
  const m = ctx.createLinearGradient(0, 0, 256, 0);
  m.addColorStop(0.0, "rgba(255,255,255,0.0)");
  m.addColorStop(0.22, "rgba(255,255,255,0.92)");
  m.addColorStop(0.5, "rgba(255,255,255,1.0)");
  m.addColorStop(0.78, "rgba(255,255,255,0.92)");
  m.addColorStop(1.0, "rgba(255,255,255,0.0)");
  ctx.fillStyle = m;
  ctx.fillRect(0, 0, 256, 512);
  ctx.globalCompositeOperation = "source-over";

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/**
 * 2-3 layered additive translucent light shafts streaming from a window toward the room interior.
 */
export function createWindowShafts(
  origin: [number, number, number],
  target: [number, number, number],
  rgb = "198, 228, 255",
  peakAlpha = 0.14
): THREE.Group {
  const grp = new THREE.Group();
  const tex = lightBeamTex(rgb, peakAlpha);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const o = new THREE.Vector3(...origin);
  const tgt = new THREE.Vector3(...target);
  const dir = tgt.clone().sub(o);
  const len = dir.length();
  const mid = o.clone().add(tgt).multiplyScalar(0.5);

  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  const offsets: Array<[number, number, number]> = [
    [-0.18, 0.0, 1.0],
    [0.08, 0.06, 0.86],
    [0.26, -0.04, 0.94],
  ];
  for (const [ox, oz, w] of offsets) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, len), mat);
    plane.position.set(mid.x + ox, mid.y, mid.z + oz);
    plane.quaternion.copy(q);
    plane.rotateY(ox * 0.45);
    plane.layers.set(NOINK);
    plane.renderOrder = 3;
    grp.add(plane);
  }
  return grp;
}

/**
 * Soft additive volumetric cone radiating downward from a hanging lamp bulb.
 * Place slightly behind nearby wall signs (smaller z or peakAlpha <= 0.05) so plaques stay crisp.
 */
export function createLampCone(
  bulbPos: [number, number, number],
  height = 2.05,
  bottomRadius = 0.78,
  rgb = "255, 220, 152",
  peakAlpha = 0.055
): THREE.Mesh {
  const tex = lightBeamTex(rgb, peakAlpha);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const geo = new THREE.CylinderGeometry(0.16, bottomRadius, height, 24, 1, true);
  const cone = new THREE.Mesh(geo, mat);
  cone.position.set(bulbPos[0], bulbPos[1] - height / 2, bulbPos[2]);
  cone.layers.set(NOINK);
  cone.renderOrder = 3;
  return cone;
}
