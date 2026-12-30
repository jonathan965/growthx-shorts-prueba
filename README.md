# growthx-shorts-prueba

Plug-and-play repository for **GROWTHx (@GROWTH-y4s)** vertical `9:16` (`1080x1920`, `30 fps`, `40–46 s`) YouTube Shorts using one unified engine (**Remotion + `@remotion/three`**):

- **3D world, lighting, ink, DOF, AO, bump & volumetric light:** `src/hybrid/{ink,lensblur,shade,grade,cardshade,bgAtmosphere}.ts`
- **Expressive stickman characters & acting:** `src/hybrid/personaje.js` + `src/hybrid/HybridActor.ts` (`walk`, `paint`, `shake`, `push`, `poseCycle`, 1% breathing, no knee-bounce, no narrator lip-sync)
- **3D throw / impact physics:** `src/hybrid/ThrowImpact.ts` (ballistic arc, 3–5 f micro-freeze, camera shake, starburst flash, radial particles, damped bounces)
- **Clean subtitles:** `src/hybrid/Subtitles.tsx` (`Nunito Black`, locked at `yFraction: 0.72`, zero gray boxes)
- **Fixed voice:** ElevenLabs **Dan** (`XA3P1cj7XJexe6Zq0ATX`, see `src/hybrid/config.ts`)
- **4 free writing/retention skills:** `skills/{viral-youtube-shorts,viral-hooks,yt-script,yt-retention}`

## Documentation
- **[SKILL.md](./SKILL.md)** — Main plug-and-play workflow with the **4 mandatory human-approval Gates** (Script → Shotlist `<= 3.0 s` → Visual QA + 3–5 s clip → Chunked render + cleanup + padded audio).
- **[references/VISUAL_STANDARDS.md](./references/VISUAL_STANDARDS.md)** — Approved `AFTER` visual look (`+6.1%` CPU), acting rules, prop margins, and subtitle/audio standards.
- **[references/SCENE_RECIPES.md](./references/SCENE_RECIPES.md)** — 4 ready-to-use warm-vs-cool lighting & color presets.

## Quick start
```bash
npm install
npx tsc --noEmit
node scripts/render_hybrid_test.mjs
bash scripts/clean-remotion-tmp.sh
```

## Cómo usarlo en un chat nuevo
Pega este prompt de 5 líneas para clonar y arrancar un Short nuevo desde cero con toda la calidad ya congelada:

```text
Clona https://github.com/jonathan965/growthx-shorts-prueba (NO modifiques growthx-3d-studio) y lee SKILL.md, references/VISUAL_STANDARDS.md y references/SCENE_RECIPES.md.
Vamos a producir un nuevo Short vertical 9:16 (1080x1920, 30 fps, 40–46 s) en inglés para GROWTHx (@GROWTH-y4s) sobre: [ESCRIBE AQUÍ LA HISTORIA].
Usa el estándar AFTER (AO, bump sutil, volumetric shafts, PCFSoftShadowMap, GRADE_CINEMATIC, bloom <= 0.15), subtítulos en yFraction 0.72, voz fija de Dan (XA3P1cj7XJexe6Zq0ATX) con +150 ms de padding al final, sin rebote en bucle y sin lip-sync de narrador.
Empieza SOLO por el Gate 1 (guion Cero Spoiler con números en palabras puntuado con hookscore.py + paquete de subida @RicksClips3000) y el Gate 2 (tabla de planos <= 3.0 s con acción física brusca en 0.0–3.0 s).
NO renderices ningún MP4 ni subas nada sin mi aprobación explícita en cada uno de los 4 Gates.
```
