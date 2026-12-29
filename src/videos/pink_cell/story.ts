// Frame-accurate timeline & camera choreography for "The Pink Prison Cell Experiment" (1979)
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

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 125,  set: "cell",   mood: "cool",   name: "Hook: Frame 0 Angry Inmate" },
  { id: 2, a: 125,  b: 365,  set: "cell",   mood: "cool",   name: "Seattle 1979: Guard & Inmate" },
  { id: 3, a: 365,  b: 525,  set: "office", mood: "day",    name: "Office: Wild Idea (No Extra Guards)" },
  { id: 4, a: 525,  b: 636,  set: "office", mood: "day",    name: "Central Doubt CU: Wait..." },
  { id: 5, a: 636,  b: 876,  set: "cell",   mood: "pink",   name: "Painting Baker-Miller Pink P-618" },
  { id: 6, a: 876,  b: 1016, set: "cell",   mood: "pink",   name: "Calm Inmate: Day 156 · 0 Fights" },
  { id: 7, a: 1016, b: 1254, set: "cell",   mood: "golden", name: "Golden Twist: 30:00 Anger Returns" },
  { id: 8, a: 1254, b: TOTAL,set: "cell",   mood: "cool",   name: "Loop Ending: Matching Frame 0" },
];

export const XFADE: Record<number, number> = { 3: 6, 5: 8, 7: 8, 8: 6 };

export const TRIG = {
  HOOK_SLAM: 2,    // 0.07s crisp mug/bar slam kick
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
  [TRIG.HOOK_SLAM / FPS, 1.15],
  [TRIG.SLAMMED / FPS, 1.1],
  [TRIG.ROARED / FPS, 1.3],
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
  let c: Cam;
  switch (id) {
    case 1: // Frame 0 Hook: tighter MCU with furious inmate, 00:15 clear upper-right, blurred foreground bars
      c = pushIn([0.24, 1.42, 3.45], [0.05, 1.40, -0.45], 42, -0.022, clamp01(f / 125), 0.10);
      break;
    case 2: // Seattle 1979 two-shot: inmate + nervous guard, plaque upper-left clear of heads
      c = pushIn([-0.25, 1.50, 4.75], [0.0, 1.32, -0.45], 44, 0.015, clamp01((f - 125) / 240), 0.09);
      break;
    case 3: // Warm study office: researcher with lupa, full chalkboard NO EXTRA GUARDS clear right
      c = pushIn([0.38, 1.50, 4.95], [0.05, 1.36, -0.55], 44, -0.015, clamp01((f - 365) / 160), 0.08);
      break;
    case 4: // Central Doubt CU: researcher scratching head, dutch tilt 4.5 deg
      c = pushIn([0.22, 1.48, 3.35], [-0.12, 1.36, -0.35], 40, 0.075, clamp01((f - 525) / 111), 0.10);
      break;
    case 5: // Painting cell bubblegum pink P-618: dynamic 3/4 lateral angle across guard, roller, tray & plaque
      c = pushIn([-2.05, 1.54, 3.05], [0.20, 1.30, -0.85], 44, 0.015, clamp01((f - 636) / 240), 0.09);
      break;
    case 6: // Calm inmate in bright pink cell, both arms + DAY 156 counter 100% inside frame
      c = pushIn([0.12, 1.48, 4.65], [-0.04, 1.30, -0.5], 44, -0.015, clamp01((f - 876) / 140), 0.08);
      break;
    case 7: // Golden hour dramatic twist: low-angle dutch tilt, 30:00 red clock upper-right, roaring jump!
      c = pushIn([-0.68, 0.96, 3.95], [0.02, 1.48, -0.50], 44, 0.082, clamp01((f - 1016) / 238), 0.10);
      break;
    case 8: // Seamless loop ending matching Frame 0 framing
    default:
      c = pushIn([0.24, 1.42, 3.45], [0.05, 1.40, -0.45], 42, -0.022, 1 - clamp01((f - 1254) / 121), 0.07);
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
    case 1: return 11;
    case 2: return 7;
    case 3: return 9;
    case 4: return 13;
    case 5: return 9;
    case 6: return 9;
    case 7: return 11;
    case 8: return 11;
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

export function speechOpenAt(t: number): number {
  for (let i = 0; i < PINK_CELL_WORDS.length; i++) {
    const w = PINK_CELL_WORDS[i];
    if (t >= w.start && t <= w.end) {
      const u = (t - w.start) / Math.max(0.05, w.end - w.start);
      return 0.25 + 0.6 * Math.abs(Math.sin(u * Math.PI * 2.2));
    }
  }
  return 0;
}

export function blinkAt(f: number, seed: number): number {
  const period = 56 + (seed * 11) % 24;
  const k = (f + seed * 19) % period;
  if (k === 0 || k === 3) return 0.5;
  if (k === 1 || k === 2) return 1.0;
  return 0;
}
