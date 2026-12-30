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

const OUT = path.join(ROOT, "out/newton_coins/qa_stills");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const TARGETS = [
  { frame: 0,    name: "01_f0_hook.png",           label: "f0 (0.0s) Frame 0 Hook" },
  { frame: 15,   name: "02_impact_sparks.png",     label: "f15 (0.50s) Silver Impact + Sparks" },
  { frame: 360,  name: "03_dark_workshop_file.png",label: "f360 (12.0s) Workshop Filing Silver" },
  { frame: 505,  name: "04_chalkboard_scam.png",   label: "f505 (16.8s) Chalkboard Scam" },
  { frame: 862,  name: "05_macro_ridges_3d.png",   label: "f862 (28.7s) Macro Smooth vs Ridged" },
  { frame: 990,  name: "06_recoinage_1696.png",    label: "f990 (33.0s) Great Recoinage 1696" },
  { frame: 1145, name: "07_golden_payoff.png",     label: "f1145 (38.2s) Golden Payoff" },
  { frame: 1350, name: "08_loop_orgulloso.png",    label: "f1350 (45.0s) Loop End (orgulloso)" },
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
      id: "NewtonCoinsShort",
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
