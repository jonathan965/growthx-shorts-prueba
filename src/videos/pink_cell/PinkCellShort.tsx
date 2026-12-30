// "The Pink Prison Cell Experiment" (Baker-Miller Pink, 1979)
// Hybrid GROWTHx Short (9:16, 1080x1920, 30 fps) — closed 3D rooms (claude-animated-shorts) +
// expressive stickman cast (anim-cartoon personaje.js) + clean Nunito Black subtitles at yFraction 0.72.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "../../hybrid/ink";
import { LensBlur } from "../../hybrid/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../../hybrid/grade";
import { TONE, CHAR, twoTone, untone } from "../../hybrid/shade";
import { HybridActor, poseCycle } from "../../hybrid/HybridActor";
import { Subtitles } from "../../hybrid/Subtitles";
import { cellWallTex, cellFloorTex, officeWallTex, officeFloorTex, plaqueTex, drawClockCanvas, drawDayCanvas, officeBoardTex, tallyMarksTex, paintSplatterTex } from "./cellTextures";
import { FPS, TOTAL, SHOTS, TRIG, MoodId, layersAt, camAt, dofAt, subtitleAt, blinkAt, clamp01, smooth } from "./story";

export const PINK_CELL_TOTAL_FRAMES = TOTAL;

type C3 = [number, number, number];
const MOODS: Record<MoodId, {
  grade: "day" | "golden";
  az: number; el: number;
  lit: C3; shade: C3; lift: C3;
  lambert: number; sideK: number; term: number; bounce: C3; sat: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  fog: string; fogNear: number; fogFar: number;
}> = {
  cool: {
    grade: "day", az: 126, el: 40,
    lit: [1.44, 1.46, 1.48], shade: [0.36, 0.38, 0.50], lift: [0.07, 0.08, 0.14],
    lambert: 0.34, sideK: 0.86, term: 0.22, bounce: [0.04, 0.04, 0.06], sat: 0.98,
    charTint: [0.98, 0.98, 1.0], charShade: 0.92, charGrad: 0.06, bodyGrad: 0.14, sideTint: [0.90, 0.91, 0.98],
    sunCol: "#f2f6ff", sunI: 2.7, sky: "#dae6f5", ground: "#8b92a0", hemiI: 0.64,
    fog: "#c5cedb", fogNear: 12, fogFar: 42,
  },
  day: {
    grade: "day", az: 132, el: 38,
    lit: [1.54, 1.48, 1.34], shade: [0.36, 0.35, 0.45], lift: [0.06, 0.07, 0.13],
    lambert: 0.34, sideK: 0.86, term: 0.20, bounce: [0.04, 0.04, 0.03], sat: 1.08,
    charTint: [1.0, 0.98, 0.96], charShade: 0.92, charGrad: 0.06, bodyGrad: 0.14, sideTint: [0.92, 0.91, 0.97],
    sunCol: "#fff4df", sunI: 2.8, sky: "#e2efff", ground: "#b89974", hemiI: 0.62,
    fog: "#cedee6", fogNear: 12, fogFar: 42,
  },
  pink: {
    grade: "day", az: 128, el: 40,
    lit: [1.56, 1.46, 1.46], shade: [0.46, 0.32, 0.42], lift: [0.08, 0.06, 0.10],
    lambert: 0.32, sideK: 0.88, term: 0.20, bounce: [0.08, 0.04, 0.06], sat: 1.12,
    charTint: [1.0, 0.97, 0.98], charShade: 0.93, charGrad: 0.06, bodyGrad: 0.12, sideTint: [0.96, 0.88, 0.94],
    sunCol: "#fff2f5", sunI: 2.75, sky: "#ffe6ed", ground: "#c996a6", hemiI: 0.65,
    fog: "#f2d3dc", fogNear: 14, fogFar: 44,
  },
  golden: {
    grade: "golden", az: 112, el: 22,
    lit: [1.58, 1.02, 0.64], shade: [0.30, 0.26, 0.48], lift: [0.07, 0.07, 0.19],
    lambert: 0.34, sideK: 0.84, term: 0.16, bounce: [0.12, 0.06, 0.05], sat: 1.14,
    charTint: [1.0, 0.91, 0.80], charShade: 0.91, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.86, 0.82, 0.97],
    sunCol: "#ffbd78", sunI: 3.4, sky: "#f2c8b8", ground: "#8a6864", hemiI: 0.58,
    fog: "#dfbeab", fogNear: 12, fogFar: 42,
  },
};

const mkMat = (color: string, map?: THREE.Texture, shiny = false) =>
  twoTone(shiny ? new THREE.MeshPhongMaterial({ color, map: map ?? null, specular: "#ffe8c2", shininess: 26 }) : new THREE.MeshLambertMaterial({ color, map: map ?? null }));

class PinkCellWorld {
  readonly root = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly cellGroup = new THREE.Group();
  readonly officeGroup = new THREE.Group();

  // Cell dynamic walls/signs (for grey -> bubblegum pink shift)
  readonly greyWallTex: THREE.CanvasTexture;
  readonly pinkWallTex: THREE.CanvasTexture;
  readonly pinkBandTex: THREE.CanvasTexture;
  readonly greyFloorTex: THREE.CanvasTexture;
  readonly pinkFloorTex: THREE.CanvasTexture;
  readonly cellWallMat: THREE.MeshLambertMaterial;
  readonly cellFloorMat: THREE.MeshLambertMaterial;
  readonly benchMat: THREE.MeshLambertMaterial;
  readonly paintBand: THREE.Mesh;

  // Storytelling & depth props
  readonly fgBars = new THREE.Group();
  readonly fgBarLeft: THREE.Mesh;
  readonly fgBarRight: THREE.Mesh;
  readonly hangingLamp = new THREE.Group();
  readonly lampBulbMat: THREE.MeshBasicMaterial;
  readonly tallyDecal: THREE.Mesh;
  readonly paintProps = new THREE.Group();
  readonly rollerGroup = new THREE.Group();
  readonly wallSplatter: THREE.Mesh;

  // Diegetic wall signs (positioned in upper corners strictly CLEAR of character heads!)
  readonly clockCanvas: HTMLCanvasElement;
  readonly clockTex: THREE.CanvasTexture;
  readonly clockMesh: THREE.Mesh;
  readonly seattleSign: THREE.Mesh;
  readonly shadeSign: THREE.Mesh;
  readonly dayCanvas: HTMLCanvasElement;
  readonly dayTex: THREE.CanvasTexture;
  readonly daySign: THREE.Mesh;

  // Actors (anim-cartoon personaje.js on NOINK cardShade billboards)
  readonly inmate: HybridActor;
  readonly guard: HybridActor;
  readonly researcher: HybridActor;

  private lastClockKey = "";
  private lastDay = -1;

  constructor() {
    this.sun = new THREE.DirectionalLight("#f2f6ff", 2.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 22;
    this.sun.shadow.camera.left = -6;
    this.sun.shadow.camera.right = 6;
    this.sun.shadow.camera.top = 6;
    this.sun.shadow.camera.bottom = -6;
    this.root.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight("#dae6f5", "#8b92a0", 0.64);
    this.root.add(this.hemi);

    this.root.add(this.cellGroup, this.officeGroup);

    // ========= 1. CLOSED 3D PRISON CELL SET =========
    this.greyWallTex = cellWallTex("#c7ced9", "#788191");
    this.pinkWallTex = cellWallTex("#ff91af", "#cc5d7d", "rgba(255,220,232,0.22)"); // Authentic Baker-Miller Pink P-618
    this.pinkBandTex = cellWallTex("#ff91af", "#cc5d7d", "rgba(255,220,232,0.22)");
    this.greyFloorTex = cellFloorTex("#b0b7c4", "#6b7385");
    this.pinkFloorTex = cellFloorTex("#f2a2b9", "#b8647e");

    this.cellWallMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: this.greyWallTex }));
    this.cellFloorMat = twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: this.greyFloorTex }));
    this.benchMat = twoTone(new THREE.MeshLambertMaterial({ color: "#969eab" }));

    const cFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), this.cellFloorMat);
    cFloor.position.set(0, -0.1, 0.2);
    cFloor.receiveShadow = true;
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 0.24), this.cellWallMat);
    cBack.position.set(0, 1.7, -2.45);
    cBack.receiveShadow = true;
    const cLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), this.cellWallMat);
    cLeft.position.set(-3.25, 1.7, 0.2);
    const cRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), this.cellWallMat);
    cRight.position.set(3.25, 1.7, 0.2);
    const cCeil = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mkMat("#dde2ea"));
    cCeil.position.set(0, 3.4, 0.2);
    this.cellGroup.add(cFloor, cBack, cLeft, cRight, cCeil);

    // Sweeping bubblegum-pink paint band used during transition shot 10 (revealing live transformation!)
    this.paintBand = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 3.2),
      new THREE.MeshBasicMaterial({ map: this.pinkBandTex })
    );
    this.paintBand.position.set(0, 1.65, -2.31);
    this.paintBand.layers.set(NOINK);
    this.paintBand.visible = false;
    this.cellGroup.add(this.paintBand);

    // High barred prison window (back-left, casting light)
    const winSky = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.72), new THREE.MeshBasicMaterial({ color: "#b6d8f8" }));
    winSky.position.set(-1.32, 2.38, -2.31);
    winSky.layers.set(NOINK);
    this.cellGroup.add(winSky);
    const barMat = mkMat("#2e3440", undefined, true);
    for (let i = -2; i <= 2; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 8), barMat);
      bar.position.set(-1.32 + i * 0.22, 2.38, -2.26);
      this.cellGroup.add(bar);
    }
    const sill = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.18), mkMat("#6c7482"));
    sill.position.set(-1.32, 1.98, -2.26);
    this.cellGroup.add(sill);

    // Concrete bunk/bench against back-left wall
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.56, 0.85), this.benchMat);
    bench.position.set(-1.15, 0.28, -1.75);
    bench.castShadow = true;
    bench.receiveShadow = true;
    this.cellGroup.add(bench);

    // Bunk mattress + folded slate blanket + pillow
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.80), mkMat("#d6dbe3"));
    mattress.position.set(-1.15, 0.63, -1.75);
    mattress.castShadow = true;
    mattress.receiveShadow = true;
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.82), mkMat("#526885"));
    blanket.position.set(-0.56, 0.74, -1.75);
    blanket.castShadow = true;
    blanket.receiveShadow = true;
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.54), mkMat("#eef1f7"));
    pillow.position.set(-1.78, 0.75, -1.75);
    pillow.rotation.set(0, 0.08, -0.05);
    pillow.castShadow = true;
    this.cellGroup.add(mattress, blanket, pillow);

    // Hanging industrial ceiling lamp + warm HDR bulb
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 8), barMat);
    cord.position.set(0, 3.04, 0);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.18, 16, 1, true),
      twoTone(new THREE.MeshLambertMaterial({ color: "#343b48", side: THREE.DoubleSide }))
    );
    shade.position.set(0, 2.66, 0);
    const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 12), barMat);
    shadeCap.position.set(0, 2.74, 0);
    this.lampBulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.28, 0.96) });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), this.lampBulbMat);
    bulb.position.set(0, 2.57, 0);
    bulb.layers.set(NOINK);
    this.hangingLamp.add(cord, shade, shadeCap, bulb);
    this.hangingLamp.position.set(0.05, 0.0, -0.75);
    this.cellGroup.add(this.hangingLamp);

    // Tally marks decal on back wall right under 00:15 (crystal clear in Frame 0 and Shot 2!)
    this.tallyDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.76, 0.36),
      new THREE.MeshBasicMaterial({ map: tallyMarksTex(), transparent: true, depthWrite: false })
    );
    this.tallyDecal.position.set(0.44, 1.92, -2.30);
    this.tallyDecal.layers.set(NOINK);
    this.cellGroup.add(this.tallyDecal);

    // Shot 5 paint props: tray + leaning pink paint roller + floor/wall splatter decals (clear right of guard!)
    const trayShell = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.06, 0.36), mkMat("#3f4756", undefined, true));
    trayShell.position.set(0.62, 0.03, -0.78);
    trayShell.rotation.y = -0.35;
    trayShell.castShadow = true;
    const trayPaint = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.025, 0.30),
      new THREE.MeshBasicMaterial({ color: "#ff7ba3" })
    );
    trayPaint.position.set(0.62, 0.058, -0.78);
    trayPaint.rotation.y = -0.35;
    trayPaint.layers.set(NOINK);

    const rHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.020, 0.34, 10), mkMat("#d94b3d"));
    rHandle.position.set(0, 0.17, 0);
    const rShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.50, 8), mkMat("#cbd2de", undefined, true));
    rShaft.position.set(0, 0.56, 0);
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.24, 8), mkMat("#cbd2de", undefined, true));
    rArm.rotation.z = Math.PI / 2;
    rArm.position.set(-0.11, 0.80, 0);
    const rFoam = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.32, 14), mkMat("#ff6b96"));
    rFoam.rotation.z = Math.PI / 2;
    rFoam.position.set(-0.14, 0.80, 0.04);
    rFoam.castShadow = true;
    this.rollerGroup.add(rHandle, rShaft, rArm, rFoam);
    this.rollerGroup.position.set(0.74, 0.03, -0.82);
    this.rollerGroup.rotation.set(-0.18, -0.35, -0.44);

    const floorSplatter = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.25),
      new THREE.MeshBasicMaterial({ map: paintSplatterTex("floor"), transparent: true, depthWrite: false })
    );
    floorSplatter.rotation.x = -Math.PI / 2;
    floorSplatter.position.set(0.62, 0.012, -0.78);
    floorSplatter.layers.set(NOINK);

    this.wallSplatter = new THREE.Mesh(
      new THREE.PlaneGeometry(1.30, 1.30),
      new THREE.MeshBasicMaterial({ map: paintSplatterTex("wall"), transparent: true, depthWrite: false })
    );
    this.wallSplatter.position.set(1.32, 1.56, -2.29);
    this.wallSplatter.layers.set(NOINK);

    this.paintProps.add(trayShell, trayPaint, this.rollerGroup, floorSplatter, this.wallSplatter);
    this.paintProps.visible = false;
    this.cellGroup.add(this.paintProps);

    // Metal cell bar frame at right foreground edge (framing depth without blocking face!)
    for (const bx of [1.85, 2.25, 2.65]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.3, 10), barMat);
      pole.position.set(bx, 1.65, -1.55);
      this.cellGroup.add(pole);
    }

    // Near-camera dark iron foreground bars (blurred by LensBlur in Shots 1, 7, 8 for real cell depth!)
    const fgBarMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1c2029" }));
    this.fgBarLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.8, 10), fgBarMat);
    this.fgBarRight = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.8, 10), fgBarMat);
    this.fgBars.add(this.fgBarLeft, this.fgBarRight);
    this.fgBars.visible = false;
    this.cellGroup.add(this.fgBars);

    // Diegetic 3D wall signs (strictly UPPER-RIGHT / UPPER-LEFT, completely CLEAR of character heads!)
    this.clockCanvas = document.createElement("canvas");
    this.clockCanvas.width = 512;
    this.clockCanvas.height = 224;
    this.clockTex = new THREE.CanvasTexture(this.clockCanvas);
    this.clockTex.colorSpace = THREE.SRGBColorSpace;
    this.clockMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.49), new THREE.MeshBasicMaterial({ map: this.clockTex }));
    this.clockMesh.position.set(0.72, 2.48, -2.28); // upper-right, well above head & unclipped!
    this.clockMesh.layers.set(NOINK);
    this.cellGroup.add(this.clockMesh);

    this.seattleSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.24, 0.54),
      new THREE.MeshBasicMaterial({ map: plaqueTex("NAVY JAIL", "SEATTLE · 1979", "#f4f6fa", "#1e1424", "#2c4c7a") })
    );
    this.seattleSign.position.set(0.10, 2.54, -2.26); // upper-center, clear of bars & both heads!
    this.seattleSign.layers.set(NOINK);
    this.cellGroup.add(this.seattleSign);

    this.shadeSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.52),
      new THREE.MeshBasicMaterial({ map: plaqueTex("BAKER-MILLER", "SHADE P-618", "#fff3f6", "#1e1424", "#e05f84") })
    );
    this.shadeSign.position.set(0.76, 2.48, -2.26); // upper-right, clear of head!
    this.shadeSign.layers.set(NOINK);
    this.cellGroup.add(this.shadeSign);

    this.dayCanvas = document.createElement("canvas");
    this.dayCanvas.width = 512;
    this.dayCanvas.height = 256;
    this.dayTex = new THREE.CanvasTexture(this.dayCanvas);
    this.dayTex.colorSpace = THREE.SRGBColorSpace;
    this.daySign = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.62), new THREE.MeshBasicMaterial({ map: this.dayTex }));
    this.daySign.position.set(0.72, 2.48, -2.26); // upper-right, clear of head!
    this.daySign.layers.set(NOINK);
    this.cellGroup.add(this.daySign);

    // ========= 2. WARM STUDY OFFICE SET (Shots 3 & 4) =========
    const oFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mkMat("#ffffff", officeFloorTex()));
    oFloor.position.set(0, -0.1, 0.2);
    const oBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 0.24), mkMat("#ffffff", officeWallTex()));
    oBack.position.set(0, 1.7, -2.45);
    const oLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), mkMat("#ffffff", officeWallTex()));
    oLeft.position.set(-3.25, 1.7, 0.2);
    const oRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), mkMat("#ffffff", officeWallTex()));
    oRight.position.set(3.25, 1.7, 0.2);
    const oDesk = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 0.85), mkMat("#a86c3e"));
    oDesk.position.set(1.02, 0.78, -1.05);
    const oLeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), mkMat("#6e4425"));
    oLeg1.position.set(0.32, 0.38, -0.75);
    const oLeg2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), mkMat("#6e4425"));
    oLeg2.position.set(1.72, 0.38, -0.75);
    const oWin = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.25), new THREE.MeshBasicMaterial({ color: "#8cc4f5" }));
    oWin.position.set(-1.55, 1.88, -2.31);
    oWin.layers.set(NOINK);
    // Diegetic 3D chalkboard right side (completely clear of researcher's head & fully unclipped!)
    const bFrame = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.26, 0.08), mkMat("#85522c"));
    bFrame.position.set(0.62, 2.18, -2.31);
    const bFace = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.12), new THREE.MeshBasicMaterial({ map: officeBoardTex() }));
    bFace.position.set(0.62, 2.18, -2.26);
    bFace.layers.set(NOINK);
    this.officeGroup.add(oFloor, oBack, oLeft, oRight, oDesk, oLeg1, oLeg2, oWin, bFrame, bFace);

    // ========= 3. HYBRID EXPRESSIVE STICKMAN CAST =========
    this.inmate = new HybridActor({
      piel: "#ffffff", tinta: "#1e1424", brazos: "#1e1424", piernas: "#1e1424", pies: "#1e1424",
      ancho: 1.08, ropa: { color: "#e86f2d", color2: "#c24f1a", patron: "franjas" },
      pelo: "pincho", colorPelo: "#2b2227", cejas: "gruesas",
    }, 1.76, 1.5);

    this.guard = new HybridActor({
      piel: "#ffffff", tinta: "#1e1424", brazos: "#1e1424", piernas: "#1e1424", pies: "#1e1424",
      ancho: 1.02, ropa: { color: "#2b426e", color2: "#1c2c4d", patron: "botones", cinturon: "#1d1a21" },
      sombrero: "policia", colorSombrero: "#243b66", colorSombrero2: "#f2c249", cejas: "gruesas",
    }, 1.78, 1.5);

    this.researcher = new HybridActor({
      piel: "#ffffff", tinta: "#1e1424", brazos: "#1e1424", piernas: "#1e1424", pies: "#1e1424",
      ancho: 1.0, ropa: { color: "#2f6fb5", color2: "#f5f1e6", patron: "chaleco", cuello: "#ffffff", corbata: "#d94a3f", cinturon: "#3d2d24" },
      gafas: "redondas", pelo: "corto", colorPelo: "#4a3020", cejas: "gruesas",
    }, 1.78, 1.5);

    this.cellGroup.add(this.inmate.group, this.guard.group);
    this.officeGroup.add(this.researcher.group);
  }

  private setClock(timeStr: string, alertRed: boolean) {
    const k = `${timeStr}_${alertRed}`;
    if (k === this.lastClockKey) return;
    this.lastClockKey = k;
    drawClockCanvas(this.clockCanvas.getContext("2d")!, timeStr, alertRed);
    this.clockTex.needsUpdate = true;
  }

  private setDay(day: number) {
    if (day === this.lastDay) return;
    this.lastDay = day;
    drawDayCanvas(this.dayCanvas.getContext("2d")!, day);
    this.dayTex.needsUpdate = true;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const shot = SHOTS[id - 1];
    const m = MOODS[shot.mood];
    const t = f / FPS;

    this.cellGroup.visible = shot.set === "cell";
    this.officeGroup.visible = shot.set === "office";

    // Lighting uniforms
    TONE.uLitCol.value.set(...m.lit);
    TONE.uShadeCol.value.set(...m.shade);
    TONE.uShadeLift.value.set(...m.lift);
    TONE.uLambert.value = m.lambert;
    TONE.uSideK.value = m.sideK;
    TONE.uTerm.value = m.term;
    TONE.uBounce.value.set(...m.bounce);
    TONE.uSat.value = m.sat;
    CHAR.uCharTint.value.set(...m.charTint);
    CHAR.uCharShade.value = m.charShade;
    CHAR.uGrad.value = m.charGrad;
    CHAR.uBodyGrad.value = m.bodyGrad;
    CHAR.uSideTint.value.set(...m.sideTint);

    const az = (m.az * Math.PI) / 180;
    const el = (m.el * Math.PI) / 180;
    this.sun.position.set(Math.sin(az) * Math.cos(el) * 9, Math.sin(el) * 9, -Math.cos(az) * Math.cos(el) * 9);
    this.sun.color.set(m.sunCol);
    this.sun.intensity = m.sunI;
    this.hemi.color.set(m.sky);
    this.hemi.groundColor.set(m.ground);
    this.hemi.intensity = m.hemiI;
    scene.fog = new THREE.Fog(untone(m.fog), m.fogNear, m.fogFar);

    // Camera
    const c = camAt(id, f);
    cam.position.set(...c.pos);
    cam.fov = c.fov;
    cam.updateProjectionMatrix();
    cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0);
    cam.lookAt(...c.look);

    const b1 = blinkAt(f, 1);
    const b2 = blinkAt(f, 3);
    const b3 = blinkAt(f, 5);
    const uShot = clamp01((f - shot.a) / Math.max(1, shot.b - shot.a));
    const tShot = (f - shot.a) / FPS;

    // Reset wall sign & prop visibilities cleanly
    this.clockMesh.visible = false;
    this.clockMesh.position.set(0.72, 2.48, -2.28);
    this.seattleSign.visible = false;
    this.shadeSign.visible = false;
    this.shadeSign.position.set(1.05, 2.52, -2.26);
    this.daySign.visible = false;
    this.paintBand.visible = false;
    this.fgBars.visible = false;
    this.tallyDecal.visible = false;
    this.paintProps.visible = false;
    this.rollerGroup.visible = true;
    this.wallSplatter.position.set(1.32, 1.56, -2.29);
    this.inmate.group.visible = false;
    this.guard.group.visible = false;
    this.researcher.group.visible = false;
    this.lampBulbMat.color.setRGB(
      shot.mood === "golden" ? 2.15 : 1.40,
      shot.mood === "golden" ? 1.45 : 1.28,
      shot.mood === "golden" ? 0.78 : 0.96
    );

    const isPink = shot.mood === "pink" || shot.mood === "golden";
    this.cellWallMat.map = isPink ? this.pinkWallTex : this.greyWallTex;
    this.cellWallMat.needsUpdate = true;
    this.cellFloorMat.map = isPink ? this.pinkFloorTex : this.greyFloorTex;
    this.cellFloorMat.needsUpdate = true;
    this.benchMat.color.set(isPink ? "#f5a6bc" : "#969eab");

    // Default thin-lens DOF focus point (updated per shot below)
    let focus: [number, number, number] = [-0.30, 1.44, -0.25];

    if (id === 1) {
      // 0:00–0:02 Hook MCU: angry inmate shaking metal mug (ZERO knee-bounce, ZERO narrator lip-sync!)
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.44, 2.48, -2.28);
      this.setClock("00:15", false);
      this.tallyDecal.visible = true;
      this.fgBars.visible = true;
      this.fgBarLeft.position.set(-0.255, 1.65, 1.50);
      this.fgBarRight.position.set(0.565, 1.65, 1.50);
      this.inmate.group.visible = true;
      this.inmate.update({
        pos: [-0.35, 0, -0.25],
        expresion: "grito",
        boca: 0,
        parpadeo: f < 12 ? 0 : b1,
        mira: [0.25, -0.05],
        action: "shake",
        objeto: "taza",
        mano: "der",
        colorObjeto: "#aeb7c4",
        inclinacion: 10,
        t,
      }, cam);
      focus = [-0.35, 1.46, -0.25];
    } else if (id === 2) {
      // 0:02–0:04.2 Fast push-in CU toward inmate's face + 00:15
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.44, 2.48, -2.28);
      this.setClock("00:15", false);
      this.tallyDecal.visible = true;
      this.fgBars.visible = true;
      this.fgBarLeft.position.set(-0.255, 1.65, 1.50);
      this.fgBarRight.position.set(0.565, 1.65, 1.50);
      this.inmate.group.visible = true;
      const p = poseCycle(tShot, ["holding_high", "pointing"], 1.05, 0.2);
      this.inmate.update({
        pos: [-0.32, 0, -0.25],
        expresion: "enfado",
        boca: 0,
        parpadeo: b1,
        mira: [0.35, -0.05],
        ...p,
        objeto: "taza",
        mano: "der",
        colorObjeto: "#aeb7c4",
        inclinacion: 8,
        t,
      }, cam);
      focus = [-0.32, 1.50, -0.25];
    } else if (id === 3) {
      // 0:04.2–0:06.8 Through blurred bars + SEATTLE · 1979: inmate walking angrily!
      this.seattleSign.visible = true;
      this.tallyDecal.visible = true;
      this.fgBars.visible = true;
      this.fgBarLeft.position.set(-0.78, 1.65, 1.50);
      this.fgBarRight.position.set(0.48, 1.65, 1.50);
      this.inmate.group.visible = true;
      const walkX = -0.95 + 0.73 * uShot;
      this.inmate.update({
        pos: [walkX, 0, -0.32],
        expresion: "enfado",
        boca: 0,
        parpadeo: b1,
        mira: [0.65, 0],
        action: "walk",
        walkSpeed: 1.45,
        inclinacion: 5,
        t,
      }, cam);
      focus = [walkX, 1.44, -0.32];
    } else if (id === 4) {
      // 0:06.8–0:09.3 CU: nervous guard holding gold key
      this.seattleSign.visible = true;
      this.guard.group.visible = true;
      const p = poseCycle(tShot, ["holding_high", "holding_low"], 1.15, 0.22);
      this.guard.update({
        pos: [0.35, 0, -0.22],
        lado: -1,
        expresion: "nervioso",
        boca: 0,
        parpadeo: b2,
        mira: [0.5, 0],
        ...p,
        objeto: "llave",
        mano: "der",
        inclinacion: -5,
        t,
      }, cam);
      focus = [0.35, 1.48, -0.22];
    } else if (id === 5) {
      // 0:09.3–0:12.2 Low-angle two-shot: inmate shoving forward (push) vs recoiling guard
      this.seattleSign.visible = true;
      this.tallyDecal.visible = true;
      this.inmate.group.visible = true;
      this.guard.group.visible = true;
      const isSlam = f >= TRIG.SLAMMED - 2 && f < TRIG.SLAMMED + 20;
      const shoveX = -0.68 + 0.14 * smooth((f - 280) / 18);
      this.inmate.update({
        pos: [shoveX, 0, -0.34],
        expresion: isSlam ? "grito" : "enfado",
        boca: 0,
        parpadeo: b1,
        mira: [0.75, 0],
        action: "push",
        inclinacion: isSlam ? 17 : 12,
        t,
      }, cam);
      this.guard.update({
        pos: [0.68 + (isSlam ? 0.08 : 0), 0, -0.15],
        lado: -1,
        expresion: isSlam ? "miedo" : "nervioso",
        boca: 0,
        parpadeo: b2,
        mira: [0.6, 0],
        pose: isSlam ? "taparse" : "holding_low",
        objeto: "llave",
        mano: "der",
        inclinacion: isSlam ? -12 : -6,
        t,
      }, cam);
      focus = [0.05, 1.38, -0.26];
    } else if (id === 6) {
      // 0:12.2–0:14.8 Office: researcher bringing magnifying glass (lupa) toward chalkboard
      this.researcher.group.visible = true;
      const p = poseCycle(tShot, ["holding_high", "pointing"], 1.2, 0.22);
      this.researcher.update({
        pos: [-0.52, 0, -0.25],
        expresion: "pillo",
        boca: 0,
        parpadeo: b3,
        mira: [0.55, -0.08],
        ...p,
        objeto: "lupa",
        mano: "der",
        inclinacion: 7,
        t,
      }, cam);
      focus = [-0.52, 1.46, -0.25];
    } else if (id === 7) {
      // 0:14.8–0:17.5 Insert CU on 3D chalkboard diagram (NO EXTRA GUARDS)
      this.researcher.group.visible = false;
      focus = [0.62, 2.18, -2.26];
    } else if (id === 8) {
      // 0:17.5–0:19.5 Central Doubt CU: Wait... (dutch tilt 4.5 deg)
      this.researcher.group.visible = true;
      const p = poseCycle(tShot, ["pensar", "rascar"], 1.0, 0.2);
      this.researcher.update({
        pos: [-0.28, 0, -0.18],
        expresion: "sospecha",
        boca: 0,
        parpadeo: b3,
        mira: [0.6, -0.1],
        ...p,
        inclinacion: -5,
        t,
      }, cam);
      focus = [-0.28, 1.46, -0.18];
    } else if (id === 9) {
      // 0:19.5–0:21.2 Quick reaction cut: furious inmate pre-paint
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.44, 2.48, -2.28);
      this.setClock("00:15", false);
      this.inmate.group.visible = true;
      const p = poseCycle(tShot, ["hands_on_hips", "arms_up"], 0.85, 0.2);
      this.inmate.update({
        pos: [-0.28, 0, -0.25],
        expresion: "enfado",
        boca: 0,
        parpadeo: b1,
        mira: [0.3, -0.05],
        ...p,
        inclinacion: 6,
        t,
      }, cam);
      focus = [-0.28, 1.46, -0.25];
    } else if (id === 10) {
      // 0:21.2–0:24.6 3/4 Lateral: guard ACTIVELY painting grey wall -> live bubblegum pink synced to roller!
      this.shadeSign.visible = true;
      this.paintProps.visible = true;
      this.rollerGroup.visible = false; // guard holds the live rodillo in hand!
      this.guard.group.visible = true;
      const paintU = clamp01((f - 636) / 96);
      const guardX = -0.68 + 0.98 * paintU;
      const rollerX = guardX + 0.72 + 0.08 * Math.cos(t * 3.25);
      // Ray-project the roller tip from the 3/4 camera onto the back wall (z = -2.31)
      const tRay = (-2.31 - cam.position.z) / (-0.35 - cam.position.z);
      const bandRightX = Math.max(-3.0, Math.min(3.3, cam.position.x + tRay * (rollerX - cam.position.x)));
      const bandWidth = Math.max(0.15, bandRightX - -3.3);
      if (bandRightX < 3.15) {
        this.cellWallMat.map = this.greyWallTex;
        this.paintBand.visible = true;
        this.paintBand.scale.set(bandWidth / 6.6, 1, 1);
        this.paintBand.position.x = -3.3 + bandWidth / 2;
        this.pinkBandTex.repeat.set(2 * (bandWidth / 6.6), 1.5);
      }
      this.cellFloorMat.map = paintU >= 0.78 ? this.pinkFloorTex : this.greyFloorTex;
      // Show wet pink drips only after the pink wave has fully crossed them
      this.wallSplatter.visible = bandRightX >= 1.85;
      this.guard.update({
        pos: [guardX, 0, -0.35],
        expresion: "contento",
        boca: 0,
        parpadeo: b2,
        mira: [0.45, -0.05],
        action: "paint",
        objeto: "rodillo",
        mano: "der",
        colorObjeto: "#ff91af",
        inclinacion: 6,
        t,
      }, cam);
      focus = [guardX, 1.44, -0.35];
    } else if (id === 11) {
      // 0:24.6–0:27.0 Insert CU: SHADE P-618 plaque + wet pink wall drips & floor tray
      this.shadeSign.visible = true;
      this.paintProps.visible = true;
      this.rollerGroup.visible = true;
      this.wallSplatter.visible = true;
      this.wallSplatter.position.set(1.05, 1.62, -2.29);
      focus = [1.05, 2.02, -2.26];
    } else if (id === 12) {
      // 0:27.0–0:29.2 Reaction MCU: smiling guard after painting
      this.shadeSign.visible = true;
      this.paintProps.visible = true;
      this.rollerGroup.visible = true;
      this.wallSplatter.visible = true;
      this.guard.group.visible = true;
      const p = poseCycle(tShot, ["hands_on_hips", "pointing"], 1.05, 0.22);
      this.guard.update({
        pos: [-0.28, 0, -0.28],
        expresion: "risa",
        boca: 0,
        parpadeo: b2,
        mira: [0.35, -0.05],
        ...p,
        inclinacion: 2,
        t,
      }, cam);
      focus = [-0.28, 1.46, -0.28];
    } else if (id === 13) {
      // 0:29.2–0:31.6 Calm inmate inside glowing Baker-Miller Pink cell, DAY 1 -> DAY 156!
      this.daySign.visible = true;
      const dU = clamp01((f - 876) / 60);
      this.setDay(Math.max(1, Math.round(dU * 156)));
      this.inmate.group.visible = true;
      const p = poseCycle(tShot, ["idle", "encoger"], 1.15, 0.22);
      this.inmate.update({
        pos: [-0.18, 0, -0.25],
        expresion: "contento",
        boca: 0,
        parpadeo: b1,
        mira: [0.2, 0.05],
        ...p,
        inclinacion: -2,
        t,
      }, cam);
      focus = [-0.18, 1.44, -0.25];
    } else if (id === 14) {
      // 0:31.6–0:33.9 Tighter proud calm reaction + DAY 156 · 0 VIOLENT FIGHTS
      this.daySign.visible = true;
      this.setDay(156);
      this.inmate.group.visible = true;
      const p = poseCycle(tShot, ["hands_on_hips", "idle"], 1.1, 0.22);
      this.inmate.update({
        pos: [-0.18, 0, -0.25],
        expresion: "orgulloso",
        boca: 0,
        parpadeo: b1,
        mira: [0.25, 0],
        ...p,
        inclinacion: -3,
        t,
      }, cam);
      focus = [-0.18, 1.46, -0.25];
    } else if (id === 15) {
      // 0:33.9–0:36.2 Golden-hour warning beat: calm turns tense
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.72, 2.48, -2.28);
      this.setClock("24:40", false);
      this.inmate.group.visible = true;
      const tense = f >= 1050;
      this.inmate.update({
        pos: [-0.24, 0, -0.24],
        expresion: tense ? "enfado" : "sospecha",
        boca: 0,
        parpadeo: b1,
        mira: [0.45, -0.08],
        pose: tense ? "hands_on_hips" : "pensar",
        inclinacion: tense ? 5 : 2,
        t,
      }, cam);
      focus = [-0.24, 1.44, -0.24];
    } else if (id === 16) {
      // 0:36.2–0:39.4 Clock CU: ticking 24:40 -> 30:00 LIMIT PASSED flashing red!
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.72, 2.48, -2.28);
      const past30 = f >= TRIG.THIRTY - 15;
      this.setClock(past30 ? "30:00" : "24:40", past30);
      focus = [0.72, 2.48, -2.28];
    } else if (id === 17) {
      // 0:39.4–0:41.8 Low-angle dutch tilt through blurred bars: roaring explosion + ONE dramatic jump!
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.84, 2.66, -2.28);
      this.setClock("30:00", true);
      this.fgBars.visible = true;
      this.fgBarLeft.position.set(-0.82, 1.65, 1.50);
      this.fgBarRight.position.set(0.23, 1.65, 1.50);
      this.inmate.group.visible = true;
      const jU = (f - (TRIG.ROARED - 6)) / 24;
      const singleJump = jU > 0 && jU < 1 ? Math.sin(jU * Math.PI) * 0.16 : 0;
      const roar = f >= TRIG.ROARED - 6;
      this.inmate.update({
        pos: [-0.22, 0, -0.22],
        expresion: roar ? "grito" : "enfado",
        boca: 0,
        parpadeo: roar ? 0 : b1,
        mira: [0.35, -0.08],
        pose: roar ? "arms_up" : "hands_on_hips",
        salto: singleJump,
        estiraX: singleJump > 0.02 ? 0.94 : 1,
        estiraY: singleJump > 0.02 ? 1.07 : 1,
        inclinacion: roar ? -8 : 6,
        t,
      }, cam);
      focus = [-0.22, 1.50, -0.22];
    } else if (id === 18) {
      // 0:41.8–0:43.9 Grey cell calm wink + mug
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.44, 2.48, -2.28);
      this.setClock("00:15", false);
      this.tallyDecal.visible = true;
      this.inmate.group.visible = true;
      this.inmate.update({
        pos: [-0.30, 0, -0.25],
        expresion: "guino",
        boca: 0,
        parpadeo: b1,
        mira: [0.25, 0],
        pose: "holding_low",
        objeto: "taza",
        mano: "der",
        colorObjeto: "#aeb7c4",
        inclinacion: 2,
        t,
      }, cam);
      focus = [-0.30, 1.46, -0.25];
    } else {
      // 0:43.9–0:45.8 Seamless loop matching Frame 0 framing
      this.clockMesh.visible = true;
      this.clockMesh.position.set(0.44, 2.48, -2.28);
      this.setClock("00:15", false);
      this.tallyDecal.visible = true;
      this.fgBars.visible = true;
      this.fgBarLeft.position.set(-0.255, 1.65, 1.50);
      this.fgBarRight.position.set(0.565, 1.65, 1.50);
      this.inmate.group.visible = true;
      this.inmate.update({
        pos: [-0.35, 0, -0.25],
        expresion: "enfado",
        boca: 0,
        parpadeo: b1,
        mira: [0.25, -0.05],
        pose: "holding_high",
        objeto: "taza",
        mano: "der",
        colorObjeto: "#aeb7c4",
        inclinacion: 8,
        t,
      }, cam);
      focus = [-0.35, 1.46, -0.25];
    }

    return { shot, focus };
  }

  dispose() {
    this.inmate.dispose();
    this.guard.dispose();
    this.researcher.dispose();
  }
}

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

const Inner: React.FC<{ id: number; frame: number }> = ({ id, frame }) => {
  const { camera, scene } = useThree();
  const world = useMemo(() => new PinkCellWorld(), []);

  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.40, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
  }), [camera, scene]);

  useEffect(() => () => {
    if (typeof fx.ink.dispose === "function") fx.ink.dispose();
    world.dispose();
  }, [fx, world]);

  const post = useMemo(() => (
    <EffectComposer multisampling={4}>
      <primitive key="ink" object={fx.ink} dispose={null} />
      <primitive key="lens-pre" object={fx.lens.pre} dispose={null} />
      <primitive key="lens" object={fx.lens.main} dispose={null} />
      <primitive key="bloom" object={fx.bloom} dispose={null} />
      <primitive key="tone" object={fx.tone} dispose={null} />
      <primitive key="grade" object={fx.grade} dispose={null} />
    </EffectComposer>
  ), [fx]);

  const cam = camera as THREE.PerspectiveCamera;
  const { shot, focus } = world.update(id, frame, cam, scene);

  // Focus thin-lens DOF squarely on active character or insert target
  cam.getWorldDirection(fwd);
  fpt.set(focus[0], focus[1], focus[2]);
  fx.lens.focus = Math.max(0.4, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = dofAt(id);
  gradeFor(fx.grade, MOODS[shot.mood].grade);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

const ShotView: React.FC<{ id: number; alpha: number; frame: number }> = ({ id, alpha, frame }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas
      width={1080}
      height={1920}
      shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 42, near: 0.2, far: 120 }}
    >
      <Inner id={id} frame={frame} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const PinkCellShort: React.FC<{ overrideFrame?: number }> = ({ overrideFrame }) => {
  const currentFrame = useCurrentFrame();
  const f = overrideFrame ?? currentFrame;
  const sub = subtitleAt(f / FPS);

  return (
    <AbsoluteFill style={{ background: "#c5cedb" }}>
      {layersAt(f).map((l, i) => (
        <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} frame={f} />
      ))}
      <Subtitles text={sub} yFraction={0.72} />
    </AbsoluteFill>
  );
};
