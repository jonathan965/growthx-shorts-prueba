// 3.5-second Throw/Impact physics verification clip (1080x1920 @ 30fps, 105 frames)
// Demonstrates:
//  - 0.0-0.2s (f 0..5):   Frame 0 windup (inmate holding 2D metal mug back)
//  - 0.2-1.8s (f 6..53):  3D mug hurled in ballistic arc -> slams into iron prison bars at f14 (0.47s)
//                         with 3-frame hit-stop micro-freeze, 5-frame camera shake, starburst flash,
//                         14 radial sparks/droplets, and damped multi-bounce ricochet!
//  - 1.8-3.5s (f 54..104): Cut before 2.0s to low-angle 3/4 dutch-tilt reaction through blurred bars.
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
import { ThrowImpactProp, createMetalMug3D, impactShakeAt, ThrowConfig } from "../../hybrid/ThrowImpact";
import { cellWallTex, cellFloorTex } from "../pink_cell/cellTextures";

export const THROW_TEST_FRAMES = 105; // 3.5s @ 30fps
const FPS = 30;
const RELEASE_FRAME = 6;   // 0.20s throw release
const IMPACT_FRAME = 14;   // 0.47s iron bar impact
const CUT_FRAME = 54;      // 1.80s first angle cut (< 2.0s!)

const THROW_CFG: ThrowConfig = {
  startTime: RELEASE_FRAME / FPS,
  impactTime: IMPACT_FRAME / FPS,
  startPos: [0.02, 1.40, -0.35],
  impactPos: [0.68, 1.56, -0.96],
  arcHeight: 0.34,
  bounceVel: [-0.78, 2.25, 1.05],
  gravity: 13.5,
  floorY: 0.095,
  floorRestitution: 0.48,
  spin: [5.5, 2.5, -18.0],
  freezeFrames: 3,
};

const mkMat = (color: string, map?: THREE.Texture, shiny = false) =>
  twoTone(
    shiny
      ? new THREE.MeshPhongMaterial({ color, map: map ?? null, specular: "#ffe8c2", shininess: 28 })
      : new THREE.MeshLambertMaterial({ color, map: map ?? null })
  );

class ThrowTestWorld {
  readonly root = new THREE.Group();
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  readonly inmate: HybridActor;
  readonly thrownMug: ThrowImpactProp;
  readonly fgBars = new THREE.Group();
  readonly targetBars: THREE.Mesh[] = [];

  constructor() {
    this.sun = new THREE.DirectionalLight("#f2f6ff", 2.75);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 22;
    this.sun.shadow.camera.left = -6;
    this.sun.shadow.camera.right = 6;
    this.sun.shadow.camera.top = 6;
    this.sun.shadow.camera.bottom = -6;
    this.sun.position.set(5.5, 6.2, 4.5);
    this.root.add(this.sun, this.sun.target);

    this.hemi = new THREE.HemisphereLight("#dae6f5", "#8b92a0", 0.64);
    this.root.add(this.hemi);

    // Closed 3D grey prison cell
    const wallMat = mkMat("#ffffff", cellWallTex("#c7ced9", "#788191"));
    const floorMat = mkMat("#ffffff", cellFloorTex("#b0b7c4", "#6b7385"));
    const cFloor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), floorMat);
    cFloor.position.set(0, -0.1, 0.2);
    cFloor.receiveShadow = true;
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 0.24), wallMat);
    cBack.position.set(0, 1.7, -2.45);
    cBack.receiveShadow = true;
    const cLeft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), wallMat);
    cLeft.position.set(-3.25, 1.7, 0.2);
    const cRight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 5.8), wallMat);
    cRight.position.set(3.25, 1.7, 0.2);
    const cCeil = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.2, 5.8), mkMat("#dde2ea"));
    cCeil.position.set(0, 3.4, 0.2);
    this.root.add(cFloor, cBack, cLeft, cRight, cCeil);

    // Bunk + mattress + blanket back-left
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.56, 0.85), mkMat("#969eab"));
    bench.position.set(-1.35, 0.28, -1.78);
    bench.receiveShadow = true;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.80), mkMat("#d6dbe3"));
    mattress.position.set(-1.35, 0.63, -1.78);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.82), mkMat("#526885"));
    blanket.position.set(-0.76, 0.74, -1.78);
    this.root.add(bench, mattress, blanket);

    // Hanging industrial ceiling lamp
    const barMat = mkMat("#2e3440", undefined, true);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.78, 8), barMat);
    cord.position.set(0.05, 3.04, -0.85);
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.18, 16, 1, true),
      twoTone(new THREE.MeshLambertMaterial({ color: "#343b48", side: THREE.DoubleSide }))
    );
    shade.position.set(0.05, 2.66, -0.85);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 12, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.45, 1.32, 0.98) })
    );
    bulb.position.set(0.05, 2.57, -0.85);
    bulb.layers.set(NOINK);
    this.root.add(cord, shade, bulb);

    // Target iron cell bars on the right side (the mug slams straight into x=0.68!)
    for (const bx of [0.68, 1.05, 1.42]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 3.4, 12), barMat);
      pole.position.set(bx, 1.7, -1.05);
      pole.castShadow = true;
      this.targetBars.push(pole);
      this.root.add(pole);
    }

    // Blurred foreground iron bars for Shot 2
    const fgMat = twoTone(new THREE.MeshLambertMaterial({ color: "#1c2029" }));
    const fgL = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 3.8, 10), fgMat);
    fgL.position.set(-0.92, 1.65, 1.55);
    const fgR = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 3.8, 10), fgMat);
    fgR.position.set(0.28, 1.65, 1.55);
    this.fgBars.add(fgL, fgR);
    this.fgBars.visible = false;
    this.root.add(this.fgBars);

    // Angry stickman inmate (NOINK billboard)
    this.inmate = new HybridActor({
      piel: "#ffffff", tinta: "#1e1424", brazos: "#1e1424", piernas: "#1e1424", pies: "#1e1424",
      ancho: 1.08, ropa: { color: "#e86f2d", color2: "#c24f1a", patron: "franjas" },
      pelo: "pincho", colorPelo: "#2b2227", cejas: "gruesas",
    }, 1.76, 1.5);
    this.root.add(this.inmate.group);

    // Detached 3D metal mug projectile with sparks + coffee droplets + starburst flash
    this.thrownMug = new ThrowImpactProp(createMetalMug3D("#b8c1cf"), {
      particleCount: 14,
      sparkColor: "#ffd966",
      particleColor: "#6e4223",
    });
    this.root.add(this.thrownMug.group);
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS;

    // Crisp cool cell lighting (matches PinkCellShort cool palette)
    TONE.uLitCol.value.set(1.44, 1.46, 1.48);
    TONE.uShadeCol.value.set(0.36, 0.38, 0.50);
    TONE.uShadeLift.value.set(0.07, 0.08, 0.14);
    TONE.uLambert.value = 0.34;
    TONE.uSideK.value = 0.86;
    TONE.uTerm.value = 0.22;
    TONE.uBounce.value.set(0.04, 0.04, 0.06);
    TONE.uSat.value = 1.02;
    CHAR.uCharTint.value.set(0.98, 0.98, 1.0);
    CHAR.uCharShade.value = 0.92;
    CHAR.uGrad.value = 0.06;
    CHAR.uBodyGrad.value = 0.14;
    CHAR.uSideTint.value.set(0.90, 0.91, 0.98);
    scene.fog = new THREE.Fog(untone("#c5cedb"), 12, 42);

    // Subtle vibration on target iron bar right after impact
    const barHitN = f - IMPACT_FRAME;
    const barVib = barHitN >= 0 && barHitN < 10 ? Math.sin(barHitN * 2.4) * 0.032 * (1 - barHitN / 10) : 0;
    this.targetBars[0].position.x = 0.68 + barVib;

    // Update 3D thrown mug + particles + flash
    const { inFreeze } = this.thrownMug.update(f, FPS, THROW_CFG);

    // Camera choreography: Shot 1 (0..1.8s MCU) -> Shot 2 (1.8..3.5s low dutch-tilt reaction!)
    const shake = impactShakeAt(f, IMPACT_FRAME, 5, 1.25);
    let pos: [number, number, number];
    let look: [number, number, number];
    let fov: number;
    let roll: number;
    let focus: [number, number, number];

    if (f < CUT_FRAME) {
      const u = f / CUT_FRAME;
      pos = [-0.14 + 0.05 * u + shake.dx, 1.40 + shake.dy, 4.18 - 0.24 * u];
      look = [0.02, 1.36, -0.55];
      fov = 44;
      roll = -0.018 + shake.roll;
      this.fgBars.visible = false;
      focus = [0.0, 1.44, -0.55];
    } else {
      const u = (f - CUT_FRAME) / (THROW_TEST_FRAMES - CUT_FRAME);
      pos = [-0.85 + 0.14 * u, 0.92, 3.55 - 0.25 * u];
      look = [0.04, 1.05, -0.55];
      fov = 44;
      roll = 0.068;
      this.fgBars.visible = true;
      focus = [-0.38, 1.36, -0.35];
    }

    cam.position.set(...pos);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(...look);

    // Actor acting: ZERO knee-bounce, ZERO narrator lip-sync (`boca: 0`), 1% breathing via HybridActor!
    if (f < RELEASE_FRAME) {
      // Frame 0 windup: holding mug back ready to hurl
      this.inmate.update({
        pos: [-0.42, 0, -0.35],
        expresion: "enfado",
        boca: 0,
        parpadeo: 0,
        mira: [0.65, -0.05],
        pose: "holding_high",
        objeto: "taza",
        mano: "der",
        colorObjeto: "#aeb7c4",
        inclinacion: -9,
        t,
      }, cam);
    } else if (f < CUT_FRAME) {
      // Follow-through right as 3D mug flies and slams into the bars
      this.inmate.update({
        pos: [-0.42, 0, -0.35],
        expresion: "grito",
        boca: 0,
        parpadeo: 0,
        mira: [0.85, -0.08],
        pose: "pointing",
        inclinacion: inFreeze ? 20 : 16,
        t: inFreeze ? IMPACT_FRAME / FPS : t,
      }, cam);
    } else {
      // Shot 2 reaction: arms_up -> hands_on_hips glaring at mug on the floor
      const p = poseCycle((f - CUT_FRAME) / FPS, ["arms_up", "hands_on_hips"], 0.85, 0.2);
      this.inmate.update({
        pos: [-0.42, 0, -0.35],
        expresion: "enfado",
        boca: 0,
        parpadeo: 0,
        mira: [0.65, 0.25],
        ...p,
        inclinacion: 6,
        t,
      }, cam);
    }

    return focus;
  }

  dispose() {
    this.inmate.dispose();
    this.thrownMug.dispose();
  }
}

const fwd = new THREE.Vector3();
const fpt = new THREE.Vector3();

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new ThrowTestWorld(), []);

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
  const focus = world.update(f, cam, scene);

  cam.getWorldDirection(fwd);
  fpt.set(...focus);
  fx.lens.focus = Math.max(0.4, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = f < CUT_FRAME ? 9 : 11;
  gradeFor(fx.grade, "day");

  return (
    <>
      <primitive object={world.root} dispose={null} />
      {post}
    </>
  );
};

export const ThrowImpactTest: React.FC = () => (
  <AbsoluteFill style={{ background: "#c5cedb" }}>
    <ThreeCanvas
      width={1080}
      height={1920}
      shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 43, near: 0.2, far: 120 }}
    >
      <Inner />
    </ThreeCanvas>
  </AbsoluteFill>
);
