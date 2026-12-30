// Isolated A/B Benchmark Composition (1080x1920 @ 30fps, 20 frames)
//   Frames  0.. 9: BEFORE (current baseline PinkCellShort cell look, bloom 0.40, GRADE_DAY)
//   Frames 10..19: AFTER  (5 lightweight upgrades: AO strips, PCFSoftShadowMap window-bar shadows,
//                          additive volumetric light shafts + lamp cone, procedural bump maps,
//                          deeper cool-shadow GRADE_CINEMATIC + subtle bloom 0.13 <= 0.15)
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
import { HybridActor } from "../../hybrid/HybridActor";
import { Subtitles } from "../../hybrid/Subtitles";
import {
  addRoomAO,
  aoContactOvalTex,
  cinderblockBumpTex,
  concreteBumpTex,
  createWindowShafts,
  createLampCone,
} from "../../hybrid/bgAtmosphere";
import { cellWallTex, cellFloorTex, drawClockCanvas, tallyMarksTex } from "../pink_cell/cellTextures";

export const BG_AB_FRAMES = 20;

const buildCellWorld = (upgraded: boolean) => {
  const root = new THREE.Group();

  // Key directional light (only shadow caster in shade.ts twoTone pipeline)
  const sun = new THREE.DirectionalLight(upgraded ? "#fff0d8" : "#f2f6ff", upgraded ? 2.9 : 2.7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 0.5;
  sun.shadow.camera.far = 20;
  sun.shadow.camera.left = -5.5;
  sun.shadow.camera.right = 5.5;
  sun.shadow.camera.top = 5.5;
  sun.shadow.camera.bottom = -5.5;
  if (upgraded) {
    // Upper-left-front light so off-camera window-bar frame casts silky diagonal shadows across wall & floor
    sun.position.set(-3.4, 4.4, 3.6);
    sun.target.position.set(0.35, 0.75, -2.0);
    sun.shadow.radius = 4;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.02;
  } else {
    sun.position.set(5.2, 5.8, 5.4);
    sun.target.position.set(0, 0, 0);
  }
  root.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight(
    upgraded ? "#a9c0e0" : "#dae6f5",
    upgraded ? "#475266" : "#8b92a0",
    upgraded ? 0.52 : 0.64
  );
  root.add(hemi);

  const wallMap = cellWallTex("#c7ced9", "#788191");
  const floorMap = cellFloorTex("#b0b7c4", "#6b7385");

  const wallMat = upgraded
    ? twoTone(
        new THREE.MeshPhongMaterial({
          color: "#ffffff",
          map: wallMap,
          bumpMap: cinderblockBumpTex(2, 1.5),
          bumpScale: 0.026,
          specular: "#202736",
          shininess: 8,
        })
      )
    : twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: wallMap }));

  const floorMat = upgraded
    ? twoTone(
        new THREE.MeshPhongMaterial({
          color: "#ffffff",
          map: floorMap,
          bumpMap: concreteBumpTex(3, 3),
          bumpScale: 0.018,
          specular: "#222938",
          shininess: 10,
        })
      )
    : twoTone(new THREE.MeshLambertMaterial({ color: "#ffffff", map: floorMap }));

  const benchMat = upgraded
    ? twoTone(
        new THREE.MeshPhongMaterial({
          color: "#9aa3b2",
          bumpMap: concreteBumpTex(1.5, 1.0),
          bumpScale: 0.016,
          specular: "#1f2430",
          shininess: 8,
        })
      )
    : twoTone(new THREE.MeshLambertMaterial({ color: "#969eab" }));

  const mkSimple = (color: string, shiny = false) =>
    twoTone(
      shiny
        ? new THREE.MeshPhongMaterial({ color, specular: "#ffe8c2", shininess: 26 })
        : new THREE.MeshLambertMaterial({ color })
    );

  // Room shell
  const cFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), floorMat);
  cFloor.position.set(0, -0.1, 0.2);
  cFloor.receiveShadow = true;
  const cBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 0.24), wallMat);
  cBack.position.set(0, 1.7, -2.45);
  cBack.receiveShadow = true;
  const cLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), wallMat);
  cLeft.position.set(-3.25, 1.7, 0.2);
  cLeft.receiveShadow = true;
  const cRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), wallMat);
  cRight.position.set(3.25, 1.7, 0.2);
  cRight.receiveShadow = true;
  const cCeil = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mkSimple(upgraded ? "#9ba6bc" : "#dde2ea"));
  cCeil.position.set(0, 3.4, 0.2);
  root.add(cFloor, cBack, cLeft, cRight, cCeil);

  // Back-left barred window
  const winSky = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.72),
    new THREE.MeshBasicMaterial({ color: upgraded ? "#cce6ff" : "#b6d8f8" })
  );
  winSky.position.set(-1.32, 2.38, -2.31);
  winSky.layers.set(NOINK);
  root.add(winSky);
  const barMat = mkSimple("#2e3440", true);
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 8), barMat);
    bar.position.set(-1.32 + i * 0.22, 2.38, -2.26);
    bar.castShadow = upgraded;
    root.add(bar);
  }
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.18), mkSimple("#6c7482"));
  sill.position.set(-1.32, 1.98, -2.26);
  sill.castShadow = upgraded;
  root.add(sill);

  // Bunk + mattress + blanket + pillow
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.56, 0.85), benchMat);
  bench.position.set(-1.15, 0.28, -1.75);
  bench.castShadow = true;
  bench.receiveShadow = true;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.80), mkSimple("#d6dbe3"));
  mattress.position.set(-1.15, 0.63, -1.75);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.82), mkSimple("#526885"));
  blanket.position.set(-0.56, 0.74, -1.75);
  blanket.castShadow = true;
  blanket.receiveShadow = true;
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.54), mkSimple("#eef1f7"));
  pillow.position.set(-1.78, 0.75, -1.75);
  pillow.rotation.set(0, 0.08, -0.05);
  root.add(bench, mattress, blanket, pillow);

  // Hanging industrial ceiling lamp + warm HDR bulb
  const lampGrp = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 8), barMat);
  cord.position.set(0, 3.04, 0);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.18, 16, 1, true),
    twoTone(new THREE.MeshLambertMaterial({ color: "#343b48", side: THREE.DoubleSide }))
  );
  shade.position.set(0, 2.66, 0);
  const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.06, 12), barMat);
  shadeCap.position.set(0, 2.74, 0);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 12, 10),
    new THREE.MeshBasicMaterial({
      color: upgraded ? new THREE.Color(1.85, 1.48, 0.92) : new THREE.Color(1.4, 1.28, 0.96),
    })
  );
  bulb.position.set(0, 2.57, 0);
  bulb.layers.set(NOINK);
  lampGrp.add(cord, shade, shadeCap, bulb);
  lampGrp.position.set(0.05, 0.0, -0.75);
  root.add(lampGrp);

  // Tally marks & 00:15 clock
  const tally = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.36),
    new THREE.MeshBasicMaterial({ map: tallyMarksTex(), transparent: true, depthWrite: false })
  );
  tally.position.set(0.44, 1.92, -2.30);
  tally.layers.set(NOINK);
  root.add(tally);

  const cc = document.createElement("canvas");
  cc.width = 512;
  cc.height = 224;
  drawClockCanvas(cc.getContext("2d")!, "00:15", false);
  const cTex = new THREE.CanvasTexture(cc);
  cTex.colorSpace = THREE.SRGBColorSpace;
  const clockMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.49), new THREE.MeshBasicMaterial({ map: cTex }));
  clockMesh.position.set(0.44, 2.48, -2.28);
  clockMesh.layers.set(NOINK);
  root.add(clockMesh);

  // Blurred foreground prison bars
  const fgMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1c2029" }));
  const fgL = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.8, 10), fgMat);
  fgL.position.set(-0.255, 1.65, 1.50);
  const fgR = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 3.8, 10), fgMat);
  fgR.position.set(0.565, 1.65, 1.50);
  root.add(fgL, fgR);

  // === UPGRADE LAYERS (active ONLY in AFTER) ===
  if (upgraded) {
    // 1. Procedural Ambient Occlusion along wall-floor, wall-ceiling, corners, and under bunk
    addRoomAO(root, {
      minX: -3.13,
      maxX: 3.13,
      backZ: -2.33,
      frontZ: 3.05,
      floorY: 0.0,
      ceilY: 3.30,
      alpha: 0.40,
    });
    const bunkAO = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 1.25),
      new THREE.MeshBasicMaterial({
        map: aoContactOvalTex(0.50),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    bunkAO.rotation.x = -Math.PI / 2;
    bunkAO.position.set(-1.12, 0.015, -1.72);
    bunkAO.layers.set(NOINK);
    bunkAO.renderOrder = 1;
    root.add(bunkAO);

    // 2. Off-camera barred window frame casting REAL PCFSoftShadowMap diagonal bar shadows onto wall & floor
    const gobo = new THREE.Group();
    const goboMat = new THREE.MeshBasicMaterial({ color: "#000000" });
    goboMat.colorWrite = false; // shadow-only caster (never visible in camera!)
    const gTop = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.55), goboMat);
    gTop.position.set(0, 0.62, 0);
    const gBot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.55), goboMat);
    gBot.position.set(0, -0.62, 0);
    const gSide1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.14), goboMat);
    gSide1.position.set(0, 0, -0.72);
    const gSide2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.14), goboMat);
    gSide2.position.set(0, 0, 0.72);
    for (const m of [gTop, gBot, gSide1, gSide2]) {
      m.castShadow = true;
      m.layers.set(NOINK);
      gobo.add(m);
    }
    for (const oz of [-0.42, -0.14, 0.14, 0.42]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.32, 8), goboMat);
      b.position.set(0, 0, oz);
      b.castShadow = true;
      b.layers.set(NOINK);
      gobo.add(b);
    }
    gobo.position.set(-1.35, 2.35, 0.65);
    gobo.rotation.y = 0.78;
    root.add(gobo);

    // 3. Cheap additive volumetric light shafts (window) + subtle lamp cone kept clear of nearby wall signs
    const shafts = createWindowShafts([-1.32, 2.38, -2.20], [0.45, 0.05, 0.15], "188, 224, 255", 0.14);
    root.add(shafts);
    const lampCone = createLampCone([0.05, 2.57, -1.05], 1.45, 0.36, "255, 214, 145", 0.05);
    lampCone.renderOrder = 0;
    root.add(lampCone);
  }

  // Angry stickman inmate (exact Frame 0 pose, boca: 0, 1% breathing)
  const inmate = new HybridActor(
    {
      piel: "#ffffff",
      tinta: "#1e1424",
      brazos: "#1e1424",
      piernas: "#1e1424",
      pies: "#1e1424",
      ancho: 1.08,
      ropa: { color: "#e86f2d", color2: "#c24f1a", patron: "franjas" },
      pelo: "pincho",
      colorPelo: "#2b2227",
      cejas: "gruesas",
    },
    1.76,
    1.5
  );
  root.add(inmate.group);

  return { root, inmate };
};

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

const Inner: React.FC<{ upgraded: boolean }> = ({ upgraded }) => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => buildCellWorld(upgraded), [upgraded]);

  const fx = useMemo(
    () => ({
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
      bloom: new BloomEffect({
        blendFunction: BlendFunction.ADD,
        intensity: upgraded ? 0.13 : 0.40,
        luminanceThreshold: upgraded ? 1.05 : 1.0,
        luminanceSmoothing: 0.2,
        mipmapBlur: true,
        levels: 6,
        radius: upgraded ? 0.45 : 0.6,
      }),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: new GradeEffect(GRADES[upgraded ? "cinematic" : "day"], GRADE_STRENGTH[upgraded ? "cinematic" : "day"]),
    }),
    [camera, scene, upgraded]
  );

  useEffect(
    () => () => {
      if (typeof fx.ink.dispose === "function") fx.ink.dispose();
      world.inmate.dispose();
    },
    [fx, world]
  );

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

  if (upgraded) {
    // 5. Cooler/deeper shadow base so warm bulb & orange jumpsuit pop vividly without glare
    TONE.uLitCol.value.set(1.48, 1.41, 1.28);
    TONE.uShadeCol.value.set(0.24, 0.29, 0.44);
    TONE.uShadeLift.value.set(0.03, 0.04, 0.09);
    TONE.uLambert.value = 0.36;
    TONE.uSideK.value = 0.84;
    TONE.uTerm.value = 0.24;
    TONE.uBounce.value.set(0.05, 0.04, 0.06);
    TONE.uSat.value = 1.04;
    CHAR.uCharTint.value.set(1.0, 0.96, 0.94);
    CHAR.uCharShade.value = 0.90;
    CHAR.uGrad.value = 0.07;
    CHAR.uBodyGrad.value = 0.16;
    CHAR.uSideTint.value.set(0.84, 0.87, 0.98);
    scene.fog = new THREE.Fog(untone("#7d8ea8"), 10, 36);
  } else {
    TONE.uLitCol.value.set(1.44, 1.46, 1.48);
    TONE.uShadeCol.value.set(0.36, 0.38, 0.50);
    TONE.uShadeLift.value.set(0.07, 0.08, 0.14);
    TONE.uLambert.value = 0.34;
    TONE.uSideK.value = 0.86;
    TONE.uTerm.value = 0.22;
    TONE.uBounce.value.set(0.04, 0.04, 0.06);
    TONE.uSat.value = 0.98;
    CHAR.uCharTint.value.set(0.98, 0.98, 1.0);
    CHAR.uCharShade.value = 0.92;
    CHAR.uGrad.value = 0.06;
    CHAR.uBodyGrad.value = 0.14;
    CHAR.uSideTint.value.set(0.90, 0.91, 0.98);
    scene.fog = new THREE.Fog(untone("#c5cedb"), 12, 42);
  }

  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(0.24, 1.42, 3.45);
  cam.fov = 42;
  cam.updateProjectionMatrix();
  cam.up.set(Math.sin(-0.022), Math.cos(-0.022), 0);
  cam.lookAt(0.05, 1.40, -0.45);

  world.inmate.update(
    {
      pos: [-0.35, 0, -0.25],
      expresion: "grito",
      boca: 0,
      parpadeo: 0,
      mira: [0.25, -0.05],
      pose: "holding_high",
      objeto: "taza",
      mano: "der",
      colorObjeto: "#aeb7c4",
      inclinacion: 8,
      t: (f % 10) / 30,
    },
    cam
  );

  cam.getWorldDirection(fwd);
  fpt.set(-0.35, 1.46, -0.25);
  fx.lens.focus = Math.max(0.4, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = 11;
  gradeFor(fx.grade, upgraded ? "cinematic" : "day");

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const BgUpgradeAB: React.FC = () => {
  const f = useCurrentFrame();
  const upgraded = f >= 10;

  return (
    <AbsoluteFill style={{ background: upgraded ? "#7d8ea8" : "#c5cedb" }}>
      <ThreeCanvas
        key={upgraded ? "after" : "before"}
        width={1080}
        height={1920}
        shadows={upgraded ? "soft" : true}
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 42, near: 0.2, far: 120 }}
      >
        <Inner upgraded={upgraded} />
      </ThreeCanvas>
      <Subtitles text="Before you" yFraction={0.72} />
    </AbsoluteFill>
  );
};
