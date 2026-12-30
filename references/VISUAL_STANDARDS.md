# GROWTHx Universal Visual Standards (`AFTER` Look)

Approved production standard measured at **`+6.1%` CPU overhead** (`1.943 → 2.062 s/frame` in `renderStill`, `~1.00–1.06 s/frame` continuous `--concurrency=4` at `1080x1920`). Apply to every new Short without regressing to flat unshaded rooms.

---

## 1. The 5 Lightweight 3D Background Upgrades (`src/hybrid/bgAtmosphere.ts`)

1. **Ambient Occlusion (procedural, zero extra passes):**
   - Call `addRoomAO(root, bounds)` on every closed room to add soft `NOINK` AO gradient strips along wall-floor seams, wall-ceiling seams, floor edges, and vertical room corners (`alpha: 0.36–0.44`).
   - Place `aoContactOvalTex()` decals beneath large furniture (bunks, desks, tables, crates) at `y = floorY + 0.015`.
2. **Subtle Procedural Bump Maps (stylized cartoon-safe, NO heavy PBR):**
   - Pair `twoTone(new THREE.MeshPhongMaterial({ color, map, bumpMap, bumpScale, specular: "#202736", shininess: 8 }))` with Canvas2D height maps:
     - `cinderblockBumpTex` / masonry: `bumpScale: 0.022–0.028`
     - `concreteBumpTex` / floor slabs: `bumpScale: 0.014–0.018`
     - `woodBumpTex` / desks & planks: `bumpScale: 0.014–0.020`
3. **Cheap Additive Volumetric Light:**
   - Window light shafts: `createWindowShafts(origin, target, rgb, peakAlpha = 0.12–0.16)` (`AdditiveBlending`, `depthWrite: false`, `NOINK`).
   - Hanging lamp cone: `createLampCone(bulbPos, height, bottomRadius, rgb, peakAlpha)` — keep **`peakAlpha <= 0.055`** (or `<= 0.05` and slightly back in Z / narrower `bottomRadius <= 0.40`) whenever a wall sign or timer sits nearby so additive glow **never washes out readable text**.
4. **Soft Shadows (`PCFSoftShadowMap`):**
   - Mount `<ThreeCanvas shadows="soft" ... />`.
   - On the single shadow-casting directional light (`sun`): `shadow.mapSize.set(1024, 1024)`, `shadow.radius = 4`, `shadow.bias = -0.0006`, `shadow.normalBias = 0.02`.
   - For interior scenes, use an off-camera shadow-only window-bar gobo (`material.colorWrite = false`, `castShadow = true`) so silky diagonal frame/bar shadows slash across walls and floors without dimming key illumination.
5. **Color Grading + Subtle Bloom (`<= 0.15`):**
   - Exact post-processing order (`multisampling={4}`):
     `InkPass` → `LensBlur.pre` → `LensBlur.main` → `BloomEffect` → `ToneMappingEffect (NEUTRAL)` → `GradeEffect`.
   - **`BloomEffect`:** strictly **`intensity <= 0.15`** (`0.13` recommended), `luminanceThreshold: 1.05`, `radius: 0.45`. Never use `0.40` (blows out white highlights).
   - **Default grade:** `GRADE_CINEMATIC` (`src/hybrid/grade.ts`) — deeper cool shadow base so warm practical lights, white stickman heads, and vivid protagonist outfits pop naturally without glare.

---

## 2. Acting, Physics & Timing Standards

- **First 3 seconds (`0.0–3.0 s`):** open on a real abrupt physical action (`throw`, `slam`, `break`, `push`, `fall`) using `src/hybrid/ThrowImpact.ts` for detached 3D projectiles:
  - Ballistic arc + 3D spin (`ThrowImpactProp`)
  - **3–5 f micro-freeze hit-stop** (`impactFreezeTime`) + brief squash/stretch
  - **3–5 f sign-flipping camera shake** (`impactShakeAt`) + HDR starburst flash + radial gravity particles
  - Dry SFX hit in `0.0–0.3 s` + **first cut/angle change before `2.0–2.5 s`**
- **Strict pacing cap:** **`<= 3.0 s` max per shot** everywhere in the video.
- **No looping knee-bounce:** never animate continuous vertical `salto` bounces. Grounded characters use **1% breathing** (`HybridActor.ts` automatic) + torso lean (`inclinacion`). Reserve `salto` for 1 single dramatic jump parabola.
- **No narrator lip-sync:** the voiceover (Dan) is an external narrator. Keep `boca: 0` on all actors so mouths stay locked to the current emotion and only change when the emotion changes.
- **Pose variety:** call `poseCycle(tShot, [...], 0.85–1.25)` through `idle`, `pointing`, `hands_on_hips`, `arms_up`, `holding_high`, `holding_low` (plus `pensar`, `rascar`, `encoger`, `taparse`).
- **Reusable `action` modes (`HybridActor.ts`):** `walk` (low `4.5` stride bob), `paint` (`rodillo` + dynamic bucket liquid color), `shake`, `push`.
- **Prop canvas margins (`personaje.js`):** every `largo` / rotating prop must declare wide `m: [left, right, top, bottom]` bounds and be verified in 2 stills (start + mid extreme angle) so it never clips at the `900x1100` card edge.
- **Live surface transformations:** use a dedicated `CanvasTexture` with scaled `repeat` (prevents brick/seam stretching) and linear `clamp01` progress ray-projected directly from the tool tip from Frame 1 (avoid `smooth()` ease-in lag).

---

## 3. Composition, Subtitles & Audio Standards

- **Subtitles (`src/hybrid/Subtitles.tsx`):** `Nunito Black`, `#ffffff` fill, `#0b0b0d` outline, subtle drop shadow — **ZERO gray translucent boxes or pills**.
- **Exact subtitle height:** locked at **`yFraction: 0.72`** (mid-low third). **Do NOT lower it.**
- **Diegetic text only:** dates, timers, diagrams, and labels must live as 3D world props (plaques, chalkboards, digital wall clocks) — never floating UI rectangles.
- **Head-clearance rule:** position every key wall sign/clock clearly **above or beside** character head silhouettes, never behind them.
- **DOF focus:** focus `LensBlur` squarely on the active character's eyes or hero insert prop (`cInf: 9–13` CU/MS, `5–8` inserts/wides).
- **Audio tail padding:** always append **`+100–150 ms` of silent tail padding** at the end of `mix.wav` *after* `loudnorm` (`apad=pad_dur=0.15` or stdlib zero-samples) so audio never cuts short of the video duration.
- **Fixed voice:** ElevenLabs **Dan** (`XA3P1cj7XJexe6Zq0ATX`, `eleven_multilingual_v2`, `stability: 0.34`, `similarity_boost: 0.78`, `style: 0.42`, `use_speaker_boost: true`).
