---
name: growthx-hybrid-shorts
description: Produce vertical 9:16 (1080x1920, 30 fps, ~40-46 s) English YouTube Shorts for GROWTHx (@GROWTH-y4s) using the unified Remotion + @remotion/three hybrid engine: claude-animated-shorts 3D world/lighting/ink/DOF/grade + anim-cartoon expressive stickman (`personaje.js`) + clean Nunito Black subtitles + ElevenLabs Dan voice.
---

# GROWTHx Hybrid Shorts — Reusable Production Skill

Unified visual + editorial standard for **GROWTHx (@GROWTH-y4s)** vertical `9:16` Shorts (`1080x1920`, `30 fps`, ~`40–46 s`).

---

## 1. Visual Fusion Rules (Single Engine: Remotion + `@remotion/three`)

### A) 3D World, Lighting, Ink & Camera (`src/hybrid/` — from `mromidev/claude-animated-shorts`)
- Volumetric 3D environments (start with **closed-room sets** before complex vehicles) with hand-painted procedural Canvas2D textures (flat color fields, thin crisp seams, lifted tones, zero photographic noise).
- Exact post-processing chain (`multisampling={4}`):
  `InkPass` → `LensBlur.pre` → `LensBlur.main` → `BloomEffect (thr 1.0)` → `ToneMappingEffect (NEUTRAL)` → `GradeEffect`.
- Measured balanced color & light (`day`, `golden`, `overcast`, `cool`): vivid, natural, pleasant tones with **palette shifts between acts** — **NO blown-out white glare**, **NO crushed dark/muddy scenes**.
- **Thin-lens DOF:** focus squarely on the character's eyes (`cInf: 9–13` on CU/MS, `0` on wides).
- **Camera grammar & strict pacing cap:** **maximum `2.5–3.5 s` per static/continuous shot** (never 4–7 s holds). Break beats with reaction cuts, object/sign close-up inserts, 3/4 lateral angles, and blurred foreground depth bars. Use hard cuts on big jumps, smootherstep glides (`18–36 f`), continuous slow push-ins (`0.15–0.35%/f`, no static freezes), `4–5°` dutch tilts on tension beats, and `7 f` sign-flipping impact kicks.

### B) Expressive Stickman Character (`src/hybrid/personaje.js` + `HybridActor.ts` — from `anim-cartoon`)
- White round head (`piel: "#ffffff"`, crisp `~0.93` on-screen luma) with thick dark plum outline (`#1e1424`), rendered on layer `NOINK` (so world `InkPass` never double-outlines it) with subtle scene lighting tint via `cardShade()`.
- 22 expressions (`sospecha`, `sorpresa`, `risa`, `enfado`, `miedo`, `nervioso`, `pensativo`, `grito`, `pillo`, `orgulloso`, `guino`, etc.), hats/glasses/outfits to distinguish roles instantaneously, **flexible arms/hands visibly holding real props** (`rodillo`, `lupa`, `taza`, `llave`, `cubo`, `telefono`, `portatil`, `libro`, `martillo`, `pergamino`, etc.).
- **NO robotic looping knee-bounce:** NEVER apply looping vertical `salto` bounces. Use minimal **1% breathing** (`breathY = 1 + 0.01 * sin(t * 2.2)`) when grounded, plus purposeful torso lean (`inclinacion`) and pose changes synced to beats. Reserve vertical `salto` strictly for a single dramatic jump parabola (e.g., an explosion/roar beat).
- **NO narrator lip-sync:** the voiceover (Dan) is an **external narrator**, NOT the characters speaking. Keep `boca: 0` by default so each character displays a fixed mouth matching its current emotion (`enfado`, `shock`, `calma`, `risa`, `grito`, etc.), changing mouth only when the emotion changes.
- **Reusable actions (`action` prop in `HybridActor`):**
  - `walk`: alternating leg swing + arm swing + subtle ground stride (`walkSpeed`, low `4.5` stride bob).
  - `paint`: arm rolling `rodillo` up/down while a live painted band covers the wall behind it (keep bucket liquid tinted to `colorObjeto`).
  - `shake`: forward torso lean + brisk angry arm shake (e.g., shaking a metal mug).
  - `push`: forward torso lean + alternating pushing arm drive.
- **6 alternating key poses (`poseCycle` helper):** rotate smoothly every **`0.8–1.5 s`** through `idle`, `pointing`, `hands_on_hips`, `arms_up`, `holding_high`, and `holding_low` (plus specialty poses like `pensar`, `rascar`, `encoger`, `taparse`) so characters never look frozen.
- Soft contact shadow blob under feet and natural eye blinks.

### C) Subtitles, Diegetic Text & Composition Rules
- **Subtitles (`src/hybrid/Subtitles.tsx`):** `Nunito Black` (`public/fonts/nunito-latin-900-normal.woff2`), white `#ffffff`, thick `#0b0b0d` outline, subtle drop shadow — **ZERO gray translucent boxes or pills**.
- **EXACT subtitle height:** keep `yFraction: 0.72` (mid-low third, ~55–70%) — **do NOT lower it**.
- **No floating gray overlay boxes:** any extra text (e.g., `CASE #01`, dates, counters, diagrams) MUST be **diegetic 3D world props** (chalkboards, wall signs, clocks, clipboards).
- **Head-clearance composition rule:** position key wall signs, timers, and icons **clear of the character's head silhouette**.

---

## 2. Fixed Channel Voice & Audio
- **Fixed voice:** ElevenLabs **Dan** (`src/hybrid/config.ts`, Starter quota, `$0` extra):
  - `voice_id`: `XA3P1cj7XJexe6Zq0ATX`
  - `model_id`: `eleven_multilingual_v2`
  - `voice_settings`: `{ stability: 0.34, similarity_boost: 0.78, style: 0.42, use_speaker_boost: true }`
- Tighten long dead-air gaps (`> 0.16 s` down to `~0.12–0.14 s`, preserving a crisp `~0.24 s` pause around the central doubt pivot) to land cleanly in **`40–46 s`**, paired with original synthesized SFX + ducked underscore mastered to **`-14 LUFS`**.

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

---

## 4. Mandatory 3-Step Approval Gate (NEVER Skip)
**NEVER render a full MP4 without explicit user approval.** Always execute in this exact order:
1. **Scored Script Gate:** Verify facts, score hook options with `python3 skills/yt-script/hookscore.py`, and show the complete TTS-ready script + beat/palette map + upload package for approval.
2. **Visual QA Gate (Frame 0 + Contact Sheet):** Render QA stills (always including **Frame 0 at `0.0–0.2 s`** plus key expression/lighting beats) and show them to the user for approval. Check head-clearance behind wall signs and subtitle placement (`yFraction: 0.72`).
3. **Final Render & Disk Hygiene:** Render at native `1080x1920` (in safe ~340-frame chunks if hitting runner limits), always set `REMOTION_TMP="$PWD/.remotion-tmp"`, and run `bash scripts/clean-remotion-tmp.sh` after every render.
