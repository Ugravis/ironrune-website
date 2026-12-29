/**
 * Capture a transparent thumbnail of every model, for the compact bestiary.
 *
 * The pictures come from the site's own 3D stage (the home page carousel), so they
 * always share the lighting of the live models. Run it again after changing a model
 * or `enemy-stage.tsx`, with the dev server up and `agent-browser` installed:
 *   node apps/web/scripts/render-thumbnails.mjs [http://localhost:3000] [slug ...]
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const WIDTH = 560;
const HEIGHT = 420;
const GPU = process.platform === "darwin" ? "--use-angle=metal" : "--enable-gpu";
const web = join(import.meta.dirname, "..");
const [site = "http://localhost:3000", ...only] = process.argv.slice(2);

const sources = ["bestiary", "bosses"].map((file) => readFileSync(join(web, `src/lib/${file}.ts`), "utf8")).join("\n");
const foes = [...sources.matchAll(/slug: "(\w+)",\s+model: "\/models\/(\w+)\.glb"/g)]
  .map(([, slug, name]) => ({ slug, name }))
  .filter(({ slug }) => only.length === 0 || only.includes(slug));

const browser = (args, input) =>
  execFileSync("agent-browser", ["--session", "thumbnails", ...args], { input, encoding: "utf8", maxBuffer: 1 << 26 });
const evaluate = (script) => JSON.parse(browser(["eval", "--stdin"], script));

/** Runs in the page: shows one card large, waits for its model, returns the cropped picture. */
async function capture(slug, width, height) {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const find = () => document.querySelector(`a[href*="/bestiary#${slug}"] .relative`);
  // Moving an element before React hydrates it would break it.
  const hydrated = (element) => element && Object.keys(element).some((key) => key.startsWith("__reactFiber"));
  for (let attempt = 0; attempt < 50 && !hydrated(find()); attempt++) await sleep(200);
  const viewer = find();
  if (!viewer) throw new Error(`No card for ${slug}`);
  viewer.style.cssText = "position:fixed;inset:0;width:840px;height:630px;z-index:9999";
  document.body.append(viewer);
  // The page's other canvases would only slow this one down.
  for (const element of document.body.children) if (element !== viewer) element.style.display = "none";

  let previous = "";
  for (let attempt = 0; attempt < 40; attempt++) {
    await sleep(250);
    const canvas = viewer.querySelector("canvas");
    if (!canvas || canvas.width < 840) continue;
    const copy = new OffscreenCanvas(canvas.width, canvas.height);
    const context = copy.getContext("2d");
    context.drawImage(canvas, 0, 0);
    const { data } = context.getImageData(0, 0, copy.width, copy.height);
    let [left, top, right, bottom] = [copy.width, copy.height, 0, 0];
    for (let y = 0; y < copy.height; y += 2) {
      for (let x = 0; x < copy.width; x += 2) {
        // Mostly opaque pixels: the model, not its soft shadow.
        if (data[(y * copy.width + x) * 4 + 3] < 200) continue;
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
    }
    if (right <= left) continue;
    // The model grows when it spawns: wait until its size settles.
    const size = [left, top, right, bottom].map((edge) => Math.round(edge / 24)).join();
    if (size !== previous) {
      previous = size;
      continue;
    }
    const scale = Math.min(width / (right - left), height / (bottom - top)) * 0.9;
    const output = Object.assign(document.createElement("canvas"), { width, height });
    const target = output.getContext("2d");
    target.imageSmoothingQuality = "high";
    target.translate(width / 2, height / 2);
    target.scale(scale, scale);
    target.drawImage(copy, -(left + right) / 2, -(top + bottom) / 2);
    viewer.style.display = "none";
    return output.toDataURL("image/webp", 0.88);
  }
  throw new Error(`${slug} never rendered`);
}

const temporary = mkdtempSync(join(tmpdir(), "thumbnails-"));
const init = join(temporary, "init.js");
// WebGL canvases are blank when read back, unless they keep their buffer.
writeFileSync(
  init,
  `const get = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (type, options) {
  return get.call(this, type, type.startsWith("webgl") ? { ...options, preserveDrawingBuffer: true } : options);
};`,
);

const out = join(web, "public/models/thumbs");
mkdirSync(out, { recursive: true });
try {
  // Headless Chrome renders WebGL on the CPU unless told to use the GPU.
  browser(["--init-script", init, "--args", GPU, "open", "about:blank"]);
  browser(["set", "viewport", "1280", "900"]);
  // Reduced motion stops the turntable: every model keeps the same angle.
  browser(["set", "media", "dark", "reduced-motion"]);
  browser(["open", `${site}/fr`]);
  for (const { slug, name } of foes) {
    const url = evaluate(`(${capture})(${JSON.stringify(slug)}, ${WIDTH}, ${HEIGHT})`);
    writeFileSync(join(out, `${name}.webp`), Buffer.from(url.split(",")[1], "base64"));
    console.log(`${name}.webp`);
  }
} finally {
  browser(["close"]);
  rmSync(temporary, { recursive: true });
}
