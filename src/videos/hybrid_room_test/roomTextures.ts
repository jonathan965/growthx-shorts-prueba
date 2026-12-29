// Hand-painted procedural Canvas2D textures for the closed 3D study room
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

/** Warm ochre wood planks (textures.md target: L* ~65-72, thin dark brown seams) */
export function woodFloorTex() {
  const { c, ctx } = mk(512, 512);
  const tones = ["#d9a468", "#cf985c", "#e0ad73", "#c88f54"];
  const ph = 64;
  for (let row = 0; row < 8; row++) {
    const y = row * ph;
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, y, 512, ph);
    // Subtle sunlit top lip / shaded bottom lip
    ctx.fillStyle = "rgba(255,245,220,0.18)";
    ctx.fillRect(0, y, 512, 4);
    ctx.fillStyle = "rgba(85,40,12,0.14)";
    ctx.fillRect(0, y + ph - 5, 512, 5);
    // Thin plank seam
    ctx.fillStyle = "#6e3e1c";
    ctx.fillRect(0, y, 512, 3);
    // Staggered butt joint + nail dots
    const jx = ((row * 173 + 90) % 440) + 32;
    ctx.fillRect(jx, y, 3, ph);
    ctx.fillStyle = "#562e12";
    for (const dx of [-10, 12]) {
      ctx.beginPath(); ctx.arc(jx + dx, y + 16, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(jx + dx, y + ph - 16, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  return toTex(c, 3, 3);
}

/** Warm cream-sage study wall with subtle vertical stripes and wainscoting */
export function studyWallTex() {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#d9e4d8";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle broad wallpaper stripes
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  for (let x = 0; x < 512; x += 64) {
    ctx.fillRect(x, 0, 28, 370);
  }
  // Lower painted wainscot paneling
  ctx.fillStyle = "#6f9694";
  ctx.fillRect(0, 368, 512, 144);
  ctx.fillStyle = "#f2ecde";
  ctx.fillRect(0, 358, 512, 14);
  ctx.strokeStyle = "#4d706e";
  ctx.lineWidth = 4;
  for (let x = 16; x < 512; x += 128) {
    ctx.strokeRect(x, 386, 96, 100);
  }
  return toTex(c, 2, 1);
}

/** Cozy cobalt + gold patterned rug */
export function rugTex() {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#31699e";
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = "#f2c249";
  ctx.lineWidth = 22;
  ctx.strokeRect(32, 32, 448, 448);
  ctx.strokeStyle = "#f5ecd8";
  ctx.lineWidth = 6;
  ctx.strokeRect(60, 60, 392, 392);
  // Center diamond motif
  ctx.fillStyle = "#244f78";
  ctx.beginPath();
  ctx.moveTo(256, 118); ctx.lineTo(394, 256); ctx.lineTo(256, 394); ctx.lineTo(118, 256);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e86f51";
  ctx.lineWidth = 10;
  ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Diegetic 3D wall chalkboard (crisp readable text inside the 3D room, NO overlay box!) */
export function chalkboardTex() {
  const { c, ctx } = mk(768, 512);
  ctx.fillStyle = "#24453d";
  ctx.fillRect(0, 0, 768, 512);
  // Soft chalk smudge gradient
  const g = ctx.createRadialGradient(384, 240, 40, 384, 240, 380);
  g.addColorStop(0, "rgba(255,255,255,0.09)");
  g.addColorStop(1, "rgba(0,0,0,0.08)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 768, 512);

  // Header
  ctx.fillStyle = "#f5efe1";
  ctx.font = "bold 54px sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("CASE #01", 52, 86);
  ctx.strokeStyle = "#f2c249";
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(52, 108); ctx.lineTo(340, 108); ctx.stroke();

  // Simple chalk clue diagram (lock / key arrow / mystery ?)
  ctx.strokeStyle = "rgba(245,239,225,0.88)";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  // Box A
  ctx.strokeRect(64, 168, 170, 130);
  ctx.fillStyle = "#f2c249";
  ctx.font = "bold 80px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("?", 149, 260);
  // Arrow A -> B
  ctx.beginPath();
  ctx.moveTo(258, 234); ctx.lineTo(378, 234);
  ctx.moveTo(352, 210); ctx.lineTo(382, 234); ctx.lineTo(352, 258);
  ctx.stroke();
  // Circle B (keyhole)
  ctx.beginPath(); ctx.arc(470, 234, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = "#f5efe1";
  ctx.beginPath(); ctx.arc(470, 224, 16, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(460, 232); ctx.lineTo(480, 232); ctx.lineTo(486, 266); ctx.lineTo(454, 266); ctx.closePath(); ctx.fill();

  // Bottom scribbled note lines
  ctx.strokeStyle = "rgba(245,239,225,0.55)";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(64, 380); ctx.lineTo(560, 380); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(64, 424); ctx.lineTo(440, 424); ctx.stroke();
  // Red chalk pin circle
  ctx.fillStyle = "#e05a4f";
  ctx.beginPath(); ctx.arc(670, 96, 24, 0, Math.PI * 2); ctx.fill();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Cozy wood grain for desk/bookshelf */
export function warmWoodTex(base = "#a86c3e", seam = "#5c3419") {
  const { c, ctx } = mk(256, 256);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "rgba(255,235,200,0.12)";
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillRect(0, 128, 256, 64);
  ctx.strokeStyle = seam;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(256, 128); ctx.stroke();
  return toTex(c, 1, 1);
}
