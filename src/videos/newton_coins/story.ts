// 20-shot strict <= 3.0s choreography for NewtonCoinsShort (46.033s, 1381 frames @ 30fps)
// Locked to real ElevenLabs Dan timings in wordsData.ts.
import { NEWTON_COINS_FRAMES, NEWTON_COINS_WORDS } from "./wordsData";

export const FPS = 30;
export const TOTAL = NEWTON_COINS_FRAMES; // 1381 frames (46.033s)

export type MoodId = "office" | "workshop" | "mint" | "golden";
export type SetId = "office" | "workshop" | "mint";

export interface ShotDef {
  id: number;
  t0: number;
  t1: number;
  f0: number;
  f1: number;
  set: SetId;
  mood: MoodId;
  dof: number;
  cam0: [number, number, number];
  look0: [number, number, number];
  cam1: [number, number, number];
  look1: [number, number, number];
  roll?: number;
  fov?: number;
}

const mkShot = (
  id: number,
  t0: number,
  t1: number,
  set: SetId,
  mood: MoodId,
  dof: number,
  cam0: [number, number, number],
  look0: [number, number, number],
  cam1: [number, number, number],
  look1: [number, number, number],
  roll = 0,
  fov = 42
): ShotDef => ({
  id,
  t0,
  t1,
  f0: Math.round(t0 * FPS),
  f1: Math.round(t1 * FPS),
  set,
  mood,
  dof,
  cam0,
  look0,
  cam1,
  look1,
  roll,
  fov,
});

export const SHOTS: ShotDef[] = [
  // S01 [0.00-2.00s] (2.00s): Frame 0 Hook + Silver Coin Throw/Impact on oak desk!
  mkShot(1,  0.00,  2.00, "office",   "office",   10, [0.16, 1.46, 3.65],  [0.02, 1.24, -0.45],  [0.08, 1.42, 3.38],  [0.04, 1.22, -0.45], -0.018, 42),
  // S02 [2.00-3.90s] (1.90s): Cut < 2.5s! Low 3/4 Dutch tilt on Newton inspecting smooth silver coin
  mkShot(2,  2.00,  3.90, "office",   "office",   12, [-1.35, 1.24, 2.75], [-0.15, 1.28, -0.35], [-1.15, 1.28, 2.48], [-0.10, 1.28, -0.35], 0.032, 40),
  // S03 [3.90-5.22s] (1.32s): Desk close-up of smooth silver coin stack + ledger ("sixteen ninety-six?")
  mkShot(3,  3.90,  5.22, "office",   "office",   16, [0.95, 1.40, 1.62],  [0.12, 0.94, 0.12],   [0.78, 1.34, 1.38],  [0.12, 0.92, 0.12], -0.02, 38),
  // S04 [5.22-7.74s] (2.52s): Macro hero spinning REAL SILVER coin
  mkShot(4,  5.22,  7.74, "mint",     "mint",     15, [0.00, 1.56, 2.25],  [0.00, 1.38, 0.00],   [0.24, 1.50, 1.98],  [0.00, 1.38, 0.00], 0.015, 36),
  // S05 [7.74-10.59s] (2.85s): Dark Workshop (Recipe 3) — thief reveals uneven smooth coin
  mkShot(5,  7.74, 10.59, "workshop", "workshop", 12, [0.55, 1.48, 3.45],  [-0.08, 1.22, -0.45], [0.30, 1.40, 3.05],  [-0.05, 1.22, -0.45], -0.022, 42),
  // S06 [10.59-13.30s] (2.71s): Tight 3/4 workshop — thief actively FILING silver coin + dropping silver dust!
  mkShot(6, 10.59, 13.30, "workshop", "workshop", 13, [-1.12, 1.40, 3.05], [-0.08, 1.18, -0.25], [-0.94, 1.36, 2.75], [-0.06, 1.16, -0.25], 0.025, 41),
  // S07 [13.30-15.67s] (2.37s): Thief pouring silver dust bowl toward melting crucible ("OLD SILVER")
  mkShot(7, 13.30, 15.67, "workshop", "workshop", 12, [1.18, 1.44, 2.95],  [-0.08, 1.16, -0.35], [0.95, 1.38, 2.68],  [-0.05, 1.14, -0.35], -0.02, 42),
  // S08 [15.67-18.01s] (2.34s): Office Chalkboard ("LIGHTER COINS · FULL VALUE")
  mkShot(8, 15.67, 18.01, "office",   "office",    9, [0.18, 1.62, 3.72],  [-0.05, 1.54, -1.55], [0.08, 1.62, 3.42],  [-0.05, 1.54, -1.55], 0.0, 42),
  // S09 [18.01-19.73s] (1.72s): Dramatic low Dutch tilt — "England's economy cracked."
  mkShot(9, 18.01, 19.73, "office",   "office",   13, [-0.92, 1.14, 3.05], [0.02, 1.24, -0.45],  [-0.72, 1.18, 2.78], [0.02, 1.24, -0.45], -0.052, 41),
  // S10 [19.73-22.21s] (2.48s): Central Doubt ("Wait…") — Newton with magnifying glass + "1 mm MISSING?"
  mkShot(10, 19.73, 22.21, "mint",    "mint",     12, [-0.12, 1.52, 3.35], [0.02, 1.38, -0.45],  [0.05, 1.48, 3.00],  [0.02, 1.38, -0.45], 0.012, 41),
  // S11 [22.21-24.68s] (2.47s): Mint side-angle reveal of "1660s · MILLED EDGE" plaque
  mkShot(11, 22.21, 24.68, "mint",    "mint",     11, [1.22, 1.48, 3.18],  [-0.12, 1.48, -0.95], [1.02, 1.48, 2.88],  [-0.12, 1.48, -0.95], -0.016, 42),
  // S12 [24.68-27.50s] (2.82s): Mint Clerk operating stamping press (push action)
  mkShot(12, 24.68, 27.50, "mint",    "mint",     12, [-1.18, 1.38, 3.25], [0.10, 1.20, -0.45],  [-0.95, 1.36, 2.95], [0.10, 1.20, -0.45], 0.02, 42),
  // S13 [27.50-29.95s] (2.45s): MACRO 3D COMPARISON — Ridged silver coin vs smooth hammered coin (both full in frame!)
  mkShot(13, 27.50, 29.95, "mint",    "mint",     13, [0.00, 1.46, 3.22],  [0.00, 1.36, 0.00],   [-0.10, 1.44, 2.92], [0.00, 1.36, 0.00], -0.012, 40),
  // S14 [29.95-31.50s] (1.55s): Pile of old hammered silver coins circulating
  mkShot(14, 29.95, 31.50, "mint",    "mint",     14, [0.85, 1.32, 2.15],  [0.00, 0.96, 0.05],   [0.62, 1.28, 1.88],  [0.00, 0.96, 0.05], 0.022, 39),
  // S15 [31.50-34.32s] (2.82s): Warden Isaac Newton — "GREAT RECOINAGE · 1696"
  mkShot(15, 31.50, 34.32, "office",  "office",   11, [-0.14, 1.46, 3.55], [0.02, 1.36, -0.55],  [0.04, 1.46, 3.20],  [0.02, 1.36, -0.55], 0.0, 42),
  // S16 [34.32-36.90s] (2.58s): Crucible Furnace melting old silver down
  mkShot(16, 34.32, 36.90, "workshop","workshop", 12, [0.88, 1.42, 3.20],  [-0.08, 1.18, -0.45], [0.64, 1.36, 2.88],  [-0.08, 1.18, -0.45], -0.024, 41),
  // S17 [36.90-39.40s] (2.50s): GOLDEN PAYOFF (Recipe 4) — Hero ridged 3D silver coin + Newton proud!
  mkShot(17, 36.90, 39.40, "mint",    "golden",   12, [-0.52, 1.40, 3.55], [-0.02, 1.36, -0.25], [-0.32, 1.42, 3.22], [-0.02, 1.36, -0.25], 0.020, 42),
  // S18 [39.40-42.27s] (2.87s): Workshop Proof — thief tries filing a ridged rim
  mkShot(18, 39.40, 42.27, "workshop","workshop", 13, [-1.12, 1.38, 3.00], [-0.06, 1.16, -0.20], [-0.92, 1.34, 2.72], [-0.06, 1.16, -0.20], 0.022, 41),
  // S19 [42.27-44.30s] (2.03s): Mint Alert — "1 mm = CAUGHT" red plaque + ridged silver coin
  mkShot(19, 42.27, 44.30, "mint",    "mint",     11, [0.22, 1.48, 3.30],  [0.02, 1.40, -0.55],  [0.02, 1.46, 2.95],  [0.02, 1.40, -0.55], -0.015, 42),
  // S20 [44.30-46.03s] (1.73s): Loop Ending — matches Frame 0 office framing, Newton expresion: "orgulloso"!
  mkShot(20, 44.30, TOTAL / FPS, "office", "golden", 11, [0.16, 1.46, 3.65], [0.02, 1.24, -0.45], [0.12, 1.44, 3.45], [0.02, 1.24, -0.45], -0.018, 42),
];

// Programmatically enforce GROWTHx strict <= 3.0s (<= 90 frames) rule
for (const s of SHOTS) {
  const len = s.f1 - s.f0;
  if (len > 90) {
    throw new Error(`Shot ${s.id} exceeds 3.0s max (${len} frames = ${(len / FPS).toFixed(2)}s)`);
  }
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

export function shotAt(f: number): ShotDef {
  for (const s of SHOTS) {
    if (f < s.f1) return s;
  }
  return SHOTS[SHOTS.length - 1];
}

export function camAt(s: ShotDef, f: number) {
  const u = smooth((f - s.f0) / Math.max(1, s.f1 - s.f0));
  const lerp = (a: number, b: number) => a + (b - a) * u;
  return {
    pos: [lerp(s.cam0[0], s.cam1[0]), lerp(s.cam0[1], s.cam1[1]), lerp(s.cam0[2], s.cam1[2])] as [number, number, number],
    look: [lerp(s.look0[0], s.look1[0]), lerp(s.look0[1], s.look1[1]), lerp(s.look0[2], s.look1[2])] as [number, number, number],
    roll: s.roll ?? 0,
    fov: s.fov ?? 42,
  };
}

export function dofAt(id: number): number {
  return SHOTS.find((s) => s.id === id)?.dof ?? 11;
}

export function layersAt(f: number): Array<{ id: number; alpha: number }> {
  const s = shotAt(f);
  return [{ id: s.id, alpha: 1 }];
}

/** Deterministic subtle eye blink (no narrator lip-sync). */
export function blinkAt(t: number, offset = 0): number {
  const p = (t + offset) % 3.4;
  if (p < 0.08) return 1 - Math.abs(p - 0.04) / 0.04;
  return 0;
}

/** 2-3 word crisp subtitle chunks synced to real ElevenLabs Dan timestamps. */
export function subtitleAt(t: number): string {
  const ws = NEWTON_COINS_WORDS;
  if (!ws.length) return "";
  let idx = -1;
  for (let i = 0; i < ws.length; i++) {
    if (t >= ws[i].start - 0.03) idx = i;
  }
  if (idx < 0) return "";
  if (t > ws[ws.length - 1].end + 0.35) return "";
  const curLine = ws[idx].line;
  const lineWords = ws.filter((w) => w.line === curLine);
  const posInLine = lineWords.findIndex((w) => w === ws[idx]);
  const chunkSize = 3;
  const start = Math.floor(posInLine / chunkSize) * chunkSize;
  const slice = lineWords.slice(start, start + chunkSize);
  return slice.map((w) => w.word).join(" ");
}
