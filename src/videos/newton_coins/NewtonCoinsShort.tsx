// "Why Did Isaac Newton Panic Over Coin Edges?" (1696 Great Recoinage)
// Hybrid GROWTHx Short (9:16, 1080x1920, 30 fps) — AFTER look standard:
// - AO strips, PCFSoftShadowMap window-bar shadows, additive volumetric shafts/lamp cone,
//   subtle procedural bump maps, GRADE_CINEMATIC / GRADE_GOLDEN2, bloom <= 0.15.
// - All coins, filings, shavings, dust, and impact sparks are strictly SILVER (never gold).
// - Zero looping knee-bounce, zero narrator lip-sync (boca: 0), all shots strictly <= 3.0s.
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
import { ThrowImpactProp, impactShakeAt, ThrowConfig } from "../../hybrid/ThrowImpact";
import { Subtitles } from "../../hybrid/Subtitles";
import {
  addRoomAO,
  aoContactOvalTex,
  cinderblockBumpTex,
  concreteBumpTex,
  woodBumpTex,
  createWindowShafts,
  createLampCone,
} from "../../hybrid/bgAtmosphere";
import {
  mintOfficeWallTex,
  mintStoneWallTex,
  darkWorkshopWallTex,
  oakFloorTex,
  darkStoneFloorTex,
  plaqueTex,
  chalkboardTex,
  silverCoinFaceTex,
  silverCoinEdgeTex,
  silverDustTex,
} from "./coinTextures";
import { FPS, TOTAL, SHOTS, MoodId, layersAt, camAt, dofAt, subtitleAt, blinkAt, clamp01, smooth } from "./story";

export const NEWTON_COINS_TOTAL_FRAMES = TOTAL;

type C3 = [number, number, number];
// Exact lighting presets from references/SCENE_RECIPES.md
const MOODS: Record<MoodId, {
  grade: "cinematic" | "golden";
  sunPos: C3; sunTarget: C3; sunCol: string; sunI: number; sunRadius: number;
  sky: string; ground: string; hemiI: number;
  fog: string; fogNear: number; fogFar: number;
  lit: C3; shade: C3; lift: C3;
  lambert: number; sideK: number; term: number; bounce: C3; sat: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  bloomI: number; bloomThresh: number; bloomR: number;
}> = {
  // Recipe 1: Interior Frío con Ventana (Royal Mint Press / Macro)
  mint: {
    grade: "cinematic",
    sunPos: [-3.4, 4.4, 3.6], sunTarget: [0.35, 0.75, -2.0], sunCol: "#fff0d8", sunI: 2.9, sunRadius: 4,
    sky: "#a9c0e0", ground: "#475266", hemiI: 0.52,
    fog: "#7d8ea8", fogNear: 10, fogFar: 36,
    lit: [1.48, 1.41, 1.28], shade: [0.24, 0.29, 0.44], lift: [0.03, 0.04, 0.09],
    lambert: 0.36, sideK: 0.84, term: 0.24, bounce: [0.05, 0.04, 0.06], sat: 1.04,
    charTint: [1.0, 0.96, 0.94], charShade: 0.90, charGrad: 0.07, bodyGrad: 0.16, sideTint: [0.84, 0.87, 0.98],
    bloomI: 0.13, bloomThresh: 1.05, bloomR: 0.45,
  },
  // Recipe 2: Interior Cálido / Oficina (Newton's Mint Office)
  office: {
    grade: "cinematic",
    sunPos: [-3.6, 4.8, 3.8], sunTarget: [0.3, 0.8, -1.8], sunCol: "#ffe8c6", sunI: 2.85, sunRadius: 4,
    sky: "#d8e6f5", ground: "#8c6d4d", hemiI: 0.56,
    fog: "#b6c2cf", fogNear: 12, fogFar: 40,
    lit: [1.52, 1.42, 1.24], shade: [0.27, 0.30, 0.43], lift: [0.04, 0.05, 0.10],
    lambert: 0.35, sideK: 0.85, term: 0.22, bounce: [0.07, 0.05, 0.04], sat: 1.08,
    charTint: [1.0, 0.97, 0.93], charShade: 0.91, charGrad: 0.06, bodyGrad: 0.15, sideTint: [0.86, 0.88, 0.97],
    bloomI: 0.12, bloomThresh: 1.06, bloomR: 0.44,
  },
  // Recipe 3: Noche con Lámpara Focal (Dark Coin-Clipper Workshop)
  workshop: {
    grade: "cinematic",
    sunPos: [1.4, 5.2, 2.2], sunTarget: [-0.2, 0.9, -0.4], sunCol: "#ffd596", sunI: 2.7, sunRadius: 5,
    sky: "#4e638a", ground: "#232a3d", hemiI: 0.48,
    fog: "#2d3954", fogNear: 9, fogFar: 30,
    lit: [1.46, 1.22, 0.88], shade: [0.16, 0.20, 0.36], lift: [0.04, 0.05, 0.12],
    lambert: 0.38, sideK: 0.78, term: 0.20, bounce: [0.06, 0.04, 0.05], sat: 1.05,
    charTint: [1.0, 0.94, 0.86], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.76, 0.80, 0.96],
    bloomI: 0.14, bloomThresh: 1.02, bloomR: 0.48,
  },
  // Recipe 4: Exterior Brillante / Atardecer (Golden Payoff)
  golden: {
    grade: "golden",
    sunPos: [-5.8, 3.2, 3.4], sunTarget: [0.0, 1.0, -0.5], sunCol: "#ffbd78", sunI: 3.15, sunRadius: 4,
    sky: "#9cb5dc", ground: "#6b5a5f", hemiI: 0.54,
    fog: "#c9a8a0", fogNear: 14, fogFar: 48,
    lit: [1.52, 1.08, 0.72], shade: [0.24, 0.25, 0.46], lift: [0.05, 0.06, 0.15],
    lambert: 0.34, sideK: 0.84, term: 0.18, bounce: [0.10, 0.06, 0.05], sat: 1.12,
    charTint: [1.0, 0.92, 0.82], charShade: 0.89, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.80, 0.82, 0.98],
    bloomI: 0.13, bloomThresh: 1.05, bloomR: 0.45,
  },
};

const mkMat = (color: string, map?: THREE.Texture, shiny = false) =>
  twoTone(
    shiny
      ? new THREE.MeshPhongMaterial({ color, map: map ?? null, specular: "#f0f5fc", shininess: 32 })
      : new THREE.MeshLambertMaterial({ color, map: map ?? null })
  );

// Shared coin face & edge textures (lazy-created inside constructor)
interface CoinTexSet {
  faceRidged: THREE.CanvasTexture;
  faceSmooth: THREE.CanvasTexture;
  edgeRidged: THREE.CanvasTexture;
  edgeSmooth: THREE.CanvasTexture;
}

/**
 * Stylized two-tone 3D SILVER coin (never gold!).
 * When ridged = true, renders 24 physical 3D vertical milled ridges around the rim so macro shots read razor-sharp.
 */
function createSilverCoin3D(ridged: boolean, radius: number, thickness: number, tex: CoinTexSet): THREE.Group {
  const g = new THREE.Group();
  const faceMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#eef3fa",
      map: ridged ? tex.faceRidged : tex.faceSmooth,
      specular: "#ffffff",
      shininess: 48,
    })
  );
  const edgeMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: ridged ? "#dce4ee" : "#c0c9d6",
      map: ridged ? tex.edgeRidged : tex.edgeSmooth,
      specular: "#ffffff",
      shininess: 42,
    })
  );
  // Orient cylinder flat facing camera (+Z/-Z) by rotating X 90deg
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, thickness, ridged ? 32 : 24),
    [edgeMat, faceMat, faceMat]
  );
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  disc.receiveShadow = true;
  g.add(disc);

  if (ridged) {
    // 24 crisp physical vertical silver milled ridges around outer rim
    const rMat = twoTone(new THREE.MeshPhongMaterial({ color: "#eef4fc", specular: "#ffffff", shininess: 55 }));
    const toothGeo = new THREE.BoxGeometry(radius * 0.11, radius * 0.08, thickness * 1.02);
    const nTeeth = 24;
    for (let i = 0; i < nTeeth; i++) {
      const a = (i / nTeeth) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, rMat);
      tooth.position.set(Math.cos(a) * (radius * 0.995), Math.sin(a) * (radius * 0.995), 0);
      tooth.rotation.z = a;
      tooth.castShadow = false;
      g.add(tooth);
    }
  } else {
    // Visible clipped flat notch on old hammered coin edge
    const notchMat = twoTone(new THREE.MeshLambertMaterial({ color: "#687385" }));
    const notch = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.42, radius * 0.09, thickness * 1.04), notchMat);
    notch.position.set(radius * 0.86, radius * 0.32, 0);
    notch.rotation.z = -1.18;
    g.add(notch);
  }
  return g;
}

const THROW_RELEASE_S = 0.20; // f6
const THROW_IMPACT_S = 0.43;  // f13
const DESK_TOP_Y = 0.86;
const COIN_R_THROW = 0.165;

const THROW_CFG: ThrowConfig = {
  startTime: THROW_RELEASE_S,
  impactTime: THROW_IMPACT_S,
  startPos: [0.18, 1.56, -0.42],
  impactPos: [0.34, DESK_TOP_Y + COIN_R_THROW * 0.95, 0.06],
  arcHeight: 0.28,
  bounceVel: [-0.36, 1.85, 0.22],
  gravity: 13.5,
  floorY: DESK_TOP_Y + COIN_R_THROW * 0.96,
  floorRestitution: 0.46,
  spin: [4.5, 11.0, -16.0],
  freezeFrames: 3,
};

function createShadowGobo(): THREE.Group {
  const gobo = new THREE.Group();
  const goboMat = new THREE.MeshBasicMaterial({ color: "#000000" });
  goboMat.colorWrite = false;
  goboMat.depthWrite = false;
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.55), goboMat);
  top.position.set(0, 0.62, 0);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.55), goboMat);
  bot.position.set(0, -0.62, 0);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.14), goboMat);
  s1.position.set(0, 0, -0.72);
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.14), goboMat);
  s2.position.set(0, 0, 0.72);
  for (const m of [top, bot, s1, s2]) {
    m.castShadow = true;
    m.layers.set(NOINK);
    gobo.add(m);
  }
  // Cross mullion bars for historic Royal Mint casement window look
  const mV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.30, 0.07), goboMat);
  mV.castShadow = true;
  mV.layers.set(NOINK);
  const mH = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 1.48), goboMat);
  mH.castShadow = true;
  mH.layers.set(NOINK);
  gobo.add(mV, mH);
  gobo.position.set(-1.35, 2.35, 0.65);
  gobo.rotation.y = 0.78;
  return gobo;
}

function buildOakTable(w: number, d: number, topY: number, woodBump: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const topMat = twoTone(
    new THREE.MeshPhongMaterial({
      color: "#8f6138",
      bumpMap: woodBump,
      bumpScale: 0.02,
      specular: "#cfa87c",
      shininess: 18,
    })
  );
  const legMat = twoTone(new THREE.MeshLambertMaterial({ color: "#5e3d21" }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.10, d), topMat);
  top.position.set(0, topY - 0.05, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  const legH = topY - 0.10;
  for (const lx of [-w / 2 + 0.14, w / 2 - 0.14]) {
    for (const lz of [-d / 2 + 0.12, d / 2 - 0.12]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, legH, 0.11), legMat);
      leg.position.set(lx, legH / 2, lz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      g.add(leg);
    }
  }
  return g;
}

class NewtonCoinsWorld {
  readonly root = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly coinTex: CoinTexSet;

  // 3 closed 3D rooms
  readonly officeGroup = new THREE.Group();
  readonly workshopGroup = new THREE.Group();
  readonly mintGroup = new THREE.Group();

  // Key interactive props
  readonly thrownCoin: ThrowImpactProp;
  readonly officeDeskCoinStack: THREE.Group;
  readonly officeScaleGroup: THREE.Group;
  readonly officeScaleBeam: THREE.Group;
  readonly officePlaque: THREE.Mesh;
  readonly recoinPlaque: THREE.Mesh;
  readonly chalkBoard: THREE.Mesh;
  readonly officeShafts: THREE.Group;
  readonly officeLampCone: THREE.Mesh;

  // Workshop props (dark room, hand file, falling silver dust, crucible)
  readonly wsCoinMount: THREE.Group;
  readonly wsCoinSmooth: THREE.Group;
  readonly wsCoinRidged: THREE.Group;
  readonly wsHandFile: THREE.Group;
  readonly wsDustMotes: THREE.Mesh[] = [];
  readonly wsBowlDust: THREE.Mesh;
  readonly wsCrucible: THREE.Group;
  readonly wsOldSilverSign: THREE.Mesh;
  readonly wsMoltenMat: THREE.MeshBasicMaterial;
  readonly wsLampCone: THREE.Mesh;

  // Mint props (press, macro comparison coins, plaques)
  readonly mintMacroSmooth: THREE.Group;
  readonly mintMacroRidged: THREE.Group;
  readonly mintPile: THREE.Group;
  readonly mintPressHead: THREE.Group;
  readonly mintPressWheel: THREE.Group;
  readonly mintSign1660: THREE.Mesh;
  readonly mintSign1mmQ: THREE.Mesh;
  readonly mintSignCaught: THREE.Mesh;
  readonly mintShafts: THREE.Group;
  readonly mintLampCone: THREE.Mesh;

  // Actors (boca: 0, 1% breathing, ZERO knee-bounce)
  readonly newton: HybridActor;
  readonly thief: HybridActor;
  readonly clerk: HybridActor;

  constructor() {
    this.sun = new THREE.DirectionalLight("#ffe8c6", 2.85);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 22;
    this.sun.shadow.camera.left = -5.5;
    this.sun.shadow.camera.right = 5.5;
    this.sun.shadow.camera.top = 5.5;
    this.sun.shadow.camera.bottom = -5.5;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    this.root.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight("#d8e6f5", "#8c6d4d", 0.56);
    this.root.add(this.hemi);

    const woodBump = woodBumpTex(2, 2);
    const stoneBump = cinderblockBumpTex(2, 1.5);
    const floorBump = concreteBumpTex(3, 3);
    const dustTex = silverDustTex();

    this.coinTex = {
      faceRidged: silverCoinFaceTex(true),
      faceSmooth: silverCoinFaceTex(false),
      edgeRidged: silverCoinEdgeTex(true),
      edgeSmooth: silverCoinEdgeTex(false),
    };

    // ==================== 1. ROYAL MINT OFFICE (Recipe 2 / 4) ====================
    const offWallMat = twoTone(
      new THREE.MeshPhongMaterial({
        color: "#ffffff",
        map: mintOfficeWallTex(),
        bumpMap: stoneBump,
        bumpScale: 0.012,
        specular: "#22242a",
        shininess: 6,
      })
    );
    const offFloorMat = twoTone(
      new THREE.MeshPhongMaterial({
        color: "#ffffff",
        map: oakFloorTex(),
        bumpMap: woodBump,
        bumpScale: 0.016,
        specular: "#45301f",
        shininess: 12,
      })
    );
    const oFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), offFloorMat);
    oFloor.position.set(0, -0.1, 0.2);
    oFloor.receiveShadow = true;
    const oBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 0.24), offWallMat);
    oBack.position.set(0, 1.7, -2.45);
    oBack.receiveShadow = true;
    const oLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), offWallMat);
    oLeft.position.set(-3.25, 1.7, 0.2);
    oLeft.receiveShadow = true;
    const oRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), offWallMat);
    oRight.position.set(3.25, 1.7, 0.2);
    oRight.receiveShadow = true;
    const oCeil = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mkMat("#d9d0be"));
    oCeil.position.set(0, 3.4, 0.2);
    this.officeGroup.add(oFloor, oBack, oLeft, oRight, oCeil);

    // AO + shadow-only window gobo + bright window pane
    addRoomAO(this.officeGroup, { minX: -3.13, maxX: 3.13, backZ: -2.33, frontZ: 3.05, floorY: 0, ceilY: 3.3, alpha: 0.38 });
    this.officeGroup.add(createShadowGobo());

    const offWin = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 1.15), new THREE.MeshBasicMaterial({ color: "#e8f2ff" }));
    offWin.position.set(-1.38, 2.15, -2.31);
    offWin.layers.set(NOINK);
    this.officeGroup.add(offWin);
    const frameMat = mkMat("#523a26");
    for (const bx of [-1.99, -1.38, -0.77]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.22, 0.08), frameMat);
      m.position.set(bx, 2.15, -2.28);
      this.officeGroup.add(m);
    }
    for (const by of [1.56, 2.15, 2.74]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.30, 0.06, 0.08), frameMat);
      m.position.set(-1.38, by, -2.28);
      this.officeGroup.add(m);
    }
    this.officeShafts = createWindowShafts([-1.38, 2.15, -2.18], [0.55, 0.08, 0.35], "255, 232, 186", 0.12);
    this.officeGroup.add(this.officeShafts);

    // Subtle hanging ceiling lantern (peakAlpha 0.045, clear of plaques!)
    const oCord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 8), mkMat("#2a2f3a"));
    oCord.position.set(0.32, 3.04, -1.05);
    const oShade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 16, 1, true), twoTone(new THREE.MeshLambertMaterial({ color: "#3d332c", side: THREE.DoubleSide })));
    oShade.position.set(0.32, 2.68, -1.05);
    const oBulb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.75, 1.45, 0.92) }));
    oBulb.position.set(0.32, 2.60, -1.05);
    oBulb.layers.set(NOINK);
    this.officeLampCone = createLampCone([0.32, 2.60, -1.05], 1.38, 0.42, "255, 224, 168", 0.045);
    this.officeLampCone.renderOrder = 0;
    this.officeGroup.add(oCord, oShade, oBulb, this.officeLampCone);

    // Oak Mint Desk + contact AO
    const desk = buildOakTable(1.95, 0.96, DESK_TOP_Y, woodBump);
    desk.position.set(0.10, 0, 0.08);
    this.officeGroup.add(desk);
    const deskAO = new THREE.Mesh(
      new THREE.PlaneGeometry(2.45, 1.38),
      new THREE.MeshBasicMaterial({ map: aoContactOvalTex(0.46), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    deskAO.rotation.x = -Math.PI / 2;
    deskAO.position.set(0.10, 0.015, 0.08);
    deskAO.layers.set(NOINK);
    deskAO.renderOrder = 1;
    this.officeGroup.add(deskAO);

    // Small stack of SILVER coins on desk
    this.officeDeskCoinStack = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const c = createSilverCoin3D(false, 0.11, 0.026, this.coinTex);
      c.rotation.x = Math.PI / 2;
      c.position.set((i % 2) * 0.008, DESK_TOP_Y + 0.014 + i * 0.027, 0);
      this.officeDeskCoinStack.add(c);
    }
    for (let i = 0; i < 3; i++) {
      const c = createSilverCoin3D(false, 0.11, 0.026, this.coinTex);
      c.rotation.x = Math.PI / 2;
      c.position.set(0.24, DESK_TOP_Y + 0.014 + i * 0.027, 0.06);
      this.officeDeskCoinStack.add(c);
    }
    this.officeDeskCoinStack.position.set(-0.22, 0, 0.14);
    this.officeGroup.add(this.officeDeskCoinStack);

    // Balance Scale (for Shot 8/9 tipping coin fraud)
    this.officeScaleGroup = new THREE.Group();
    const sMat = mkMat("#525c6b", undefined, true);
    const sBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 14), sMat);
    sBase.position.y = 0.03;
    const sPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.62, 10), sMat);
    sPost.position.y = 0.34;
    this.officeScaleBeam = new THREE.Group();
    this.officeScaleBeam.position.set(0, 0.62, 0);
    const sBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.035, 0.035), sMat);
    const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.04, 14), mkMat("#b8c2d0", undefined, true));
    panL.position.set(-0.30, -0.18, 0);
    const panR = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.04, 14), mkMat("#b8c2d0", undefined, true));
    panR.position.set(0.30, -0.18, 0);
    const rodGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.19, 8);
    const rodL = new THREE.Mesh(rodGeo, sMat);
    rodL.position.set(-0.30, -0.09, 0);
    const rodR = new THREE.Mesh(rodGeo, sMat);
    rodR.position.set(0.30, -0.09, 0);
    const cL = createSilverCoin3D(false, 0.075, 0.02, this.coinTex);
    cL.rotation.x = Math.PI / 2; cL.position.set(-0.30, -0.14, 0);
    const cR = createSilverCoin3D(false, 0.065, 0.018, this.coinTex);
    cR.rotation.x = Math.PI / 2; cR.position.set(0.30, -0.14, 0);
    this.officeScaleBeam.add(sBar, rodL, rodR, panL, panR, cL, cR);
    this.officeScaleGroup.add(sBase, sPost, this.officeScaleBeam);
    this.officeScaleGroup.position.set(0.55, DESK_TOP_Y, -0.02);
    this.officeGroup.add(this.officeScaleGroup);

    // Diegetic plaques (positioned high right, strictly clear of Newton's head!)
    this.officePlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.52),
      new THREE.MeshBasicMaterial({ map: plaqueTex("ROYAL MINT", "1696", "#f4efe2", "#1e293b", "#2d4a66", 74) })
    );
    this.officePlaque.position.set(0.54, 2.32, -2.24);
    this.officePlaque.layers.set(NOINK);
    this.officeGroup.add(this.officePlaque);

    this.recoinPlaque = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 0.59),
      new THREE.MeshBasicMaterial({ map: plaqueTex("GREAT RECOINAGE", "1696", "#f5efe0", "#1f2937", "#7c2d12", 68) })
    );
    this.recoinPlaque.position.set(0.52, 2.38, -2.26);
    this.recoinPlaque.layers.set(NOINK);
    this.recoinPlaque.visible = false;
    this.officeGroup.add(this.recoinPlaque);

    this.chalkBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.88, 1.12),
      new THREE.MeshBasicMaterial({ map: chalkboardTex("THE SCAM", "LIGHTER COINS", "FULL VALUE") })
    );
    this.chalkBoard.position.set(0.28, 1.88, -2.26);
    this.chalkBoard.layers.set(NOINK);
    this.chalkBoard.visible = false;
    this.officeGroup.add(this.chalkBoard);

    // Detached 3D SILVER Coin Throw/Impact Prop (100% SILVER dust, sparks, AND subtle crisp flash!)
    this.thrownCoin = new ThrowImpactProp(createSilverCoin3D(false, COIN_R_THROW, 0.048, this.coinTex), {
      particleCount: 16,
      sparkColor: "#f0f5fc",
      particleColor: "#9aa6b8",
    });
    // Override starburst flash to cool silver-white thin ring (zero gold, never hides coin!)
    this.thrownCoin.flashRing.geometry.dispose();
    this.thrownCoin.flashRing.geometry = new THREE.RingGeometry(0.06, 0.095, 16);
    this.thrownCoin.flashCore.geometry.dispose();
    this.thrownCoin.flashCore.geometry = new THREE.SphereGeometry(0.036, 10, 8);
    (this.thrownCoin.flashRing.material as THREE.MeshBasicMaterial).color = new THREE.Color(1.45, 1.58, 1.85);
    (this.thrownCoin.flashRing.material as THREE.MeshBasicMaterial).opacity = 0.85;
    (this.thrownCoin.flashCore.material as THREE.MeshBasicMaterial).color = new THREE.Color(1.75, 1.88, 2.15);
    this.officeGroup.add(this.thrownCoin.group);

    // ==================== 2. DARK CLIPPER WORKSHOP (Recipe 3) ====================
    const wsWallMat = twoTone(
      new THREE.MeshPhongMaterial({
        color: "#ffffff",
        map: darkWorkshopWallTex(),
        bumpMap: woodBump,
        bumpScale: 0.025,
        specular: "#282220",
        shininess: 8,
      })
    );
    const wsFloorMat = twoTone(
      new THREE.MeshPhongMaterial({
        color: "#ffffff",
        map: darkStoneFloorTex(),
        bumpMap: floorBump,
        bumpScale: 0.022,
        specular: "#202736",
        shininess: 10,
      })
    );
    const wFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), wsFloorMat);
    wFloor.position.set(0, -0.1, 0.2);
    wFloor.receiveShadow = true;
    const wBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 0.24), wsWallMat);
    wBack.position.set(0, 1.7, -2.45);
    wBack.receiveShadow = true;
    const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), wsWallMat);
    wLeft.position.set(-3.25, 1.7, 0.2);
    const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), wsWallMat);
    wRight.position.set(3.25, 1.7, 0.2);
    const wCeil = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mkMat("#2e2726"));
    wCeil.position.set(0, 3.4, 0.2);
    this.workshopGroup.add(wFloor, wBack, wLeft, wRight, wCeil);
    addRoomAO(this.workshopGroup, { minX: -3.13, maxX: 3.13, backZ: -2.33, frontZ: 3.05, floorY: 0, ceilY: 3.3, alpha: 0.48 });

    // Focal warm hanging lantern in dark workshop
    const wCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.85, 8), mkMat("#1a1d24"));
    wCord.position.set(0.08, 2.98, -0.35);
    const wShade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 16, 1, true), twoTone(new THREE.MeshLambertMaterial({ color: "#262120", side: THREE.DoubleSide })));
    wShade.position.set(0.08, 2.58, -0.35);
    const wBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.5, 0.9) }));
    wBulb.position.set(0.08, 2.49, -0.35);
    wBulb.layers.set(NOINK);
    this.wsLampCone = createLampCone([0.08, 2.49, -0.35], 1.75, 0.62, "255, 206, 128", 0.065);
    this.wsLampCone.renderOrder = 0;
    this.workshopGroup.add(wCord, wShade, wBulb, this.wsLampCone);

    // Timber workbench
    const wsBench = buildOakTable(2.15, 1.0, DESK_TOP_Y, woodBump);
    wsBench.position.set(0.02, 0, -0.05);
    this.workshopGroup.add(wsBench);

    // Wooden vise + large silver coin mounted upright for filing close-up
    const vise = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.28), mkMat("#4e3624"));
    vise.position.set(0.18, DESK_TOP_Y + 0.12, -0.05);
    vise.castShadow = true;
    this.workshopGroup.add(vise);

    this.wsCoinMount = new THREE.Group();
    this.wsCoinMount.position.set(0.18, DESK_TOP_Y + 0.34, -0.05);
    this.wsCoinSmooth = createSilverCoin3D(false, 0.19, 0.05, this.coinTex);
    this.wsCoinRidged = createSilverCoin3D(true, 0.19, 0.05, this.coinTex);
    this.wsCoinRidged.visible = false;
    this.wsCoinMount.add(this.wsCoinSmooth, this.wsCoinRidged);
    this.workshopGroup.add(this.wsCoinMount);

    // Iron hand-file moving across the silver rim
    this.wsHandFile = new THREE.Group();
    const fBlade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.036, 0.08), mkMat("#808a99", undefined, true));
    fBlade.position.x = 0.06;
    const fHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.034, 0.22, 10), mkMat("#6b4423"));
    fHandle.rotation.z = Math.PI / 2;
    fHandle.position.x = -0.26;
    this.wsHandFile.add(fBlade, fHandle);
    this.wsHandFile.position.set(0.18, DESK_TOP_Y + 0.54, -0.05);
    this.workshopGroup.add(this.wsHandFile);

    // Wooden bowl catching silver dust filings
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.12, 0.10, 16), mkMat("#6e492b"));
    bowl.position.set(0.18, DESK_TOP_Y + 0.05, 0.22);
    this.wsBowlDust = new THREE.Mesh(
      new THREE.CircleGeometry(0.16, 18),
      new THREE.MeshBasicMaterial({ map: dustTex, transparent: true })
    );
    this.wsBowlDust.rotation.x = -Math.PI / 2;
    this.wsBowlDust.position.set(0.18, DESK_TOP_Y + 0.105, 0.22);
    this.wsBowlDust.layers.set(NOINK);
    this.workshopGroup.add(bowl, this.wsBowlDust);

    // 10 falling SILVER shaving/dust motes
    const moteGeo = new THREE.BoxGeometry(0.024, 0.012, 0.018);
    const moteMat = new THREE.MeshBasicMaterial({ color: "#eef4fc" });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      m.layers.set(NOINK);
      m.visible = false;
      this.wsDustMotes.push(m);
      this.workshopGroup.add(m);
    }

    // Iron Crucible pot + glowing molten SILVER pool
    this.wsCrucible = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.34, 16), mkMat("#2e333d", undefined, true));
    pot.position.y = 0.17;
    this.wsMoltenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.56, 1.75) });
    const molten = new THREE.Mesh(new THREE.CircleGeometry(0.23, 16), this.wsMoltenMat);
    molten.rotation.x = -Math.PI / 2;
    molten.position.y = 0.345;
    molten.layers.set(NOINK);
    const ember = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.08, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.65, 0.72, 0.25) })
    );
    ember.position.y = 0.04;
    ember.layers.set(NOINK);
    this.wsCrucible.add(pot, molten, ember);
    this.wsCrucible.position.set(0.45, DESK_TOP_Y, -0.05);
    this.wsCrucible.visible = false;
    this.workshopGroup.add(this.wsCrucible);

    this.wsOldSilverSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.52),
      new THREE.MeshBasicMaterial({ map: plaqueTex("MELTING POT", "OLD SILVER", "#282e3b", "#eef4fc", "#64748b", 52) })
    );
    this.wsOldSilverSign.position.set(0.55, 2.38, -2.26);
    this.wsOldSilverSign.layers.set(NOINK);
    this.workshopGroup.add(this.wsOldSilverSign);

    // ==================== 3. COOL ROYAL MINT PRESS / MACRO ROOM (Recipe 1) ====================
    const mWallMat = twoTone(
      new THREE.MeshPhongMaterial({
        color: "#ffffff",
        map: mintStoneWallTex(),
        bumpMap: stoneBump,
        bumpScale: 0.024,
        specular: "#202736",
        shininess: 8,
      })
    );
    const mFloorMat = twoTone(
      new THREE.MeshPhongMaterial({
        color: "#a8b3c2",
        bumpMap: floorBump,
        bumpScale: 0.018,
        specular: "#222938",
        shininess: 10,
      })
    );
    const mFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mFloorMat);
    mFloor.position.set(0, -0.1, 0.2);
    mFloor.receiveShadow = true;
    const mBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 0.24), mWallMat);
    mBack.position.set(0, 1.7, -2.45);
    mBack.receiveShadow = true;
    const mLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), mWallMat);
    mLeft.position.set(-3.25, 1.7, 0.2);
    const mRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), mWallMat);
    mRight.position.set(3.25, 1.7, 0.2);
    const mCeil = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mkMat("#96a2b5"));
    mCeil.position.set(0, 3.4, 0.2);
    this.mintGroup.add(mFloor, mBack, mLeft, mRight, mCeil);
    addRoomAO(this.mintGroup, { minX: -3.13, maxX: 3.13, backZ: -2.33, frontZ: 3.05, floorY: 0, ceilY: 3.3, alpha: 0.42 });
    this.mintGroup.add(createShadowGobo());

    const mWin = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.85), new THREE.MeshBasicMaterial({ color: "#cce6ff" }));
    mWin.position.set(-1.35, 2.34, -2.31);
    mWin.layers.set(NOINK);
    this.mintGroup.add(mWin);
    for (let i = -2; i <= 2; i++) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.90, 8), mkMat("#2e3440", undefined, true));
      b.position.set(-1.35 + i * 0.22, 2.34, -2.26);
      b.castShadow = true;
      this.mintGroup.add(b);
    }
    this.mintShafts = createWindowShafts([-1.35, 2.34, -2.20], [0.45, 0.05, 0.25], "188, 224, 255", 0.14);
    this.mintGroup.add(this.mintShafts);
    this.mintLampCone = createLampCone([0.12, 2.58, -1.05], 1.45, 0.36, "255, 214, 145", 0.048);
    this.mintLampCone.renderOrder = 0;
    this.mintGroup.add(this.mintLampCone);

    // Mint bench
    const mBench = buildOakTable(2.0, 0.96, DESK_TOP_Y, woodBump);
    mBench.position.set(0.04, 0, -0.02);
    this.mintGroup.add(mBench);

    // Macro hero 3D Silver Coins (comparison pair in Shot 13 + solo hero in Shots 4/17)
    this.mintMacroSmooth = createSilverCoin3D(false, 0.34, 0.088, this.coinTex);
    this.mintMacroSmooth.position.set(-0.42, 1.38, 0.0);
    this.mintMacroRidged = createSilverCoin3D(true, 0.34, 0.088, this.coinTex);
    this.mintMacroRidged.position.set(0.42, 1.38, 0.0);
    this.mintGroup.add(this.mintMacroSmooth, this.mintMacroRidged);

    // Pile of uneven old hammered coins (Shot 14)
    this.mintPile = new THREE.Group();
    for (let i = 0; i < 16; i++) {
      const c = createSilverCoin3D(false, 0.115, 0.026, this.coinTex);
      const a = (i * 2.39996) % (Math.PI * 2);
      const r = Math.sqrt(i / 16) * 0.42;
      c.rotation.set(Math.PI / 2 + ((i % 3) - 1) * 0.18, 0, a);
      c.position.set(Math.cos(a) * r, DESK_TOP_Y + 0.025 + Math.floor(i / 5) * 0.028, Math.sin(a) * r * 0.72);
      this.mintPile.add(c);
    }
    this.mintPile.visible = false;
    this.mintGroup.add(this.mintPile);

    // Royal Mint Screw Press (Shot 12)
    const pressGrp = new THREE.Group();
    const ironMat = mkMat("#384152", undefined, true);
    const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.56), ironMat);
    pBase.position.y = DESK_TOP_Y + 0.07;
    const pColL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.18), ironMat);
    pColL.position.set(-0.36, DESK_TOP_Y + 0.58, 0);
    const pColR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.18), ironMat);
    pColR.position.set(0.36, DESK_TOP_Y + 0.58, 0);
    const pTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 0.24), ironMat);
    pTop.position.y = DESK_TOP_Y + 1.06;
    this.mintPressHead = new THREE.Group();
    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.58, 12), mkMat("#b0bac9", undefined, true));
    screw.position.y = DESK_TOP_Y + 0.85;
    const stampDie = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.10, 16), mkMat("#cbd5e1", undefined, true));
    stampDie.position.y = DESK_TOP_Y + 0.54;
    this.mintPressWheel = new THREE.Group();
    this.mintPressWheel.position.y = DESK_TOP_Y + 1.18;
    const wBar = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.055, 0.055), mkMat("#525e73", undefined, true));
    const wBallL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), ironMat); wBallL.position.x = -0.58;
    const wBallR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), ironMat); wBallR.position.x = 0.58;
    this.mintPressWheel.add(wBar, wBallL, wBallR);
    this.mintPressHead.add(screw, stampDie);
    pressGrp.add(pBase, pColL, pColR, pTop, this.mintPressHead, this.mintPressWheel);
    pressGrp.position.set(0.28, 0, -0.05);
    pressGrp.visible = false;
    this.mintGroup.add(pressGrp);
    this.mintPressHead.userData.pressGrp = pressGrp;

    // Mint diegetic wall plaques (upper right/center clear of heads)
    this.mintSign1660 = new THREE.Mesh(
      new THREE.PlaneGeometry(1.30, 0.57),
      new THREE.MeshBasicMaterial({ map: plaqueTex("1660s MINT", "MILLED EDGE", "#eef2f6", "#1e293b", "#335273", 50) })
    );
    this.mintSign1660.position.set(0.45, 2.38, -2.26);
    this.mintSign1660.layers.set(NOINK);
    this.mintSign1mmQ = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 0.58),
      new THREE.MeshBasicMaterial({ map: plaqueTex("ROYAL MINT", "1 mm MISSING?", "#eef2f6", "#1e293b", "#475569", 46) })
    );
    this.mintSign1mmQ.position.set(0.42, 2.38, -2.26);
    this.mintSign1mmQ.layers.set(NOINK);
    this.mintSignCaught = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 0.60),
      new THREE.MeshBasicMaterial({ map: plaqueTex("RIDGED RIM", "1 mm = CAUGHT", "#5e1c24", "#ffffff", "#dc2626", 46) })
    );
    this.mintSignCaught.position.set(0.42, 2.38, -2.26);
    this.mintSignCaught.layers.set(NOINK);
    this.mintGroup.add(this.mintSign1660, this.mintSign1mmQ, this.mintSignCaught);

    // ==================== 4. EXPRESSIVE STICKMAN CAST ====================
    this.newton = new HybridActor(
      {
        piel: "#ffffff", tinta: "#1e1424", brazos: "#1e1424", piernas: "#1e1424", pies: "#1e1424",
        ancho: 1.04,
        ropa: { color: "#2b3d5c", color2: "#f2efe8", patron: "traje", corbata: "#7d2932", cuello: "#f2efe8" },
        pelo: "largo", colorPelo: "#d8dce4", gafas: "redondas", cejas: "normal",
      },
      1.74, 1.5
    );
    this.thief = new HybridActor(
      {
        piel: "#ffffff", tinta: "#1e1424", brazos: "#1e1424", piernas: "#1e1424", pies: "#1e1424",
        ancho: 1.02,
        ropa: { color: "#3d3430", color2: "#26201e", patron: "delantal" },
        sombrero: "capucha", colorSombrero: "#2c2422", cejas: "gruesas",
      },
      1.68, 1.5
    );
    this.clerk = new HybridActor(
      {
        piel: "#ffffff", tinta: "#1e1424", brazos: "#1e1424", piernas: "#1e1424", pies: "#1e1424",
        ancho: 1.0,
        ropa: { color: "#e6ecf2", color2: "#3f5f75", patron: "peto" },
        sombrero: "gorra", colorSombrero: "#2f495c",
      },
      1.70, 1.5
    );

    this.root.add(this.officeGroup, this.workshopGroup, this.mintGroup, this.newton.group, this.thief.group, this.clerk.group);
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const shot = SHOTS.find((s) => s.id === id) ?? SHOTS[0];
    const mood = MOODS[shot.mood];
    const t = f / FPS;
    const b1 = blinkAt(t, 0.2);
    const b2 = blinkAt(t, 1.4);

    // Lighting & TONE / CHAR uniforms from SCENE_RECIPES.md
    this.sun.color.set(mood.sunCol);
    this.sun.intensity = mood.sunI;
    this.sun.position.set(...mood.sunPos);
    this.sun.target.position.set(...mood.sunTarget);
    this.sun.shadow.radius = mood.sunRadius;
    this.hemi.color.set(mood.sky);
    this.hemi.groundColor.set(mood.ground);
    this.hemi.intensity = mood.hemiI;
    scene.fog = new THREE.Fog(untone(mood.fog), mood.fogNear, mood.fogFar);

    TONE.uLitCol.value.set(...mood.lit);
    TONE.uShadeCol.value.set(...mood.shade);
    TONE.uShadeLift.value.set(...mood.lift);
    TONE.uLambert.value = mood.lambert;
    TONE.uSideK.value = mood.sideK;
    TONE.uTerm.value = mood.term;
    TONE.uBounce.value.set(...mood.bounce);
    TONE.uSat.value = mood.sat;
    CHAR.uCharTint.value.set(...mood.charTint);
    CHAR.uCharShade.value = mood.charShade;
    CHAR.uGrad.value = mood.charGrad;
    CHAR.uBodyGrad.value = mood.bodyGrad;
    CHAR.uSideTint.value.set(...mood.sideTint);

    // Camera + 5-frame impact shake during Shot 1 silver coin slam!
    const cm = camAt(shot, f);
    const shk = id === 1 ? impactShakeAt(f, Math.round(THROW_IMPACT_S * FPS), 5, 1.0) : { dx: 0, dy: 0, roll: 0 };
    cam.position.set(cm.pos[0] + shk.dx, cm.pos[1] + shk.dy, cm.pos[2]);
    cam.fov = cm.fov;
    cam.updateProjectionMatrix();
    const r = cm.roll + shk.roll;
    cam.up.set(Math.sin(r), Math.cos(r), 0);
    cam.lookAt(...cm.look);

    // Room & actor visibility defaults
    this.officeGroup.visible = shot.set === "office";
    this.workshopGroup.visible = shot.set === "workshop";
    this.mintGroup.visible = shot.set === "mint";

    this.newton.group.visible = false;
    this.thief.group.visible = false;
    this.clerk.group.visible = false;
    this.thrownCoin.group.visible = false;
    this.officeScaleGroup.visible = false;
    this.officePlaque.visible = false;
    this.recoinPlaque.visible = false;
    this.chalkBoard.visible = false;
    this.officeDeskCoinStack.visible = true;

    this.wsCrucible.visible = false;
    this.wsCoinMount.visible = false;
    this.wsCoinSmooth.visible = true;
    this.wsCoinRidged.visible = false;
    this.wsHandFile.visible = false;
    this.wsBowlDust.visible = false;
    this.wsOldSilverSign.visible = false;
    for (const m of this.wsDustMotes) m.visible = false;

    this.mintMacroSmooth.visible = false;
    this.mintMacroRidged.visible = false;
    this.mintPile.visible = false;
    (this.mintPressHead.userData.pressGrp as THREE.Group).visible = false;
    this.mintSign1660.visible = false;
    this.mintSign1mmQ.visible = false;
    this.mintSignCaught.visible = false;

    let focus: C3 = [0, 1.35, -0.3];

    if (id === 1) {
      // S01 [0.00-2.00s]: Hook! Newton slams SILVER coin onto oak desk with silver sparks & hit-stop
      this.officePlaque.visible = true;
      this.thrownCoin.group.visible = true;
      const released = t >= THROW_RELEASE_S;
      const impacted = t >= THROW_IMPACT_S;
      if (!released) {
        // Show the exact 3D silver coin in Newton's raised hand from Frame 0 (zero anachronistic '$'!)
        this.thrownCoin.projectile.visible = true;
        this.thrownCoin.projectile.position.set(THROW_CFG.startPos[0], THROW_CFG.startPos[1], THROW_CFG.startPos[2]);
        this.thrownCoin.projectile.rotation.set(0.08, 0.25, 0.0);
        this.thrownCoin.projectile.scale.set(1, 1, 1);
        this.thrownCoin.flashRing.visible = false;
        this.thrownCoin.flashCore.visible = false;
        for (const p of this.thrownCoin.particles) p.mesh.visible = false;
      } else {
        this.thrownCoin.update(f, FPS, THROW_CFG);
        const p = this.thrownCoin.projectile;
        if (t > 1.32) {
          const uFlat = smooth((t - 1.32) / 0.28);
          p.rotation.set(
            p.rotation.x + (Math.PI / 2 - p.rotation.x) * uFlat,
            p.rotation.y * (1 - uFlat),
            p.rotation.z * (1 - uFlat)
          );
        }
        const rotM = new THREE.Matrix4().makeRotationFromEuler(p.rotation);
        const nz = rotM.elements[9]; // world-space Y component of coin's local Z face-normal
        const minY = DESK_TOP_Y + 0.025 * Math.abs(nz) + COIN_R_THROW * Math.sqrt(Math.max(0, 1 - nz * nz));
        if (t > 1.32) {
          const uFlat = smooth((t - 1.32) / 0.28);
          p.position.y = Math.max(minY, p.position.y + (minY - p.position.y) * uFlat);
        } else {
          p.position.y = Math.max(minY, p.position.y);
        }
      }

      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.52, 0, -0.58],
        expresion: impacted ? "sorpresa" : "serio",
        boca: 0,
        parpadeo: b1,
        mira: [0.35, impacted ? 0.15 : -0.05],
        pose: !released ? "holding_high" : impacted ? "arms_up" : "pointing",
        objeto: null,
        mano: "der",
        inclinacion: released ? 10 : -4,
        t,
      }, cam);
      focus = [0.02, 1.24, -0.25];
    } else if (id === 2) {
      // S02 [2.00-3.90s]: Low 3/4 Dutch tilt Newton worried about smooth rim
      this.officePlaque.visible = true;
      this.officeScaleGroup.visible = false;
      this.newton.group.visible = true;
      const pc = poseCycle(t - 2.0, ["holding_high", "pensativo", "pointing"], 1.1);
      this.newton.update({
        pos: [-0.40, 0, -0.56],
        expresion: "enfado",
        boca: 0,
        parpadeo: b1,
        mira: [0.25, 0.05],
        ...pc,
        objeto: null,
        mano: "der",
        inclinacion: 6,
        t,
      }, cam);
      focus = [-0.20, 1.32, -0.35];
    } else if (id === 3) {
      // S03 [3.90-5.22s]: Close-up silver coin stack + flat balance
      this.officeScaleGroup.visible = true;
      this.officeScaleBeam.rotation.z = 0.04;
      focus = [0.04, 0.94, 0.10];
    } else if (id === 4) {
      // S04 [5.22-7.74s]: Hero rotating smooth REAL SILVER coin
      this.mintMacroSmooth.visible = true;
      this.mintMacroSmooth.position.set(0, 1.38, 0.0);
      this.mintMacroSmooth.rotation.set(0.08 * Math.sin(t * 2), (t - 5.2) * 1.45, 0.06);
      focus = [0, 1.38, 0];
    } else if (id === 5) {
      // S05 [7.74-10.59s]: Dark Workshop — thief eyes smooth coin
      this.wsCoinMount.visible = true;
      this.wsBowlDust.visible = true;
      this.thief.group.visible = true;
      this.thief.update({
        pos: [-0.48, 0, -0.58],
        expresion: "sospecha",
        boca: 0,
        parpadeo: b2,
        mira: [0.35, 0.18],
        ...poseCycle(t - 7.74, ["idle", "holding_low"], 1.3),
        objeto: null,
        inclinacion: 9,
        t,
      }, cam);
      focus = [-0.15, 1.24, -0.30];
    } else if (id === 6) {
      // S06 [10.59-13.30s]: Close-up thief actively FILING silver coin + dropping SILVER dust!
      this.wsCoinMount.visible = true;
      this.wsHandFile.visible = true;
      this.wsBowlDust.visible = true;
      const stroke = Math.sin(t * 14.0);
      this.wsHandFile.position.set(0.18 + stroke * 0.14, DESK_TOP_Y + 0.54, -0.05);
      this.wsHandFile.rotation.z = 0.04 * stroke;
      // 10 falling silver dust motes
      for (let i = 0; i < this.wsDustMotes.length; i++) {
        const m = this.wsDustMotes[i];
        m.visible = true;
        const life = ((t * 1.9 + i * 0.17) % 1);
        m.position.set(
          0.16 + Math.sin(i * 3.1) * 0.07 + stroke * 0.03 * (1 - life),
          DESK_TOP_Y + 0.52 - life * 0.42,
          -0.02 + Math.cos(i * 2.7) * 0.06
        );
        m.rotation.set(t * 5 + i, t * 3, 0);
        const sc = 1 - life * 0.4;
        m.scale.set(sc, sc, sc);
      }
      this.thief.group.visible = true;
      this.thief.update({
        pos: [-0.52, 0, -0.58],
        expresion: "pillo",
        boca: 0,
        parpadeo: b2,
        mira: [0.45, 0.2],
        pose: "push",
        inclinacion: 13 + stroke * 2,
        t,
      }, cam);
      focus = [0.06, 1.18, -0.15];
    } else if (id === 7) {
      // S07 [13.30-15.67s]: Thief + glowing molten SILVER crucible ("OLD SILVER")
      this.wsCrucible.visible = true;
      this.wsOldSilverSign.visible = true;
      this.thief.group.visible = true;
      this.thief.update({
        pos: [-0.46, 0, -0.58],
        expresion: "codicia",
        boca: 0,
        parpadeo: b2,
        mira: [0.42, 0.12],
        pose: "holding_high",
        objeto: "saco",
        colorObjeto: "#94a3b8",
        inclinacion: 8,
        t,
      }, cam);
      focus = [0.02, 1.18, -0.35];
    } else if (id === 8) {
      // S08 [15.67-18.01s]: Chalkboard "LIGHTER COINS · FULL VALUE" + tipping balance
      this.chalkBoard.visible = true;
      this.officeScaleGroup.visible = true;
      this.officeScaleBeam.rotation.z = 0.28 + Math.sin(t * 3) * 0.04;
      this.thief.group.visible = true;
      this.thief.update({
        pos: [-0.72, 0, -0.56],
        expresion: "pillo",
        boca: 0,
        parpadeo: b2,
        mira: [0.55, -0.15],
        pose: "pointing",
        objeto: null,
        t,
      }, cam);
      focus = [0.15, 1.56, -1.3];
    } else if (id === 9) {
      // S09 [18.01-19.73s]: Economy cracked! Tilted scale + Newton shocked
      this.officePlaque.visible = true;
      this.officeScaleGroup.visible = true;
      this.officeScaleBeam.rotation.z = 0.56;
      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.36, 0, -0.56],
        expresion: "sorpresa",
        boca: 0,
        parpadeo: 0,
        mira: [0.35, 0.12],
        pose: "arms_up",
        inclinacion: -7,
        t,
      }, cam);
      focus = [0.0, 1.28, -0.4];
    } else if (id === 10) {
      // S10 [19.73-22.21s]: Central doubt — Newton with lupa + "1 mm MISSING?"
      this.mintSign1mmQ.visible = true;
      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.38, 0, -0.56],
        expresion: "pensativo",
        boca: 0,
        parpadeo: b1,
        mira: [0.25, -0.08],
        ...poseCycle(t - 19.73, ["holding_high", "pointing"], 1.2),
        objeto: "lupa",
        mano: "der",
        inclinacion: 6,
        t,
      }, cam);
      focus = [-0.08, 1.40, -0.45];
    } else if (id === 11) {
      // S11 [22.21-24.68s]: Reveal "1660s · MILLED EDGE" plaque
      this.mintSign1660.visible = true;
      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.46, 0, -0.56],
        expresion: "serio",
        boca: 0,
        parpadeo: b1,
        mira: [0.45, -0.25],
        pose: "pointing",
        mano: "der",
        inclinacion: 4,
        t,
      }, cam);
      focus = [-0.02, 1.48, -0.9];
    } else if (id === 12) {
      // S12 [24.68-27.50s]: Mint Clerk operating screw press stamping ridges
      const pressGrp = this.mintPressHead.userData.pressGrp as THREE.Group;
      pressGrp.visible = true;
      const cyc = (Math.sin(t * 5.2) + 1) / 2;
      this.mintPressHead.position.y = -0.26 * cyc;
      this.mintPressWheel.rotation.y = cyc * 1.4;
      this.clerk.group.visible = true;
      this.clerk.update({
        pos: [-0.54, 0, -0.55],
        expresion: "serio",
        boca: 0,
        parpadeo: b2,
        mira: [0.45, 0.1],
        action: "push",
        inclinacion: 11 + cyc * 4,
        t,
      }, cam);
      focus = [0.1, 1.24, -0.35];
    } else if (id === 13) {
      // S13 [27.50-29.95s]: MACRO 3D COMPARISON — Smooth clipped silver vs 36-ridge milled silver!
      this.mintMacroSmooth.visible = true;
      this.mintMacroRidged.visible = true;
      this.mintMacroSmooth.position.set(-0.32, 1.38, 0.0);
      this.mintMacroRidged.position.set(0.32, 1.38, 0.0);
      this.mintMacroSmooth.scale.set(0.84, 0.84, 0.84);
      this.mintMacroRidged.scale.set(0.84, 0.84, 0.84);
      // Angle slightly toward upper-left key light so BOTH silver faces gleam cleanly!
      this.mintMacroSmooth.rotation.set(0.10, -0.22 + Math.sin(t * 1.8) * 0.20, 0.0);
      this.mintMacroRidged.rotation.set(0.10, -0.58 + Math.sin(t * 1.8 + 0.4) * 0.20, 0.0);
      focus = [0, 1.38, 0];
    } else if (id === 14) {
      // S14 [29.95-31.50s]: Pile of old hammered silver coins circulating
      this.mintPile.visible = true;
      focus = [0, 0.96, 0.05];
    } else if (id === 15) {
      // S15 [31.50-34.32s]: Warden Isaac Newton pushes "GREAT RECOINAGE · 1696"
      this.recoinPlaque.visible = true;
      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.42, 0, -0.56],
        expresion: "serio",
        boca: 0,
        parpadeo: b1,
        mira: [0.3, -0.15],
        ...poseCycle(t - 31.5, ["pointing", "hands_on_hips"], 1.35),
        inclinacion: 6,
        t,
      }, cam);
      focus = [-0.02, 1.38, -0.5];
    } else if (id === 16) {
      // S16 [34.32-36.90s]: Melting old silver down in glowing crucible
      this.wsCrucible.visible = true;
      this.wsOldSilverSign.visible = true;
      this.clerk.group.visible = true;
      this.clerk.update({
        pos: [-0.48, 0, -0.58],
        expresion: "serio",
        boca: 0,
        parpadeo: b2,
        mira: [0.42, 0.15],
        pose: "holding_high",
        objeto: null,
        inclinacion: 7,
        t,
      }, cam);
      focus = [0.05, 1.18, -0.35];
    } else if (id === 17) {
      // S17 [36.90-39.40s]: GOLDEN PAYOFF (Recipe 4) — Hero ridged 3D silver coin + proud Newton!
      this.mintMacroRidged.visible = true;
      this.mintMacroRidged.scale.set(0.88, 0.88, 0.88);
      this.mintMacroRidged.position.set(0.32, 1.44, 0.12);
      this.mintMacroRidged.rotation.set(0.08, -0.45 + Math.sin((t - 36.9) * 1.8) * 0.32, 0.04);
      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.46, 0, -0.52],
        expresion: "orgulloso",
        boca: 0,
        parpadeo: b1,
        mira: [0.42, -0.04],
        pose: "pointing",
        mano: "der",
        inclinacion: 4,
        t,
      }, cam);
      focus = [-0.06, 1.38, -0.18];
    } else if (id === 18) {
      // S18 [39.40-42.27s]: Workshop proof — thief tries filing a ridged rim
      this.wsCoinMount.visible = true;
      this.wsCoinSmooth.visible = false;
      this.wsCoinRidged.visible = true;
      this.wsHandFile.visible = true;
      this.wsBowlDust.visible = true;
      const stroke = Math.sin(t * 15.0);
      this.wsHandFile.position.set(0.18 + stroke * 0.13, DESK_TOP_Y + 0.54, -0.05);
      for (let i = 0; i < 6; i++) {
        const m = this.wsDustMotes[i];
        m.visible = true;
        const life = ((t * 2.1 + i * 0.21) % 1);
        m.position.set(0.18 + Math.sin(i * 2.8) * 0.06, DESK_TOP_Y + 0.51 - life * 0.40, -0.02);
      }
      this.thief.group.visible = true;
      this.thief.update({
        pos: [-0.50, 0, -0.58],
        expresion: "nervioso",
        boca: 0,
        parpadeo: b2,
        mira: [0.45, 0.15],
        pose: "push",
        inclinacion: 12,
        t,
      }, cam);
      focus = [0.06, 1.18, -0.15];
    } else if (id === 19) {
      // S19 [42.27-44.30s]: Red alert plaque "1 mm = CAUGHT"
      this.mintSignCaught.visible = true;
      this.mintMacroRidged.visible = true;
      this.mintMacroRidged.scale.set(0.84, 0.84, 0.84);
      this.mintMacroRidged.position.set(0.38, 1.24, 0.08);
      this.mintMacroRidged.rotation.set(0.10, -0.46 + Math.sin(t * 2) * 0.25, 0);
      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.46, 0, -0.56],
        expresion: "orgulloso",
        boca: 0,
        parpadeo: b1,
        mira: [0.35, -0.1],
        pose: "pointing",
        inclinacion: 4,
        t,
      }, cam);
      focus = [-0.02, 1.38, -0.45];
    } else {
      // S20 [44.30-46.03s]: Seamless Loop Ending — Newton expresion: "orgulloso" + real 3D silver coin!
      this.officePlaque.visible = true;
      this.officeDeskCoinStack.visible = true;
      this.thrownCoin.group.visible = true;
      this.thrownCoin.projectile.visible = true;
      this.thrownCoin.projectile.position.set(0.22, 1.56, -0.42);
      this.thrownCoin.projectile.rotation.set(0.08, -0.35 + Math.sin(t * 2.4) * 0.25, 0.0);
      this.thrownCoin.projectile.scale.set(1, 1, 1);
      this.thrownCoin.flashRing.visible = false;
      this.thrownCoin.flashCore.visible = false;
      for (const p of this.thrownCoin.particles) p.mesh.visible = false;

      this.newton.group.visible = true;
      this.newton.update({
        pos: [-0.48, 0, -0.58],
        expresion: "orgulloso",
        boca: 0,
        parpadeo: b1,
        mira: [0.15, 0.0],
        pose: "holding_high",
        objeto: null,
        mano: "der",
        inclinacion: 2,
        t,
      }, cam);
      focus = [-0.14, 1.34, -0.35];
    }

    return { shot, mood, focus };
  }

  dispose() {
    this.thrownCoin.dispose();
    this.newton.dispose();
    this.thief.dispose();
    this.clerk.dispose();
  }
}

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

const Inner: React.FC<{ id: number; frame: number }> = ({ id, frame }) => {
  const { camera, scene } = useThree();
  const world = useMemo(() => new NewtonCoinsWorld(), []);
  const shot = SHOTS.find((s) => s.id === id) ?? SHOTS[0];
  const initMood = MOODS[shot.mood];

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
      bloom: new BloomEffect({
        blendFunction: BlendFunction.ADD,
        intensity: initMood.bloomI,
        luminanceThreshold: initMood.bloomThresh,
        luminanceSmoothing: 0.2,
        mipmapBlur: true,
        levels: 6,
        radius: initMood.bloomR,
      }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES[initMood.grade], GRADE_STRENGTH[initMood.grade]),
    }),
    [camera, scene] // eslint-disable-line react-hooks/exhaustive-deps
  );

  useEffect(() => () => {
    if (typeof fx.ink.dispose === "function") fx.ink.dispose();
    world.dispose();
  }, [fx, world]);

  const post = useMemo(
    () => (
      <EffectComposer multisampling={4}>
        <primitive key="ink" object={fx.ink} dispose={null} />
        <primitive key="lens-pre" object={fx.lens.pre} dispose={null} />
        <primitive key="lens" object={fx.lens.main} dispose={null} />
        <primitive key="bloom" object={fx.bloom} dispose={null} />
        <primitive key="tone" object={fx.tone} dispose={null} />
        <primitive key="grade" object={fx.grade} dispose={null} />
      </EffectComposer>
    ),
    [fx]
  );

  const cam = camera as THREE.PerspectiveCamera;
  const { mood, focus } = world.update(id, frame, cam, scene);

  fx.bloom.intensity = mood.bloomI;
  fx.bloom.luminanceMaterial.threshold = mood.bloomThresh;
  cam.getWorldDirection(fwd);
  fpt.set(focus[0], focus[1], focus[2]);
  fx.lens.focus = Math.max(0.4, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = dofAt(id);
  gradeFor(fx.grade, mood.grade);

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
      shadows="soft"
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 42, near: 0.2, far: 120 }}
    >
      <Inner id={id} frame={frame} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const NewtonCoinsShort: React.FC<{ overrideFrame?: number }> = ({ overrideFrame }) => {
  const currentFrame = useCurrentFrame();
  const f = overrideFrame ?? currentFrame;
  const sub = subtitleAt(f / FPS);

  return (
    <AbsoluteFill style={{ background: "#b6c2cf" }}>
      {layersAt(f).map((l, i) => (
        <ShotView key={i ? "over" : "base"} id={l.id} alpha={l.alpha} frame={f} />
      ))}
      <Subtitles text={sub} yFraction={0.72} />
    </AbsoluteFill>
  );
};
