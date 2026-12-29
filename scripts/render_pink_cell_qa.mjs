import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TMP = path.join(ROOT, ".remotion-tmp");
process.env.REMOTION_TMP = TMP;
process.env.TMPDIR = TMP;
process.env.TMP = TMP;
process.env.TEMP = TMP;

const OUT = path.join(ROOT, "out/pink_cell/qa_stills");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const TARGETS = [
  { frame: 0,    name: "01_f0_0.0s.png",       label: "f0 (0.0s) Frame 0 Hook" },
  { frame: 6,    name: "02_f6_0.2s.png",       label: "f6 (0.2s) Kick + Hook" },
  { frame: 295,  name: "03_cell_1979.png",     label: "f295 (9.8s) Seattle 1979" },
  { frame: 440,  name: "04_office_idea.png",   label: "f440 (14.7s) Office Idea" },
  { frame: 560,  name: "05_central_doubt.png", label: "f560 (18.7s) Central Doubt" },
  { frame: 720,  name: "06_paint_pink.png",    label: "f720 (24.0s) Painting P-618" },
  { frame: 960,  name: "07_pink_calm_156.png", label: "f960 (32.0s) Day 156 Calm" },
  { frame: 1228, name: "08_golden_30min.png",  label: "f1228 (40.9s) Golden 30:00" },
  { frame: 1320, name: "09_loop_end.png",      label: "f1320 (44.0s) Loop Ending" },
];

async function main() {
  const t0 = Date.now();
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.tsx") });
  console.log(`Bundled in ${((Date.now() - t0) / 1000).toFixed(2)}s`);

  const browser = await openBrowser("chrome", {
    browserExecutable: fs.existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : undefined,
    chromiumOptions: { gl: "angle" },
  });

  try {
    const composition = await selectComposition({
      serveUrl,
      id: "PinkCellShort",
      puppeteerInstance: browser,
    });

    for (const item of TARGETS) {
      const tf = Date.now();
      const outPath = path.join(OUT, item.name);
      await renderStill({
        serveUrl,
        composition,
        frame: item.frame,
        output: outPath,
        scale: 1,
        imageFormat: "png",
        puppeteerInstance: browser,
        timeoutInMilliseconds: 90000,
      });
      console.log(`Rendered ${item.label} -> ${item.name} in ${((Date.now() - tf) / 1000).toFixed(2)}s`);
    }
  } finally {
    await browser.close({ silent: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
