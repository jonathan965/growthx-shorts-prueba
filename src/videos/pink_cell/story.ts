// Frame-accurate v2 timeline & fast-paced camera choreography (19 shots, max 2.0-3.4s each)
// "The Pink Prison Cell Experiment" (Baker-Miller Pink, 1979)
// Locked to audio/pink_cell/words.json (ElevenLabs Dan, 45.833s / 1375 frames @ 30fps).
import { PINK_CELL_FRAMES, PINK_CELL_WORDS } from "./wordsData";

export const FPS = 30;
export const TOTAL = PINK_CELL_FRAMES;
export type V3 = [number, number, number];
export type SetId = "cell" | "office";
export type MoodId = "cool" | "day" | "pink" | "golden";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };

export type ShotDef = { id: number; a: number; b: number; set: SetId; mood: MoodId; name: string };

// Strict pacing rule: NO shot longer than 3.4s (beats Michael Larson rhythm!)
export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 60,   set: "cell",   mood: "cool",   name: "Hook MCU: Shake Mug + 00:15" },          // 2.00s
  { id: 2,  a: 60,   b: 125,  set: "cell",   mood: "cool",   name: "Hook CU: Push-in Face + 00:15" },        // 2.17s
  { id: 3,  a: 125,  b: 205,  set: "cell",   mood: "cool",   name: "Seattle 1979: Bars + Walking Inmate" },  // 2.67s
  { id: 4,  a: 205,  b: 280,  set: "cell",   mood: "cool",   name: "CU: Nervous Guard Holding Key" },        // 2.50s
  { id: 5,  a: 280,  b: 365,  set: "cell",   mood: "cool",   name: "Low-Angle Two-Shot: Push / Slam" },      // 2.83s
  { id: 6,  a: 365,  b: 445,  set: "office", mood: "day",    name: "Office: Researcher + Lupa" },            // 2.67s
  { id: 7,  a: 445,  b: 525,  set: "office", mood: "day",    name: "Insert CU: Chalkboard Diagram" },        // 2.67s
  { id: 8,  a: 525,  b: 585,  set: "office", mood: "day",    name: "Central Doubt CU: Wait..." },            // 2.00s
  { id: 9,  a: 585,  b: 636,  set: "cell",   mood: "cool",   name: "Reaction: Furious Inmate Pre-Paint" },   // 1.70s
  { id: 10, a: 636,  b: 738,  set: "cell",   mood: "pink",   name: "3/4 Lateral: Guard Actively Painting" }, // 3.40s
  { id: 11, a: 738,  b: 810,  set: "cell",   mood: "pink",   name: "Insert CU: SHADE P-618 + Pink Drips" },  // 2.40s
  { id: 12, a: 810,  b: 876,  set: "cell",   mood: "pink",   name: "Reaction MCU: Smiling Guard" },          // 2.20s
  { id: 13, a: 876,  b: 948,  set: "cell",   mood: "pink",   name: "Calm Inmate: DAY 1 -> DAY 156" },        // 2.40s
  { id: 14, a: 948,  b: 1016, set: "cell",   mood: "pink",   name: "Tight Reaction: Proud / 0 Fights" },     // 2.27s
  { id: 15, a: 1016, b: 1085, set: "cell",   mood: "golden", name: "Golden Warning: Calm Turns Tense" },     // 2.30s
  { id: 16, a: 1085, b: 1182, set: "cell",   mood: "golden", name: "Clock CU: 24:40 -> 30:00 Red" },         // 3.23s
  { id: 17, a: 1182, b: 1254, set: "cell",   mood: "golden", name: "Low Dutch Tilt: Roaring Explosion" },    // 2.40s
  { id: 18, a: 1254, b: 1318, set: "cell",   mood: "cool",   name: "Grey Cell: Calm Wink + Mug" },           // 2.13s
  { id: 19, a: 1318, b: TOTAL,set: "cell",   mood: "cool",   name: "Loop Match Frame 0" },                   // 1.90s
];

export const XFADE: Record<number, number> = { 6: 6, 9: 5, 10: 6, 15: 6, 18: 6 };

export const TRIG = {
  HOOK_SLAM: 2,    // 0.07s crisp hook kick
  SLAMMED: 293,    // "slammed"
  WAIT: 529,       // "Wait..."
  MIXED: 643,      // "mixed"
  BUBBLEGUM: 730,  // "bubblegum"
  PINK: 862,       // "Pink"
  ZERO: 957,       // "zero"
  TWIST: 1029,     // "twist"
  THIRTY: 1170,    // "thirty"
  ROARED: 1221,    // "roared"
};

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) {
      return [
        { id: s.id - 1, alpha: 1 },
        { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) },
      ];
    }
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// 7-frame sign-flipping impact kicks per claude-animated-shorts motion.md
const KICKS: [number, number][] = [
  [TRIG.HOOK_SLAM / FPS, 1.1],
  [TRIG.SLAMMED / FPS, 1.2],
  [TRIG.ROARED / FPS, 1.35],
];

export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export type Cam = { pos: V3; look: V3; fov: number; roll: number };
const pushIn = (pos: V3, look: V3, fov: number, roll: number, u: number, amt = 0.08): Cam => ({
  pos: [
    pos[0] + (look[0] - pos[0]) * amt * u,
    pos[1] + (look[1] - pos[1]) * amt * u,
    pos[2] + (look[2] - pos[2]) * amt * u,
  ],
  look, fov, roll,
});

export const camAt = (id: number, f: number): Cam => {
  const s = SHOTS[id - 1];
  const u = clamp01((f - s.a) / Math.max(1, s.b - s.a));
  let c: Cam;
  switch (id) {
    case 1: // Hook MCU: furious inmate shaking mug, 00:15 clear upper-right, blurred fg bars
      c = pushIn([0.24, 1.42, 3.45], [0.05, 1.40, -0.45], 42, -0.022, u, 0.08);
      break;
    case 2: // Fast push-in CU toward face + 00:15
      c = pushIn([0.20, 1.46, 3.22], [-0.06, 1.54, -0.55], 40, -0.015, glide(u), 0.14);
      break;
    case 3: // Seattle 1979 through blurred bars: inmate walking angrily
      c = pushIn([-0.15, 1.46, 4.45], [-0.15, 1.38, -0.50], 44, 0.012, u, 0.08);
      break;
    case 4: // CU nervous guard holding gold key
      c = pushIn([0.42, 1.50, 2.95], [0.35, 1.46, -0.22], 38, -0.025, u, 0.09);
      break;
    case 5: // Low-angle two-shot: inmate pushing/shoving vs recoiling guard
      c = pushIn([-0.32, 1.16, 4.55], [0.06, 1.34, -0.45], 45, 0.032, u, 0.09);
      break;
    case 6: // Office: researcher approaching chalkboard with lupa
      c = pushIn([0.38, 1.50, 4.75], [0.05, 1.40, -0.55], 44, -0.015, u, 0.08);
      break;
    case 7: // Close-up insert on 3D chalkboard (NO EXTRA GUARDS)
      c = pushIn([0.46, 2.12, 1.98], [0.62, 2.18, -2.26], 42, 0.012, u, 0.11);
      break;
    case 8: // Central Doubt CU: Wait...
      c = pushIn([0.22, 1.48, 3.25], [-0.15, 1.42, -0.35], 40, 0.078, u, 0.10);
      break;
    case 9: // Quick reaction cut: furious inmate pre-paint
      c = pushIn([0.16, 1.44, 3.35], [-0.16, 1.44, -0.35], 41, -0.025, u, 0.08);
      break;
    case 10: // 3/4 Lateral: guard actively painting grey -> pink live!
      c = pushIn([-2.05, 1.54, 3.05], [0.22, 1.32, -0.88], 44, 0.015, u, 0.10);
      break;
    case 11: // Close-up insert: SHADE P-618 + wet pink drips
      c = pushIn([0.62, 2.02, 1.65], [1.05, 2.06, -2.26], 42, -0.018, u, 0.10);
      break;
    case 12: // Reaction MCU: smiling guard
      c = pushIn([-0.82, 1.48, 3.15], [-0.22, 1.44, -0.35], 41, 0.018, u, 0.08);
      break;
    case 13: // Calm inmate in bright pink cell, DAY 1 -> DAY 156
      c = pushIn([0.14, 1.48, 4.65], [-0.04, 1.30, -0.50], 44, -0.015, u, 0.07);
      break;
    case 14: // Tighter proud calm reaction + DAY 156 clear
      c = pushIn([0.18, 1.46, 3.72], [-0.02, 1.44, -0.50], 42, 0.012, u, 0.09);
      break;
    case 15: // Golden-hour warning beat: calm turning tense
      c = pushIn([-0.14, 1.46, 3.95], [-0.08, 1.40, -0.45], 42, 0.032, u, 0.09);
      break;
    case 16: // Clock CU: 24:40 -> 30:00 LIMIT PASSED
      c = pushIn([0.58, 2.50, 0.92], [0.72, 2.48, -2.28], 42, 0.026, u, 0.14);
      break;
    case 17: // Low-angle dutch tilt through blurred bars: roaring explosion
      c = pushIn([-0.68, 0.96, 3.95], [0.02, 1.48, -0.50], 44, 0.082, u, 0.10);
      break;
    case 18: // Grey cell calm wink + mug
      c = pushIn([0.18, 1.46, 3.85], [-0.10, 1.38, -0.45], 42, -0.012, u, 0.07);
      break;
    case 19: // Seamless loop match to Frame 0
    default:
      c = pushIn([0.24, 1.42, 3.45], [0.05, 1.40, -0.45], 42, -0.022, 1 - u, 0.07);
      break;
  }
  const a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d);
  const h = Math.hypot(d[0], d[2]) || 1;
  const m = (4.2 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.008 };
};

export const dofAt = (id: number): number => {
  switch (id) {
    case 1: case 2: case 17: case 19: return 11;
    case 4: case 8: case 11: case 16: return 13;
    case 3: case 6: case 9: case 10: case 12: return 9;
    case 7: return 5;
    case 5: case 13: case 14: case 15: case 18: return 8;
    default: return 8;
  }
};

// ---------------- Subtitle grouping (clean 1-3 words, matching anim-cartoon subtitulos.js) ----------------
export interface SubGroup { text: string; start: number; end: number; until: number; }
const END_PUNCT = /[.!?…:;,)»"]$/;

let cachedSubs: SubGroup[] | null = null;
export function getSubtitleGroups(): SubGroup[] {
  if (cachedSubs) return cachedSubs;
  const groups: SubGroup[] = [];
  let i = 0;
  while (i < PINK_CELL_WORDS.length) {
    const g = [PINK_CELL_WORDS[i]];
    let len = PINK_CELL_WORDS[i].word.length;
    while (g.length < 3 && i + g.length < PINK_CELL_WORDS.length) {
      const prev = g[g.length - 1];
      const next = PINK_CELL_WORDS[i + g.length];
      const short = next.word.length <= 3 || prev.word.length <= 3;
      if (!short || len + next.word.length > 10 || next.start - prev.end > 0.16 || END_PUNCT.test(prev.word)) break;
      g.push(next);
      len += next.word.length;
    }
    groups.push({ text: g.map((w) => w.word).join(" "), start: g[0].start, end: g[g.length - 1].end, until: g[g.length - 1].end + 0.12 });
    i += g.length;
  }
  for (let k = 0; k < groups.length - 1; k++) {
    if (groups[k + 1].start - groups[k].end <= 0.35) groups[k].until = groups[k + 1].start;
  }
  cachedSubs = groups;
  return groups;
}

export function subtitleAt(t: number): string {
  const gs = getSubtitleGroups();
  for (let i = 0; i < gs.length; i++) {
    if (t >= gs[i].start && t < gs[i].until) return gs[i].text;
  }
  return "";
}

export function blinkAt(f: number, seed: number): number {
  const period = 56 + (seed * 11) % 24;
  const k = (f + seed * 19) % period;
  if (k === 0 || k === 3) return 0.5;
  if (k === 1 || k === 2) return 1.0;
  return 0;
}
