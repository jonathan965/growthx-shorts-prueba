# growthx-shorts-prueba

Experimental repository for **GROWTHx (@GROWTH-y4s)** vertical `9:16` (`1080x1920`, `30 fps`) YouTube Shorts using one unified engine (**Remotion + `@remotion/three`**):

- **3D world, lighting, ink, DOF & grade:** `mromidev/claude-animated-shorts` (`src/hybrid/{ink,lensblur,shade,grade,cardshade}.ts`)
- **Expressive stickman characters & acting:** `anim-cartoon` (`src/hybrid/personaje.js` wrapped in `src/hybrid/HybridActor.ts`)
- **Clean subtitles:** `Nunito Black` (`src/hybrid/Subtitles.tsx`, fixed at `yFraction: 0.72`, zero gray boxes)
- **Fixed voice:** ElevenLabs **Dan** (`XA3P1cj7XJexe6Zq0ATX`, see `src/hybrid/config.ts`)
- **4 free writing/retention skills:** `skills/{viral-youtube-shorts,viral-hooks,yt-script,yt-retention}`

See [SKILL.md](./SKILL.md) for full visual rules, composition guidelines, and the mandatory 3-step approval gate before rendering any MP4.

## Quick start
```bash
npm install
npx tsc --noEmit
node scripts/render_hybrid_test.mjs
bash scripts/clean-remotion-tmp.sh
```
