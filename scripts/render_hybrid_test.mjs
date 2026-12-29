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

const OUT = path.join(ROOT, "out/hybrid_test");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const TARGETS = [
  { frame: 0, name: "still_01_suspicion.png" },
  { frame: 1, name: "still_02_shock.png" },
  { frame: 2, name: "still_03_eureka.png" },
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
      id: "HybridRoomTest",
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
      console.log(`Rendered f${item.frame} -> ${item.name} in ${((Date.now() - tf) / 1000).toFixed(2)}s`);
    }
  } finally {
    await browser.close({ silent: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
