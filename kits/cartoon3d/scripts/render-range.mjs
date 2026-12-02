// node scripts/render-range.mjs <comp> <out.mp4> <from> <to> [concurrency] [scale]
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [comp, out, from, to, conc = "4", scale = "1"] = process.argv.slice(2);
const browserExecutable = process.env.CHROME || "/usr/bin/google-chrome";
const chromiumOptions = { gl: process.env.GL || "swangle" };
const inputProps = process.env.INPUT ? JSON.parse(process.env.INPUT) : {};
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: comp, browserExecutable, chromiumOptions, inputProps });
const t0 = Date.now();
await renderMedia({ composition, serveUrl, codec: "h264", crf: 18, outputLocation: out, inputProps, browserExecutable, chromiumOptions,
  frameRange: [Number(from), Number(to)], concurrency: Number(conc), scale: Number(scale), timeoutInMilliseconds: 300000,
  onProgress: ({ renderedFrames }) => { if (renderedFrames % 10 === 0) process.stdout.write(`\r${renderedFrames} frames ${((Date.now()-t0)/1000).toFixed(0)}s`); } });
console.log(`\ndone ${((Date.now() - t0) / 1000).toFixed(1)}s`);
