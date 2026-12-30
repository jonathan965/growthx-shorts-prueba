---
name: growthx-hybrid-shorts
description: Plug-and-play production skill for vertical 9:16 (1080x1920, 30 fps, 40-46 s) English YouTube Shorts for GROWTHx (@GROWTH-y4s) using the unified Remotion + @remotion/three hybrid engine. Enforces 4 human-approval gates and links to universal visual standards and scene lighting recipes.
---

# GROWTHx Hybrid Shorts — Plug-and-Play Workflow

Universal production manual for **any** vertical `9:16` (`1080x1920`, `30 fps`, **`40–46 s`**) English YouTube Short in this repository.

## Required Reference Files
Read before writing or rendering any new Short:
1. **[references/VISUAL_STANDARDS.md](./references/VISUAL_STANDARDS.md)** — Approved `AFTER` look (`AO`, subtle `bump`, volumetric light, `PCFSoftShadowMap`, `GRADE_CINEMATIC`, `bloom <= 0.15`), acting rules, `ThrowImpact.ts`, subtitles (`yFraction: 0.72`), and prop margins.
2. **[references/SCENE_RECIPES.md](./references/SCENE_RECIPES.md)** — 4 copy-paste-ready warm-vs-cool lighting presets (`Interior Frío`, `Interior Cálido/Oficina`, `Noche Focal`, `Exterior/Atardecer`).
3. **Writing & retention skills (`skills/`):**
   - `skills/viral-youtube-shorts` — VVSA (`Viewed vs. Swiped Away`) checklist.
   - `skills/viral-hooks` — 3-layer hook design (Frame 0 visual + diegetic cue + spoken line 1).
   - `skills/yt-script` — `hookscore.py` + `hooks.json` (score opening hooks before producing).
   - `skills/yt-retention` — `retention.py` (diagnose YouTube Studio retention CSVs post-publish).

## Core Hybrid Engine (`src/hybrid/`)
- **3D world & post:** `ink.ts`, `lensblur.ts`, `shade.ts`, `grade.ts`, `cardshade.ts`, `bgAtmosphere.ts`
- **Expressive cast & physics:** `personaje.js`, `HybridActor.ts`, `ThrowImpact.ts`
- **Subtitles & voice config:** `Subtitles.tsx` (`Nunito Black`, `yFraction: 0.72`), `config.ts` (ElevenLabs **Dan** `XA3P1cj7XJexe6Zq0ATX`)

---

## Mandatory 4-Gate Workflow (PAUSE for Human Approval at Every Gate)

**NEVER skip a gate and NEVER render a full MP4 without explicit user approval.**

### Gate 1 — Scored Script & Upload Package
1. Pick a single concrete curiosity story (`ONE LANE`, **Cero Spoiler**, `FIRST LINE = THEM`).
2. Write **`135–155` spoken English words** (`~40–46 s`), with **all numbers/years spelled out** for TTS, a central doubt pivot around `0:13–0:18`, and 1 clean loop-ready closing line.
3. Verify key facts and score hook candidates with:
   ```bash
   python3 skills/yt-script/hookscore.py "<hook line>"
   ```
4. Include the `@RicksClips3000`-style upload package:
   - Curiosity no-spoiler English title
   - Minimal 1-line description
   - No tags (`Entertainment`, `English (United States)`)
   - 1 pinned debate comment
5. **STOP and wait for user approval.**

### Gate 2 — Shotlist (`<= 3.0 s` Max Per Shot)
1. Produce a shot-by-shot table covering `0:00` to the end with: time range, duration (`<= 3.0 s` strictly!), scene recipe from `references/SCENE_RECIPES.md`, camera angle/movement, actor `action`/`poseCycle`/emotion, and diegetic wall props.
2. **First 3 seconds (`0.0–3.0 s`) check:**
   - Frame 0 (`0.0–0.2 s`) = thumbnail with immediate continuity (character + action readable muted in `< 1 s`).
   - Abrupt real physical action (`throw`/`slam`/`break`/`push` via `ThrowImpact.ts` when detaching a 3D prop).
   - `3–5 f` camera shake / micro-freeze + dry SFX in `0.0–0.3 s`.
   - First camera/angle cut **before `2.0–2.5 s`**.
3. **Global pacing check:** **NO shot exceeds `3.0 s`** anywhere in the video. Every `<= 3.0 s`, something visually new happens (cut, entry, close-up insert, physical action, angle/lighting shift).
4. **STOP and wait for user approval.**

### Gate 3 — Visual QA Stills + Micro-Test Clip
1. Generate Dan's voiceover (`voice_id: XA3P1cj7XJexe6Zq0ATX`, `eleven_multilingual_v2`, `{ stability: 0.34, similarity_boost: 0.78, style: 0.42, use_speaker_boost: true }`), tighten dead-air gaps (`> 0.16 s → ~0.12–0.14 s`, preserving `~0.24 s` around central doubt), export word timings, synthesize SFX + ducked underscore, master to **`-14 LUFS`**, and **append `+100–150 ms` silent tail padding after `loudnorm`**.
2. Run `npx tsc --noEmit`.
3. Render QA stills (`1080x1920`) covering:
   - Frame 0 (`0.0 s`) and `0.2 s`
   - Key expression/angle/lighting shifts
   - **Start + mid extreme angle** for any `largo`/rotating prop in `personaje.js` (verify zero clipping)
   - Verify wall signs clear of character heads, `yFraction: 0.72` subtitles, and no lamp cone washing out nearby signs.
4. Whenever introducing a **new physical action or prop** (`walk`, `paint`, `throw`, `break`, etc.), render a **3–5 s motion test clip** and upload it to Google Drive for review before the full render.
5. **STOP and wait for user approval.**

### Gate 4 — Chunked Final Render, Disk Hygiene & Delivery
1. Render native `1080x1920 @ 30 fps` in sequential **`~340-frame` chunks** (CPU is `~1.00–1.06 s/frame` with `AFTER` upgrades; stays safely under ~10-min command timeouts):
   ```bash
   export REMOTION_TMP="$PWD/.remotion-tmp"
   export TMPDIR="$REMOTION_TMP" TMP="$REMOTION_TMP" TEMP="$REMOTION_TMP"
   npx remotion render src/index.tsx <CompositionId> out/<slug>/chunks/chunk_01.mp4 \
     --frames=0-343 --concurrency=4 --gl=angle --codec=h264 --crf=18 --pixel-format=yuv420p --muted
   bash scripts/clean-remotion-tmp.sh
   ```
   Clean `.remotion-tmp` after **every** chunk.
2. Concat chunks with `ffmpeg -f concat -safe 0 -c copy` and mux with padded `mix.wav` (`AAC 192k`, `48000 Hz`, stereo, `-movflags +faststart`).
3. Verify with `ffprobe` (`1080x1920`, `30 fps`, H.264 `yuv420p`, AAC audio, exact duration) and visually inspect 2–3 frames extracted directly from the encoded MP4.
4. Remove intermediate chunks/muted files, run `bash scripts/clean-remotion-tmp.sh`, and upload the final MP4 to Google Drive (only when requested / confirmed).
5. Commit source/scripts cleanly (`out/`, `audio/`, `.remotion-tmp/` excluded). Never modify `growthx-3d-studio`.
