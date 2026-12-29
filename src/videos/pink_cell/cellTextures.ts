// Hand-painted procedural Canvas2D textures for Baker-Miller Pink Cell Short (1979)
// Follows claude-animated-shorts textures.md: flat color fields, thin crisp seams, lifted clean tones.
import * as THREE from "three";

const mk = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
};

const toTex = (c: HTMLCanvasElement, rx = 1, ry = 1) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};

/** Painted cinderblock prison cell wall (used for both cool grey AND vibrant Baker-Miller Pink #ff91af) */
export function cellWallTex(base: string, mortar: string, hi = "rgba(255,255,255,0.10)") {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const bh = 64, bw = 128;
  for (let row = 0; row < 8; row++) {
    const y = row * bh;
    const off = (row % 2) * (bw / 2);
    for (let x = -bw; x < 512 + bw; x += bw) {
      const bx = x + off;
      if (((row * 7 + Math.round(bx / bw)) % 3) === 0) {
        ctx.fillStyle = hi;
        ctx.fillRect(bx + 3, y + 3, bw - 6, bh - 6);
      } else if (((row * 5 + Math.round(bx / bw)) % 4) === 1) {
        ctx.fillStyle = "rgba(40,30,50,0.06)";
        ctx.fillRect(bx + 3, y + 3, bw - 6, bh - 6);
      }
      ctx.strokeStyle = mortar;
      ctx.lineWidth = 4;
      ctx.strokeRect(bx, y, bw, bh);
    }
  }
  return toTex(c, 2, 1.5);
}

/** Clean painted concrete slab floor */
export function cellFloorTex(base = "#b8bec9", seam = "#6f7787") {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);
  ctx.strokeStyle = seam;
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);
  return toTex(c, 3, 3);
}

/** Warm cream-sage study office wall (matching approved HybridRoomTest palette) */
export function officeWallTex() {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#dce6da";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 28, 370);
  ctx.fillStyle = "#6f9694";
  ctx.fillRect(0, 368, 512, 144);
  ctx.fillStyle = "#f2ecde";
  ctx.fillRect(0, 358, 512, 14);
  ctx.strokeStyle = "#4d706e";
  ctx.lineWidth = 4;
  for (let x = 16; x < 512; x += 128) ctx.strokeRect(x, 386, 96, 100);
  return toTex(c, 2, 1);
}

/** Warm ochre wood plank floor for office */
export function officeFloorTex() {
  const { c, ctx } = mk(512, 512);
  const tones = ["#d9a468", "#cf985c", "#e0ad73", "#c88f54"];
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, y, 512, 64);
    ctx.fillStyle = "#6e3e1c";
    ctx.fillRect(0, y, 512, 3);
  }
  return toTex(c, 3, 3);
}

/** Crisp diegetic wall plaque (SEATTLE · 1979, SHADE P-618, etc.) */
export function plaqueTex(top: string, main: string, bg: string, fg: string, accent: string) {
  const { c, ctx } = mk(512, 224);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(10, 10, 492, 204, 24); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = "#1e1424"; ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.roundRect(18, 18, 476, 62, [16, 16, 0, 0]); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(top, 256, 62);
  ctx.fillStyle = fg;
  ctx.font = "bold 62px sans-serif";
  ctx.fillText(main, 256, 164);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Dynamic diegetic digital/wall clock canvas updater */
export function drawClockCanvas(ctx: CanvasRenderingContext2D, timeStr: string, alertRed: boolean) {
  ctx.fillStyle = alertRed ? "#5e1c24" : "#222938";
  ctx.beginPath(); ctx.roundRect(10, 10, 492, 204, 26); ctx.fill();
  ctx.lineWidth = 12; ctx.strokeStyle = alertRed ? "#ff5c4d" : "#1e1424"; ctx.stroke();
  ctx.fillStyle = alertRed ? "#ffd4cf" : "#b8c7de";
  ctx.font = "bold 32px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(alertRed ? "LIMIT PASSED" : "CELL TIMER", 256, 62);
  ctx.fillStyle = alertRed ? "#ff6b5b" : "#73f0c8";
  ctx.font = "bold 92px monospace";
  ctx.fillText(timeStr, 256, 164);
}

/** Dynamic diegetic DAY counter board (DAY 1 -> DAY 156 · 0 FIGHTS) */
export function drawDayCanvas(ctx: CanvasRenderingContext2D, day: number) {
  ctx.fillStyle = "#fff8fb";
  ctx.beginPath(); ctx.roundRect(10, 10, 492, 236, 26); ctx.fill();
  ctx.lineWidth = 12; ctx.strokeStyle = "#1e1424"; ctx.stroke();
  ctx.fillStyle = "#2ec46a";
  ctx.beginPath(); ctx.roundRect(18, 18, 476, 66, [18, 18, 0, 0]); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 38px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("0 VIOLENT FIGHTS", 256, 64);
  ctx.fillStyle = "#1e1424";
  ctx.font = "bold 88px sans-serif";
  ctx.fillText(`DAY ${day}`, 256, 184);
}

/** Researcher's diegetic 3D chalkboard ("NO EXTRA GUARDS") */
export function officeBoardTex() {
  const { c, ctx } = mk(768, 512);
  ctx.fillStyle = "#24453d";
  ctx.fillRect(0, 0, 768, 512);
  ctx.strokeStyle = "#f2c249";
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 24, 720, 464);
  ctx.fillStyle = "#f5efe1";
  ctx.font = "bold 62px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("NO EXTRA GUARDS", 384, 150);
  // Crossed-out lock icon + paint bucket arrow
  ctx.strokeStyle = "#ff6b5b";
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(240, 310, 72, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(190, 260); ctx.lineTo(290, 360); ctx.stroke();
  ctx.fillStyle = "#f5efe1";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText("LOCK", 240, 326);
  ctx.strokeStyle = "#f2c249";
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(335, 310); ctx.lineTo(435, 310);
  ctx.moveTo(410, 282); ctx.lineTo(440, 310); ctx.lineTo(410, 338); ctx.stroke();
  ctx.fillStyle = "#ff91af";
  ctx.beginPath(); ctx.roundRect(475, 255, 130, 110, 14); ctx.fill();
  ctx.strokeStyle = "#f5efe1";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = "#1e1424";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("P-618?", 540, 322);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Transparent chalk/charcoal tally marks decal for grey cell wall */
export function tallyMarksTex() {
  const { c, ctx } = mk(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const drawGroup = (ox: number, oy: number, count: number, slash: boolean) => {
    const gap = 22;
    const h = 68;
    for (let i = 0; i < count; i++) {
      const x = ox + i * gap;
      const tilt = ((i * 17 + ox) % 9) - 4;
      const yTop = oy + (((i * 13 + oy) % 7) - 3);
      const yBot = yTop + h + (((i * 11) % 7) - 3);
      // Dark carved shadow
      ctx.strokeStyle = "rgba(25, 28, 38, 0.72)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x + tilt * 0.6, yTop);
      ctx.lineTo(x - tilt * 0.6, yBot);
      ctx.stroke();
      // Subtle chalk highlight
      ctx.strokeStyle = "rgba(240, 244, 252, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + tilt * 0.6 - 1.5, yTop + 1);
      ctx.lineTo(x - tilt * 0.6 - 1.5, yBot - 1);
      ctx.stroke();
    }
    if (slash) {
      ctx.strokeStyle = "rgba(25, 28, 38, 0.76)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(ox - 10, oy + h - 8);
      ctx.lineTo(ox + (count - 1) * gap + 12, oy + 12);
      ctx.stroke();
      ctx.strokeStyle = "rgba(240, 244, 252, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox - 10, oy + h - 9);
      ctx.lineTo(ox + (count - 1) * gap + 12, oy + 11);
      ctx.stroke();
    }
  };

  drawGroup(38, 36, 4, true);
  drawGroup(172, 42, 4, true);
  drawGroup(306, 34, 4, true);
  drawGroup(88, 146, 4, true);
  drawGroup(232, 148, 3, false);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Transparent bubblegum-pink paint drips and splatters decal for Shot 5 */
export function paintSplatterTex(mode: "floor" | "wall" = "floor") {
  const { c, ctx } = mk(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  if (mode === "wall") {
    // Richer wet-paint drips so they pop crisply against the bubblegum-pink cinderblock wall
    const drips = [
      { x: 96, w: 22, len: 260, col: "#d93d6f" },
      { x: 146, w: 14, len: 175, col: "#ec5383" },
      { x: 218, w: 26, len: 340, col: "#d93d6f" },
      { x: 274, w: 16, len: 210, col: "#ff5c8f" },
      { x: 348, w: 22, len: 295, col: "#c73062" },
      { x: 408, w: 14, len: 155, col: "#ec5383" },
    ];
    for (const d of drips) {
      ctx.fillStyle = d.col;
      ctx.beginPath();
      ctx.roundRect(d.x - d.w / 2, 0, d.w, d.len, [0, 0, d.w / 2, d.w / 2]);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(d.x, d.len + d.w * 0.15, d.w * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    // Top roller band
    ctx.fillStyle = "#d93d6f";
    ctx.fillRect(36, 0, 436, 44);
    // Scattered wall droplets
    const drops: [number, number, number, string][] = [
      [118, 305, 11, "#d93d6f"], [192, 130, 9, "#c73062"], [246, 370, 13, "#ec5383"],
      [310, 210, 10, "#ff5c8f"], [388, 250, 12, "#d93d6f"], [168, 225, 8, "#c73062"],
      [292, 118, 13, "#d93d6f"], [364, 345, 10, "#ec5383"],
    ];
    for (const [x, y, r, col] of drops) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Organic floor paint puddle + splatter drops
    ctx.fillStyle = "#ff6b96";
    ctx.beginPath();
    ctx.ellipse(256, 260, 128, 86, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ff91af";
    ctx.beginPath();
    ctx.ellipse(242, 248, 92, 58, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffc2d4";
    ctx.beginPath();
    ctx.ellipse(216, 232, 34, 16, -0.25, 0, Math.PI * 2);
    ctx.fill();

    // Inked outline feel around main puddle
    const drops: [number, number, number, string][] = [
      [112, 210, 18, "#ff6b96"], [94, 290, 11, "#ff91af"], [152, 355, 22, "#e95b87"],
      [392, 198, 20, "#ff6b96"], [418, 286, 14, "#ff91af"], [356, 368, 19, "#ff6b96"],
      [246, 136, 16, "#ff91af"], [312, 152, 12, "#e95b87"], [184, 156, 10, "#ff6b96"],
      [428, 228, 9, "#e95b87"], [78, 244, 8, "#ff6b96"], [278, 392, 12, "#ffa6bf"],
      [338, 124, 7, "#ff91af"], [132, 146, 9, "#ff91af"],
    ];
    for (const [x, y, r, col] of drops) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

