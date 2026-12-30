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

const OUT = path.join(ROOT, "out/bg_upgrade_ab");
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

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
      id: "BgUpgradeAB",
      puppeteerInstance: browser,
    });

    const renderOne = async (frame, outPath) => {
      const tf = Date.now();
      await renderStill({
        serveUrl,
        composition,
        frame,
        output: outPath,
        scale: 1,
        imageFormat: "png",
        puppeteerInstance: browser,
        timeoutInMilliseconds: 90000,
      });
      return (Date.now() - tf) / 1000;
    };

    // Warm up BEFORE & AFTER pipelines once
    await renderOne(9, path.join(OUT, "_warmup_before.png"));
    await renderOne(19, path.join(OUT, "_warmup_after.png"));

    const beforeTimes = [];
    for (let f = 0; f < 5; f++) {
      const dt = await renderOne(f, path.join(OUT, f === 0 ? "before.png" : "_tmp_b.png"));
      beforeTimes.push(dt);
    }

    const afterTimes = [];
    for (let f = 10; f < 15; f++) {
      const dt = await renderOne(f, path.join(OUT, f === 10 ? "after.png" : "_tmp_a.png"));
      afterTimes.push(dt);
    }

    for (const p of ["_warmup_before.png", "_warmup_after.png", "_tmp_b.png", "_tmp_a.png"]) {
      const fp = path.join(OUT, p);
      if (fs.existsSync(fp)) fs.unlinkSync(fp);
    }

    const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const avgB = avg(beforeTimes);
    const avgA = avg(afterTimes);
    const pct = ((avgA - avgB) / avgB) * 100;
    console.log(`BEFORE times: ${beforeTimes.map((x) => x.toFixed(2)).join(", ")} -> avg ${avgB.toFixed(3)} s/frame`);
    console.log(`AFTER  times: ${afterTimes.map((x) => x.toFixed(2)).join(", ")} -> avg ${avgA.toFixed(3)} s/frame`);
    console.log(`OVERHEAD: ${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% (${(avgA - avgB >= 0 ? "+" : "")}${(avgA - avgB).toFixed(3)} s/frame)`);
  } finally {
    await browser.close({ silent: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
