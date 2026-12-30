---
name: growthx-hybrid-shorts
description: Produce vertical 9:16 (1080x1920, 30 fps, ~40-46 s) English YouTube Shorts for GROWTHx (@GROWTH-y4s) using the unified Remotion + @remotion/three hybrid engine: claude-animated-shorts 3D world/lighting/ink/DOF/grade + anim-cartoon expressive stickman (`personaje.js`) + 3D ThrowImpact physics + clean Nunito Black subtitles + ElevenLabs Dan voice.
---

# GROWTHx Hybrid Shorts — Reusable Production Skill

Unified visual + editorial standard for **GROWTHx (@GROWTH-y4s)** vertical `9:16` Shorts (`1080x1920`, `30 fps`, ~`40–46 s`).

---

## 0. The 9 Frozen Rules (MANDATORY — Check Before Every Short)

1. **First 3 Seconds (`0.0–3.0 s`) = Maximum Impact (MANDATORY):**
   - Never open calm, slow, or static. Invest maximum visual energy in `0.0–3.0 s`.
   - Start with a **real abrupt physical action** (throw, slam, break, push, fall — using `src/hybrid/ThrowImpact.ts` when detaching a 3D prop) + **3–5 frame camera shake / micro-freeze** + **dry SFX in `0.0–0.3 s`** + **first camera/angle cut before `2.0–2.5 s`**.
   - **Frame 0 (`0.0–0.2 s`)** remains the thumbnail with immediate continuity (character + action readable muted in `< 1 s`).
2. **Strict `<= 3.0 s` Pacing Cap (MANDATORY):**
   - **No shot longer than `3.0 s` anywhere in the Short.**
   - Every `<= 3.0 s`, something visually new must happen: scene cut, character entry, object/sign close-up insert, physical action (`walk`, `paint`, `throw`, `push`), or angle/lighting change.
3. **Clean Acting (No Bounce, No Fake Lip-Sync):**
   - **ZERO looping knee-bounce** (`salto` reserved strictly for 1 dramatic jump parabola). Grounded breathing fixed at **1%** (`breathY = 1 + 0.01 * sin(t * 2.2)`).
   - **ZERO narrator lip-sync:** Dan is an external narrator. Keep `boca: 0` so each character shows a fixed mouth matching its current emotion, changing mouth only when the emotion changes.
   - Use `poseCycle()` every **`0.8–1.5 s`** through `idle`, `pointing`, `hands_on_hips`, `arms_up`, `holding_high`, `holding_low` (plus specialty poses like `pensar`, `rascar`, `encoger`, `taparse`).
4. **Mandatory Prop Margins in `personaje.js`:**
   - Every `largo` or rotating prop that extends past the torso (e.g., `rodillo`, `martillo`, `lupa`, `espada`) must declare generous `m: [left, right, top, bottom]` bounds and be verified in **2 stills (start + mid extreme angle)** before full render.
5. **Frame-1 Live Transform Sync:**
   - Live surface transformations (e.g., grey → pink wall painting) must use a dedicated texture with scaled `repeat` (zero brick/seam stretching) and **linear `clamp01` progress** ray-projected to the tool tip from Frame 1 — avoid `smooth()` ease-in lag at the start.
6. **3-Step Approval Gate (NEVER Skip):**
   - (a) Fact-checked script scored with `python3 skills/yt-script/hookscore.py` →
   - (b) QA stills (including Frame 0 `0.0–0.2 s`) + **short Drive test clip** (`8–10 s` for new choreography, or `3–4 s` for new physics helpers like `throw/impact`) →
   - (c) Full `1080x1920` MP4 render **ONLY** after explicit user approval.
7. **Chunked Render & Disk Hygiene:**
   - Render native `1080x1920` in sequential chunks of **~`340 frames`** (`--concurrency=4 --gl=angle --codec=h264 --crf=18 --pixel-format=yuv420p --muted`) to stay under runner timeouts.
   - Always export `REMOTION_TMP="$PWD/.remotion-tmp"` (`TMPDIR`/`TMP`/`TEMP` too) and run `bash scripts/clean-remotion-tmp.sh` after every chunk.
8. **Audio Tail Padding (Prevent 67 ms Truncation):**
   - Always add **`+100–150 ms` of silent tail padding** (`apad=pad_dur=0.15` or stdlib zero-samples) at the end of `mix.wav` **after `loudnorm`**, so the audio stream is never shorter than the video when muxing with `ffmpeg`.
9. **Brand, Subtitles & Fixed Voice Standard:**
   - Subtitles (`src/hybrid/Subtitles.tsx`): `Nunito Black`, white `#ffffff`, `#0b0b0d` outline, **ZERO gray translucent boxes**, locked at **`yFraction: 0.72`** (do NOT lower).
   - Diegetic wall signs/clocks strictly clear of character heads.
   - Fixed voice: ElevenLabs **Dan** (`XA3P1cj7XJexe6Zq0ATX`, Starter quota, `stability: 0.34`, `similarity_boost: 0.78`, `style: 0.42`, `use_speaker_boost: true`).
   - Keep `growthx-3d-studio` (backup repo) untouched.

---

## 1. Visual Fusion Architecture (Single Engine: Remotion + `@remotion/three`)

### A) 3D World, Lighting, Ink & Camera (`src/hybrid/` — from `mromidev/claude-animated-shorts`)
- Volumetric 3D environments (start with **closed-room sets** before complex vehicles) with hand-painted procedural Canvas2D textures (flat color fields, thin crisp seams, lifted tones, zero photographic noise).
- Exact post-processing chain (`multisampling={4}`):
  `InkPass` → `LensBlur.pre` → `LensBlur.main` → `BloomEffect (thr 1.0)` → `ToneMappingEffect (NEUTRAL)` → `GradeEffect`.
- Measured balanced color & light (`cool`, `day`, `pink`, `golden`): vivid, natural, pleasant tones with **palette shifts between acts** — **NO blown-out white glare**, **NO crushed dark/muddy scenes**.
- **Thin-lens DOF:** focus squarely on the active character's eyes or insert object (`cInf: 9–13` on CU/MS, `0` on wides).
- **Camera grammar:** hard cuts on big jumps, smootherstep glides (`18–36 f`), continuous slow push-ins (`0.15–0.35%/f`), `4–5°` dutch tilts on tension beats, blurred foreground depth bars, and `3–5 f` hit-stop/shake kicks on physical impacts.

### B) Expressive Stickman Character (`src/hybrid/personaje.js` + `HybridActor.ts` — from `anim-cartoon`)
- White round head (`piel: "#ffffff"`, crisp `~0.93` on-screen luma) with thick dark plum outline (`#1e1424`), rendered on layer `NOINK` with subtle scene lighting tint via `cardShade()`.
- 22 expressions (`sospecha`, `sorpresa`, `risa`, `enfado`, `miedo`, `nervioso`, `pensativo`, `grito`, `pillo`, `orgulloso`, `guino`, etc.) and real hand-held props (`rodillo`, `lupa`, `taza`, `llave`, `cubo`, `telefono`, `portatil`, `libro`, `martillo`, `pergamino`, etc.).
- **Reusable `action` modes in `HybridActor`:**
  - `walk`: alternating leg swing + arm swing + subtle stride bob (`4.5`).
  - `paint`: arm rolling `rodillo` up/down while a live painted band covers the wall behind it (keep bucket liquid tinted to `colorObjeto`).
  - `shake`: forward torso lean + brisk angry arm shake.
  - `push`: forward torso lean + pushing arm drive.
- Soft contact shadow blob under feet and natural eye blinks.

### C) Detached 3D Throw / Impact Physics (`src/hybrid/ThrowImpact.ts`)
- Deterministic frame-based ballistic flight (`startPos` → `impactPos` with `arcHeight` & 3D spin), **3–5 f micro-freeze hit-stop** (`impactFreezeTime`), **3–5 f sign-flipping camera shake** (`impactShakeAt`), squash-and-stretch on impact, 4-frame `NOINK` starburst flash, 14 radial gravity-driven impact particles, and damped multi-bounce ricochet to rest on `floorY`.
- Use in `0.0–3.0 s` hooks to detach props from the 2D character card and slam them into 3D walls, desks, or prison bars.

---

## 2. Fixed Channel Voice & Audio Mastering
- **Voice:** ElevenLabs **Dan** (`src/hybrid/config.ts`, Starter quota, `$0` extra):
  - `voice_id`: `XA3P1cj7XJexe6Zq0ATX`
  - `model_id`: `eleven_multilingual_v2`
  - `voice_settings`: `{ stability: 0.34, similarity_boost: 0.78, style: 0.42, use_speaker_boost: true }`
- Tighten long dead-air gaps (`> 0.16 s` down to `~0.12–0.14 s`, keeping `~0.24 s` around the central doubt pivot) to land cleanly in **`40–46 s`**, paired with original synthesized SFX + ducked underscore mastered to **`-14 LUFS`** **plus `+100–150 ms` silent tail padding**.

---

## 3. Editorial & 4 Included Writing/Retention Skills (`skills/`)
1. `skills/viral-youtube-shorts` — VVSA (`Viewed vs. Swiped Away`) checklist and Shorts Feed optimization.
2. `skills/viral-hooks` — 3-layer hook design (visual Frame 0 + diegetic/caption hook + spoken first line).
3. `skills/yt-script` — `hookscore.py` and `hooks.json` to score opening hooks BEFORE producing.
4. `skills/yt-retention` — `retention.py` to diagnose real YouTube Studio retention CSVs post-publish.

**Story formula (`ONE LANE` + `Cero Spoiler`):**
- Spoken English numbers/years (`nineteen seventy-nine`, `fifteen minutes`, `one hundred fifty-six days`).
- `135–155 words` (`~40–46 s`), `FIRST LINE = THEM`, NO spoiler in the first line or title.
- Central doubt beat around `0:13–0:18`, 1 clean loop-ready closing sentence.
- Upload packaging (`@RicksClips3000`): curiosity no-spoiler English title, minimal description, no tags, `Entertainment`, `English (United States)`, 1 pinned debate comment.
