// Hand-painted procedural Canvas2D textures for NewtonCoinsShort (1696 Great Recoinage)
// All coins, rims, and dust textures are strictly SILVER (never gold).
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

/** Royal Mint office wall: cream-parchment upper + classic slate-teal wainscoting */
export function mintOfficeWallTex() {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#e3dccb";
  ctx.fillRect(0, 0, 512, 512);
  // Subtle vertical plaster panels
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  for (let x = 0; x < 512; x += 64) ctx.fillRect(x, 0, 26, 360);
  // Lower wainscot paneling
  ctx.fillStyle = "#526973";
  ctx.fillRect(0, 358, 512, 154);
  ctx.fillStyle = "#c9bfa6";
  ctx.fillRect(0, 348, 512, 14);
  ctx.strokeStyle = "#36464f";
  ctx.lineWidth = 4;
  for (let x = 16; x < 512; x += 128) ctx.strokeRect(x, 378, 96, 112);
  return toTex(c, 2, 1);
}

/** Cool stone Mint workshop/press room wall */
export function mintStoneWallTex(base = "#b8c3cf", mortar = "#6b7787") {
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
        ctx.fillStyle = "rgba(255,255,255,0.09)";
        ctx.fillRect(bx + 3, y + 3, bw - 6, bh - 6);
      } else if (((row * 5 + Math.round(bx / bw)) % 4) === 1) {
        ctx.fillStyle = "rgba(25,35,55,0.07)";
        ctx.fillRect(bx + 3, y + 3, bw - 6, bh - 6);
      }
      ctx.strokeStyle = mortar;
      ctx.lineWidth = 4;
      ctx.strokeRect(bx, y, bw, bh);
    }
  }
  return toTex(c, 2, 1.5);
}

/** Dark timber plank wall for coin-clipper workshop (Recipe 3 night focal lamp) */
export function darkWorkshopWallTex() {
  const { c, ctx } = mk(512, 512);
  const tones = ["#4a3c36", "#423530", "#52433b", "#3c302c"];
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, y, 512, 64);
    ctx.fillStyle = "rgba(255,235,210,0.04)";
    ctx.fillRect(0, y + 10, 512, 10);
    ctx.fillStyle = "#261e1b";
    ctx.fillRect(0, y, 512, 4);
    // Subtle plank joints
    const jx = ((row * 173 + 90) % 440) + 32;
    ctx.fillRect(jx, y, 4, 64);
  }
  return toTex(c, 2, 1.5);
}

/** Warm oak plank floor for Royal Mint office */
export function oakFloorTex() {
  const { c, ctx } = mk(512, 512);
  const tones = ["#a67546", "#9a6b3e", "#b07d4d", "#8e6238"];
  for (let row = 0; row < 8; row++) {
    const y = row * 64;
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, y, 512, 64);
    ctx.fillStyle = "#57371d";
    ctx.fillRect(0, y, 512, 3);
  }
  return toTex(c, 3, 3);
}

/** Dark flagstone floor for thief workshop */
export function darkStoneFloorTex() {
  const { c, ctx } = mk(512, 512);
  ctx.fillStyle = "#48515e";
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillRect(256, 256, 256, 256);
  ctx.strokeStyle = "#252b36";
  ctx.lineWidth = 5;
  ctx.strokeRect(0, 0, 256, 256);
  ctx.strokeRect(256, 0, 256, 256);
  ctx.strokeRect(0, 256, 256, 256);
  ctx.strokeRect(256, 256, 256, 256);
  return toTex(c, 3, 3);
}

/** Crisp diegetic wall plaque */
export function plaqueTex(top: string, main: string, bg: string, fg: string, accent: string, subSize = 56) {
  const { c, ctx } = mk(512, 224);
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(10, 10, 492, 204, 24); ctx.fill();
  ctx.lineWidth = 10; ctx.strokeStyle = "#1e1424"; ctx.stroke();
  ctx.fillStyle = accent;
  ctx.beginPath(); ctx.roundRect(18, 18, 476, 62, [16, 16, 0, 0]); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(top, 256, 60);
  ctx.fillStyle = fg;
  ctx.font = `bold ${subSize}px sans-serif`;
  ctx.fillText(main, 256, 162);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Diegetic wooden chalkboard for "LIGHTER COINS · FULL VALUE" */
export function chalkboardTex(title: string, line1: string, line2: string) {
  const { c, ctx } = mk(640, 380);
  // Dark oak frame
  ctx.fillStyle = "#5c3b20";
  ctx.fillRect(0, 0, 640, 380);
  ctx.fillStyle = "#263830";
  ctx.fillRect(22, 22, 596, 336);
  ctx.strokeStyle = "#1e1424";
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 632, 372);

  // Subtle chalk smudge
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.beginPath(); ctx.ellipse(220, 180, 180, 90, -0.15, 0, Math.PI * 2); ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = "#f2f5f2";
  ctx.font = "bold 42px sans-serif";
  ctx.fillText(title, 320, 95);

  ctx.strokeStyle = "rgba(242,245,242,0.55)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(86, 118); ctx.lineTo(554, 118); ctx.stroke();

  // Diagram: Full silver coin vs filed coin (silver, NOT gold)
  ctx.fillStyle = "#d8e0eb";
  ctx.beginPath(); ctx.arc(195, 215, 48, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8f9bad"; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = "#3a4556"; ctx.font = "bold 30px sans-serif"; ctx.fillText("100%", 195, 226);

  ctx.fillStyle = "#f2f5f2"; ctx.font = "bold 44px sans-serif"; ctx.fillText("=", 320, 228);

  // Filed lighter silver coin (missing crescent sliver)
  ctx.fillStyle = "#cfd8e3";
  ctx.beginPath(); ctx.arc(445, 215, 40, 0.35, Math.PI * 1.92); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#e85d5d"; ctx.lineWidth = 5; ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.arc(445, 215, 48, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#3a4556"; ctx.font = "bold 26px sans-serif"; ctx.fillText("90%", 445, 224);

  ctx.fillStyle = "#dce7f2"; ctx.font = "bold 34px sans-serif"; ctx.fillText(line1, 320, 305);
  ctx.fillStyle = "#ff9d8f"; ctx.font = "bold 28px sans-serif"; ctx.fillText(line2, 320, 342);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/** Silver coin face texture (1696 English silver crown style — strictly SILVER!) */
export function silverCoinFaceTex(ridged: boolean) {
  const { c, ctx } = mk(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  // Outer silver rim
  const g = ctx.createRadialGradient(200, 180, 20, 256, 256, 250);
  g.addColorStop(0.0, "#f5f8fc");
  g.addColorStop(0.55, "#d6dee8");
  g.addColorStop(1.0, "#9aa6b8");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(256, 256, 248, 0, Math.PI * 2); ctx.fill();

  // Inner embossed ring
  ctx.strokeStyle = "#6c7787";
  ctx.lineWidth = ridged ? 12 : 8;
  ctx.beginPath(); ctx.arc(256, 256, ridged ? 210 : 196, 0, Math.PI * 2); ctx.stroke();

  if (ridged) {
    // Crisp milled rim ticks around face edge
    ctx.strokeStyle = "#485263";
    ctx.lineWidth = 6;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 222, 256 + Math.sin(a) * 222);
      ctx.lineTo(256 + Math.cos(a) * 244, 256 + Math.sin(a) * 244);
      ctx.stroke();
    }
  } else {
    // Uneven worn notches showing hand-struck clipped edge
    ctx.strokeStyle = "#7a8596";
    ctx.lineWidth = 10;
    ctx.setLineDash([18, 22]);
    ctx.beginPath(); ctx.arc(256, 256, 224, 0.2, 2.8); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Rotate -90 deg so crown & lettering stand upright on CylinderGeometry cap facing +Z
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(-Math.PI / 2);
  ctx.translate(-256, -256);

  // Stylized crown silhouette + "1696" / "OLD" mark
  ctx.fillStyle = "#5a6678";
  ctx.beginPath();
  ctx.moveTo(166, 250);
  ctx.lineTo(150, 178);
  ctx.lineTo(206, 212);
  ctx.lineTo(256, 152);
  ctx.lineTo(306, 212);
  ctx.lineTo(362, 178);
  ctx.lineTo(346, 250);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(166, 258, 180, 22);

  // Subtle specular highlight over crown
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(182, 262, 65, 8);

  ctx.fillStyle = "#485263";
  ctx.textAlign = "center";
  ctx.font = "bold 56px sans-serif";
  ctx.fillText(ridged ? "1696" : "OLD", 256, 355);
  ctx.font = "bold 28px sans-serif";
  ctx.fillText(ridged ? "MILLED SILVER" : "SMOOTH RIM", 256, 396);
  ctx.restore();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

/** Silver edge band texture showing fine grooves / lettering when ridged */
export function silverCoinEdgeTex(ridged: boolean) {
  const { c, ctx } = mk(512, 128);
  ctx.fillStyle = ridged ? "#c9d2de" : "#b8c1cf";
  ctx.fillRect(0, 0, 512, 128);
  if (ridged) {
    for (let x = 0; x < 512; x += 16) {
      ctx.fillStyle = "#eef3fa";
      ctx.fillRect(x, 0, 6, 128);
      ctx.fillStyle = "#4b5566";
      ctx.fillRect(x + 8, 0, 6, 128);
    }
    // Fine edge bevel lines
    ctx.fillStyle = "#2f3745";
    ctx.fillRect(0, 0, 512, 8);
    ctx.fillRect(0, 120, 512, 8);
  } else {
    // Uneven hammered marks
    ctx.fillStyle = "#8a94a6";
    for (let x = 20; x < 512; x += 64) {
      ctx.fillRect(x, 12, 26, 104);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** Silver filing dust pile texture */
export function silverDustTex() {
  const { c, ctx } = mk(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
  g.addColorStop(0.0, "#f2f6fc");
  g.addColorStop(0.5, "#cbd5e1");
  g.addColorStop(0.85, "#94a3b8");
  g.addColorStop(1.0, "rgba(148,163,184,0.0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(128, 128, 118, 0, Math.PI * 2); ctx.fill();
  // Shimmer speckles
  for (let i = 0; i < 65; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = Math.sqrt(i / 65) * 98;
    ctx.fillStyle = i % 2 === 0 ? "#ffffff" : "#64748b";
    ctx.fillRect(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 5, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
