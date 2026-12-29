// HybridActor: renders anim-cartoon.zip expressive stickman (`personaje.js`) onto a high-res Canvas2D
// texture mounted on a THREE.Mesh billboard on layer NOINK (so world InkPass never double-outlines it).
// Receives subtle scene lighting tint via cardShade() while keeping the white round head crisp and bright.
import * as THREE from "three";
import { NOINK } from "./ink";
import { cardShade, blobMaterial } from "./cardshade";
import { LIENZO, crearAspecto, dibujarPersonaje, AspectoDef, EstadoPersonaje } from "./personaje.js";

export interface ActorPose {
  pos: [number, number, number];
  lado?: 1 | -1;
  salto?: number;
  estiraX?: number;
  estiraY?: number;
  rotZ?: number;
  escala?: number;
  expresion?: string;
  boca?: number;
  parpadeo?: number;
  mira?: [number, number];
  pose?: string;
  poseDe?: string | null;
  poseK?: number;
  t?: number;
  anda?: number;
  paso?: number;
  agachado?: number;
  inclinacion?: number;
  espaldas?: boolean;
  objeto?: string | null;
  mano?: "izq" | "der";
  colorObjeto?: string | null;
  /** High-level reusable animation mode (no robotic looping knee-bounce) */
  action?: "idle" | "walk" | "paint" | "shake" | "push";
  /** Walk cycles per second when action === "walk" */
  walkSpeed?: number;
}

/** Smoothly alternate through 5-6 key poses every ~0.8-1.5s so characters never look frozen */
export function poseCycle(
  t: number,
  poses: readonly string[],
  intervalSec = 1.15,
  blendSec = 0.22
): { pose: string; poseDe: string | null; poseK: number } {
  if (!poses.length) return { pose: "idle", poseDe: null, poseK: 1 };
  if (poses.length === 1) return { pose: poses[0], poseDe: null, poseK: 1 };
  const safeT = Math.max(0, t);
  const idx = Math.floor(safeT / intervalSec);
  const local = safeT - idx * intervalSec;
  const pose = poses[idx % poses.length];
  if (idx === 0 || local >= blendSec) return { pose, poseDe: null, poseK: 1 };
  const prev = poses[(idx - 1) % poses.length];
  const u = Math.max(0, Math.min(1, local / blendSec));
  const smoothK = u * u * (3 - 2 * u);
  return { pose, poseDe: prev, poseK: smoothK };
}

function makeBlobTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const g = c.getContext("2d")!;
  // White outside -> soft grey inside (multiply blend on ground)
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, 128, 128);
  const gr = g.createRadialGradient(64, 64, 8, 64, 64, 58);
  gr.addColorStop(0, "rgba(68, 62, 86, 0.55)");
  gr.addColorStop(0.6, "rgba(86, 80, 108, 0.28)");
  gr.addColorStop(1, "rgba(255, 255, 255, 0.0)");
  g.fillStyle = gr;
  g.beginPath();
  g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fill();
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.needsUpdate = true;
  return tx;
}

let sharedBlobTex: THREE.CanvasTexture | null = null;

export class HybridActor {
  readonly group = new THREE.Group();
  readonly cardGroup = new THREE.Group();
  readonly card: THREE.Mesh;
  readonly contactBlob: THREE.Mesh;
  readonly aspecto: Required<AspectoDef>;
  readonly heightM: number;
  readonly texScale: number;

  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly tex: THREE.CanvasTexture;
  private readonly mat: THREE.MeshLambertMaterial;
  private lastKey = "";

  constructor(def: AspectoDef = {}, heightM = 1.72, texScale = 1.5) {
    this.heightM = heightM;
    this.texScale = texScale;
    this.aspecto = crearAspecto({
      piel: "#ffffff",
      tinta: "#1e1424",
      brazos: "#1e1424",
      piernas: "#1e1424",
      pies: "#1e1424",
      ...def,
    });

    const cw = Math.round(LIENZO.ancho * texScale);
    const ch = Math.round(LIENZO.alto * texScale);
    this.canvas = document.createElement("canvas");
    this.canvas.width = cw;
    this.canvas.height = ch;
    this.ctx = this.canvas.getContext("2d", { willReadFrequently: true })!;

    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    this.tex.generateMipmaps = true;
    this.tex.minFilter = THREE.LinearMipmapLinearFilter;

    // Physical card sizing matching soles at y = 0
    const k = heightM / LIENZO.altura;
    const W = LIENZO.ancho * k;
    const H = LIENZO.alto * k;
    const geo = new THREE.PlaneGeometry(W, H);
    geo.translate(0, H / 2 - (LIENZO.alto - LIENZO.suelo) * k, 0);

    // Lambert card patched with cardShade so scene key light softly shapes the white stickman head
    this.mat = cardShade(
      new THREE.MeshLambertMaterial({
        map: this.tex,
        transparent: true,
        alphaTest: 0.4,
        side: THREE.DoubleSide,
      })
    );
    this.card = new THREE.Mesh(geo, this.mat);
    this.card.layers.set(NOINK);
    this.card.receiveShadow = true;
    this.card.castShadow = false;
    this.cardGroup.add(this.card);

    if (!sharedBlobTex) sharedBlobTex = makeBlobTexture();
    const blobGeo = new THREE.PlaneGeometry(1, 1);
    blobGeo.rotateX(-Math.PI / 2);
    this.contactBlob = new THREE.Mesh(blobGeo, blobMaterial(sharedBlobTex));
    this.contactBlob.layers.set(NOINK);
    this.contactBlob.renderOrder = 2;

    this.group.add(this.cardGroup, this.contactBlob);
  }

  /** Pose & redraw character purely as a function of `state` */
  update(state: ActorPose, camera: THREE.Camera) {
    const [x, y, z] = state.pos;
    const lado = state.lado ?? 1;
    const t = state.t ?? 0;
    const salto = state.salto ?? 0;
    const esc = state.escala ?? 1;
    const sx = state.estiraX ?? 1;
    const sy = state.estiraY ?? 1;
    const rotZ = state.rotZ ?? 0;

    // Minimal 1% breathing when grounded (ZERO robotic looping knee-bounce)
    const grounded = salto <= 0.001;
    const breathWave = Math.sin(t * 2.2);
    const breathY = grounded ? 1 + 0.01 * breathWave : 1;
    const breathX = grounded ? 1 - 0.004 * breathWave : 1;

    // Resolve reusable action modes
    let pose = state.pose ?? "idle";
    let anda = state.anda ?? 0;
    let paso = state.paso ?? 0;
    let inclinacion = state.inclinacion ?? 0;
    let objeto = state.objeto ?? null;
    let colorObjeto = state.colorObjeto ?? null;

    if (state.action === "walk") {
      anda = state.anda ?? 1;
      const ws = state.walkSpeed ?? 1.35;
      paso = ((t * ws) % 1 + 1) % 1;
      pose = state.pose ?? "idle";
    } else if (state.action === "paint") {
      pose = state.pose ?? "paint";
      objeto = state.objeto ?? "rodillo";
      colorObjeto = state.colorObjeto ?? "#ff91af";
      inclinacion = (state.inclinacion ?? 6) + Math.sin(t * 6.5) * 3.5;
    } else if (state.action === "shake") {
      pose = state.pose ?? "shake";
      inclinacion = (state.inclinacion ?? 11) + Math.sin(t * 22) * 2.2;
    } else if (state.action === "push") {
      pose = state.pose ?? "push";
      inclinacion = (state.inclinacion ?? 14) + Math.sin(t * 9) * 2.5;
    }

    this.cardGroup.position.set(x, y + salto, z);
    // Cylindrical billboard: only rotate on Y toward camera
    this.cardGroup.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z);
    this.card.scale.set(lado * esc * sx * breathX, esc * sy * breathY, 1);
    this.card.rotation.z = rotZ;

    const cs = Math.max(0.4, 1 - salto * 0.45) * esc * (this.heightM / 1.72);
    this.contactBlob.position.set(x, y + 0.015, z);
    this.contactBlob.scale.set(0.92 * cs, 1, 0.56 * cs);

    const drawState: EstadoPersonaje = {
      expresion: state.expresion ?? "neutro",
      // Narrator lip-sync OFF by default: fixed expression mouth unless explicitly overridden
      boca: state.boca ?? 0,
      parpadeo: state.parpadeo ?? 0,
      mira: state.mira ?? [0, 0],
      pose,
      poseDe: state.poseDe ?? null,
      poseK: state.poseK ?? 1,
      t,
      anda,
      paso,
      agachado: state.agachado ?? 0,
      inclinacion,
      espaldas: !!state.espaldas,
      objeto,
      mano: state.mano ?? "der",
      colorObjeto,
    };

    const key = JSON.stringify(drawState);
    if (key !== this.lastKey) {
      this.lastKey = key;
      this.ctx.setTransform(this.texScale, 0, 0, this.texScale, 0, 0);
      this.ctx.clearRect(0, 0, LIENZO.ancho, LIENZO.alto);
      dibujarPersonaje(this.ctx, this.aspecto, drawState);
      this.tex.needsUpdate = true;
    }
  }

  dispose() {
    this.card.geometry.dispose();
    this.mat.dispose();
    this.tex.dispose();
    this.contactBlob.geometry.dispose();
  }
}
