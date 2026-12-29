// Paso 1 Hybrid Style Test: closed 3D study room (claude-animated-shorts world, ink, lighting, DOF, grade)
// + expressive stickman (anim-cartoon.zip personaje.js via HybridActor) + clean Nunito Black subtitles.
// 3 QA frames (9:16, 1080x1920):
//   f0: Suspicion ('sospecha') + magnifying glass ('lupa') — bright daylight ('day')
//   f1: Shock ('sorpresa') + coffee mug ('taza') + bounce/squash + dutch tilt — warm afternoon ('golden')
//   f2: Eureka ('risa') + golden key ('llave') + cap + 3D chalkboard ('CASE #01') — vibrant daylight ('day')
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
import { HybridActor, ActorPose } from "../../hybrid/HybridActor";
import { Subtitles } from "../../hybrid/Subtitles";
import { woodFloorTex, studyWallTex, rugTex, chalkboardTex, warmWoodTex } from "./roomTextures";

export const HYBRID_TEST_FRAMES = 3;

type RoomMood = "day" | "golden";
type FrameDef = {
  mood: RoomMood;
  camPos: [number, number, number];
  camLook: [number, number, number];
  fov: number;
  roll: number;
  cInf: number;
  actor: ActorPose;
  subtitle: string;
};

type C3 = [number, number, number];
const MOODS: Record<RoomMood, {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3;
  lambert: number; sideK: number; term: number; bounce: C3; sat: number;
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;
  winSkyTop: string; winSkyBot: string;
  fog: string; fogNear: number; fogFar: number;
  lampGlow: THREE.Color;
}> = {
  day: {
    az: 132, el: 38,
    lit: [1.52, 1.46, 1.32], shade: [0.36, 0.35, 0.45], lift: [0.06, 0.07, 0.13],
    lambert: 0.34, sideK: 0.86, term: 0.20, bounce: [0.04, 0.04, 0.03], sat: 1.08,
    charTint: [1.0, 0.98, 0.96], charShade: 0.92, charGrad: 0.06, bodyGrad: 0.14, sideTint: [0.92, 0.91, 0.97],
    sunCol: "#fff4df", sunI: 2.8, sky: "#e2efff", ground: "#b89974", hemiI: 0.62,
    winSkyTop: "#3d82dc", winSkyBot: "#c4defa",
    fog: "#cedee6", fogNear: 12, fogFar: 42,
    lampGlow: new THREE.Color(1.4, 1.05, 0.52),
  },
  golden: {
    az: 112, el: 20,
    lit: [1.58, 1.02, 0.62], shade: [0.28, 0.26, 0.48], lift: [0.07, 0.07, 0.19],
    lambert: 0.34, sideK: 0.84, term: 0.16, bounce: [0.12, 0.06, 0.04], sat: 1.12,
    charTint: [1.0, 0.91, 0.80], charShade: 0.91, charGrad: 0.08, bodyGrad: 0.18, sideTint: [0.86, 0.82, 0.97],
    sunCol: "#ffbd78", sunI: 3.4, sky: "#f2c8b8", ground: "#8a6864", hemiI: 0.58,
    winSkyTop: "#7f5ca0", winSkyBot: "#ffd18a",
    fog: "#dfbeab", fogNear: 12, fogFar: 42,
    lampGlow: new THREE.Color(2.4, 1.35, 0.55),
  },
};

const FRAMES: FrameDef[] = [
  // Frame 0: Suspicious detective squinting sideways with magnifying glass ('lupa'), bright daylight
  {
    mood: "day",
    camPos: [0.55, 1.48, 3.85],
    camLook: [-0.08, 1.24, -0.45],
    fov: 41,
    roll: -0.018,
    cInf: 11,
    actor: {
      pos: [-0.22, 0, -0.15],
      expresion: "sospecha",
      boca: 0,
      mira: [0.75, -0.05],
      pose: "sostener",
      objeto: "lupa",
      mano: "der",
      inclinacion: 8,
      estiraX: 1.0,
      estiraY: 1.0,
      salto: 0,
      t: 0.2,
    },
    subtitle: "",
  },
  // Frame 1: Shocked recoil holding coffee mug ('taza'), golden afternoon light + clean Nunito Black subtitle
  {
    mood: "golden",
    camPos: [-0.35, 1.44, 3.45],
    camLook: [-0.02, 1.32, -0.35],
    fov: 42,
    roll: 0.055,
    cInf: 12,
    actor: {
      pos: [-0.10, 0, -0.10],
      expresion: "sorpresa",
      boca: 0.72,
      mira: [0.15, -0.1],
      pose: "sostener",
      objeto: "taza",
      mano: "der",
      colorObjeto: "#f4efe2",
      inclinacion: -11,
      salto: 0.14,
      estiraX: 0.92,
      estiraY: 1.09,
      rotZ: 0.04,
      t: 1.0,
    },
    subtitle: "WAIT A SECOND...",
  },
  // Frame 2: Energetic Eureka ('risa') holding up golden key ('llave') in front of 3D chalkboard ('CASE #01')
  {
    mood: "day",
    camPos: [0.22, 1.50, 4.10],
    camLook: [0.18, 1.32, -0.65],
    fov: 42,
    roll: 0.02,
    cInf: 9,
    actor: {
      pos: [-0.28, 0, -0.05],
      expresion: "risa",
      boca: 0.85,
      mira: [0.2, -0.08],
      pose: "saludar",
      objeto: "llave",
      mano: "der",
      colorObjeto: "#f5c518",
      inclinacion: 6,
      salto: 0.05,
      estiraX: 1.05,
      estiraY: 0.96,
      t: 0.0,
    },
    subtitle: "FOUND IT!",
  },
];

function mkTwoTone(color: string, map?: THREE.Texture, shiny = false) {
  const mat = shiny
    ? new THREE.MeshPhongMaterial({ color, map: map ?? null, specular: "#ffe8c2", shininess: 32 })
    : new THREE.MeshLambertMaterial({ color, map: map ?? null });
  return twoTone(mat);
}

class StudyRoomWorld {
  readonly root = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly actor: HybridActor;
  readonly winSkyMat: THREE.ShaderMaterial;
  readonly bulbMat: THREE.MeshBasicMaterial;

  constructor() {
    this.sun = new THREE.DirectionalLight("#fff4df", 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 22;
    this.sun.shadow.camera.left = -6;
    this.sun.shadow.camera.right = 6;
    this.sun.shadow.camera.top = 6;
    this.sun.shadow.camera.bottom = -6;
    this.root.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight("#e2efff", "#b89974", 0.62);
    this.root.add(this.hemi);

    // ---- Room shell (6.8m wide x 5.6m deep x 3.2m tall) ----
    const floorMat = mkTwoTone("#ffffff", woodFloorTex());
    const floor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 6.2), floorMat);
    floor.position.set(0, -0.1, 0.3);
    floor.receiveShadow = true;
    this.root.add(floor);

    const wallMat = mkTwoTone("#ffffff", studyWallTex());
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.3, 0.25), wallMat);
    backWall.position.set(0, 1.65, -2.55);
    backWall.receiveShadow = true;
    this.root.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.3, 6.2), wallMat);
    leftWall.position.set(-3.45, 1.65, 0.3);
    leftWall.receiveShadow = true;
    this.root.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.3, 6.2), wallMat);
    rightWall.position.set(3.45, 1.65, 0.3);
    this.root.add(rightWall);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 6.2), mkTwoTone("#ebe5d8"));
    ceiling.position.set(0, 3.3, 0.3);
    this.root.add(ceiling);

    // White baseboard (zocalo)
    const trimMat = mkTwoTone("#f4efe4");
    const zBack = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.16, 0.08), trimMat);
    zBack.position.set(0, 0.08, -2.39);
    this.root.add(zBack);

    // Cozy patterned rug
    const rug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 2.2), mkTwoTone("#ffffff", rugTex()));
    rug.position.set(-0.2, 0.015, -0.35);
    rug.receiveShadow = true;
    this.root.add(rug);

    // ---- Sunlit window on back-left wall with sky gradient + curtains ----
    this.winSkyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTop: { value: new THREE.Color("#3d82dc") },
        uBot: { value: new THREE.Color("#c4defa") },
      },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 uTop; uniform vec3 uBot; varying vec2 vUv; void main(){ gl_FragColor = vec4(mix(uBot, uTop, smoothstep(0.1, 0.9, vUv.y)), 1.0); }",
    });
    const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), this.winSkyMat);
    winGlass.position.set(-1.62, 1.85, -2.40);
    winGlass.layers.set(NOINK);
    this.root.add(winGlass);
    // Window frame & mullions
    const wfTop = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 0.12), trimMat);
    wfTop.position.set(-1.62, 2.6, -2.37);
    const wfBot = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.12, 0.18), trimMat);
    wfBot.position.set(-1.62, 1.1, -2.35);
    const wfL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.56, 0.12), trimMat);
    wfL.position.set(-2.38, 1.85, -2.37);
    const wfR = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.56, 0.12), trimMat);
    wfR.position.set(-0.86, 1.85, -2.37);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.45, 0.08), trimMat);
    mullV.position.set(-1.62, 1.85, -2.37);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.08), trimMat);
    mullH.position.set(-1.62, 1.85, -2.37);
    this.root.add(wfTop, wfBot, wfL, wfR, mullV, mullH);
    // Mustard curtains framing window
    const curtMat = mkTwoTone("#d99c38");
    const cL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.95, 0.14), curtMat);
    cL.position.set(-2.46, 1.72, -2.28);
    const cR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.95, 0.14), curtMat);
    cR.position.set(-0.78, 1.72, -2.28);
    this.root.add(cL, cR);

    // ---- Diegetic 3D Wall Chalkboard ("CASE #01") on back-right wall ----
    const woodMat = mkTwoTone("#a86c3e", warmWoodTex());
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.58, 0.08), woodMat);
    boardFrame.position.set(0.85, 1.92, -2.39);
    this.root.add(boardFrame);
    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.16, 1.38),
      new THREE.MeshBasicMaterial({ map: chalkboardTex() })
    );
    boardFace.position.set(0.85, 1.92, -2.34);
    boardFace.layers.set(NOINK);
    this.root.add(boardFace);

    // ---- Volumetric Wooden Desk (right side) + Desk Lamp (warm HDR bloom) + Books ----
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.09, 0.85), woodMat);
    deskTop.position.set(1.12, 0.78, -0.95);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    this.root.add(deskTop);
    const legMat = mkTwoTone("#734828");
    for (const [lx, lz] of [[0.42, -1.28], [1.82, -1.28], [0.42, -0.62], [1.82, -0.62]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.76, 0.08), legMat);
      leg.position.set(lx, 0.38, lz);
      leg.castShadow = true;
      this.root.add(leg);
    }
    const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.72), woodMat);
    drawer.position.set(1.56, 0.54, -0.95);
    this.root.add(drawer);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), mkTwoTone("#e6be4c", undefined, true));
    knob.position.set(1.56, 0.56, -0.58);
    this.root.add(knob);

    // Desk lamp with subtle HDR emissive glow (bloom threshold 1.0)
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 14), mkTwoTone("#3b4452", undefined, true));
    lampBase.position.set(1.48, 0.85, -1.08);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.52, 8), mkTwoTone("#3b4452", undefined, true));
    lampStem.position.set(1.48, 1.12, -1.08);
    const lampShade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 16, 1, true), mkTwoTone("#2f8b7c"));
    lampShade.position.set(1.36, 1.38, -1.00);
    lampShade.rotation.z = 0.45;
    this.bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.05, 0.52) });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), this.bulbMat);
    bulb.position.set(1.32, 1.30, -1.00);
    bulb.layers.set(NOINK);
    this.root.add(lampBase, lampStem, lampShade, bulb);

    // Stack of bright books on desk
    const bookColors = ["#c9493f", "#3a6fa8", "#e6b441"];
    bookColors.forEach((col, i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.32 - i * 0.02, 0.07, 0.24), mkTwoTone(col));
      b.position.set(0.68, 0.86 + i * 0.072, -1.02);
      b.rotation.y = (i - 1) * 0.18;
      this.root.add(b);
    });

    // ---- Bookshelf (left side) with colorful books ----
    const shelfUnit = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.05, 0.42), woodMat);
    shelfUnit.position.set(-2.35, 1.025, -1.95);
    shelfUnit.castShadow = true;
    this.root.add(shelfUnit);
    const spineCols = ["#d14d41", "#3e7ab8", "#e6b842", "#479c6e", "#8e5ea2", "#e87e42"];
    for (let row = 0; row < 3; row++) {
      const sy = 0.52 + row * 0.52;
      for (let i = 0; i < 6; i++) {
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28 + (i % 2) * 0.06, 0.26), mkTwoTone(spineCols[(i + row * 2) % spineCols.length]));
        bk.position.set(-2.65 + i * 0.125, sy, -1.80);
        this.root.add(bk);
      }
    }

    // ---- Cozy potted plant (back-left near window) ----
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.14, 0.34, 14), mkTwoTone("#c96b47"));
    pot.position.set(-1.35, 0.17, -1.85);
    pot.castShadow = true;
    const leafMat = mkTwoTone("#54a351");
    const leaf1 = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), leafMat);
    leaf1.position.set(-1.35, 0.50, -1.85);
    const leaf2 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), leafMat);
    leaf2.position.set(-1.18, 0.62, -1.78);
    const leaf3 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), leafMat);
    leaf3.position.set(-1.50, 0.58, -1.90);
    this.root.add(pot, leaf1, leaf2, leaf3);

    // ---- Hybrid expressive stickman actor (anim-cartoon personaje.js on NOINK cardShade billboard) ----
    this.actor = new HybridActor(
      {
        piel: "#ffffff",
        tinta: "#1d1424",
        brazos: "#1d1424",
        piernas: "#1d1424",
        pies: "#1d1424",
        ancho: 1.02,
        talla: 1.0,
        ropa: {
          color: "#2f6fb5",
          color2: "#f5f1e6",
          patron: "chaleco",
          cuello: "#ffffff",
          corbata: "#d94a3f",
          cinturon: "#3d2d24",
        },
        sombrero: "gorra",
        colorSombrero: "#2b4d78",
        colorSombrero2: "#1d3352",
        gafas: "redondas",
        cejas: "gruesas",
      },
      1.78,
      1.5
    );
    this.root.add(this.actor.group);
  }

  applyFrame(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const def = FRAMES[Math.min(f, FRAMES.length - 1)];
    const m = MOODS[def.mood];

    // Update twoTone + cardShade uniforms from mood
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
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.hemi.color.set(m.sky);
    this.hemi.groundColor.set(m.ground);
    this.hemi.intensity = m.hemiI;

    this.winSkyMat.uniforms.uTop.value.copy(untone(m.winSkyTop));
    this.winSkyMat.uniforms.uBot.value.copy(untone(m.winSkyBot));
    this.bulbMat.color.copy(m.lampGlow);
    scene.fog = new THREE.Fog(untone(m.fog), m.fogNear, m.fogFar);

    cam.position.set(...def.camPos);
    cam.fov = def.fov;
    cam.updateProjectionMatrix();
    cam.up.set(Math.sin(def.roll), Math.cos(def.roll), 0);
    cam.lookAt(...def.camLook);

    this.actor.update(def.actor, cam);
    return def;
  }

  dispose() {
    this.actor.dispose();
  }
}

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new StudyRoomWorld(), []);

  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.42, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 }),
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
  const def = world.applyFrame(f, cam, scene);

  // Focus thin-lens DOF squarely on the stickman's eyes (~1.42m height)
  cam.getWorldDirection(fwd);
  fpt.set(def.actor.pos[0], 1.42 + (def.actor.salto ?? 0), def.actor.pos[2]);
  fx.lens.focus = Math.max(0.4, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = def.cInf;
  gradeFor(fx.grade, def.mood);

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const HybridRoomTest: React.FC = () => {
  const f = useCurrentFrame();
  const def = FRAMES[Math.min(f, FRAMES.length - 1)];
  return (
    <AbsoluteFill style={{ background: "#d9e4d8" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        shadows
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 41, near: 0.2, far: 120 }}
      >
        <Inner />
      </ThreeCanvas>
      <Subtitles text={def.subtitle} />
    </AbsoluteFill>
  );
};
