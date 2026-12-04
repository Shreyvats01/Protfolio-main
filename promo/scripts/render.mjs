// Renders the composition in promo/composition to video, deterministically.
//
//   node promo/scripts/render.mjs stills 0,5,12.5 [--dsf 1]     → promo/out/stills/*.png
//   node promo/scripts/render.mjs cues                            → promo/out/cues.json
//   node promo/scripts/render.mjs video --fps 60 --dsf 2 --workers 3 [--from 0 --to 62.5]
//                                                                 → promo/out/video-<w>p<fps>.mp4 (silent)
//
// Playwright is resolved from NODE_PATH (the globally installed copy).
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "../composition");
const OUT = path.resolve(here, "../out");
const argv = process.argv.slice(2);
const mode = argv[0];
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : def;
};

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2" };
function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split("?")[0]);
    const file = path.join(ROOT, url === "/" ? "index.html" : url);
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream", "cache-control": "max-age=3600" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(0, "127.0.0.1", () => r(server)));
}

// Frames are captured with HeadlessExperimental.beginFrame under begin-frame
// control: Chromium only produces a frame when asked, and only after every
// compositor stage (raster included) has finished. Plain page.screenshot() lets
// the compositor present a 4K frame before its tiles are rastered, which shows
// up as dropped or stale tiles whenever the machine is busy.
const DETERMINISTIC = ["--deterministic-mode", "--enable-begin-frame-control", "--run-all-compositor-stages-before-draw",
  "--disable-new-content-rendering-timeout", "--disable-threaded-animation", "--disable-threaded-scrolling",
  "--disable-checker-imaging", "--disable-image-animation-resync"];

async function openFramePage(base, dsf) {
  // A real device scale (not emulation) so the output surface is 1920·dsf wide.
  const browser = await chromium.launch({ args: [`--force-device-scale-factor=${dsf}`, "--window-size=1920,1080", ...DETERMINISTIC] });
  const context = await browser.newContext({ viewport: null });
  // Playwright cannot open a begin-frame-controlled target itself: create one
  // over CDP in the same context and let Playwright adopt it.
  const marker = await context.newPage();
  await marker.goto("about:blank#marker");
  const cdpBrowser = await browser.newBrowserCDPSession();
  const { targetInfos } = await cdpBrowser.send("Target.getTargets");
  const { browserContextId } = targetInfos.find((t) => t.url.endsWith("#marker"));
  const adopted = context.waitForEvent("page");
  await cdpBrowser.send("Target.createTarget", { url: "about:blank", browserContextId, enableBeginFrameControl: true });
  const page = await adopted;
  await marker.close();
  const cdp = await context.newCDPSession(page);
  page.on("pageerror", (e) => console.error("[page error]", e.message));
  await page.goto(base + "/index.html", { waitUntil: "load" });
  // No rAF polling: requestAnimationFrame only runs on frames we begin.
  await page.waitForFunction(() => window.READY === true, null, { timeout: 120000, polling: 100 });
  const size = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]);
  if (size.join() !== `1920,1080,${dsf}`) throw new Error(`unexpected viewport ${size}`);
  let last = null;
  return {
    browser,
    async frame(t, format = "jpeg") {
      await page.evaluate((x) => window.seek(x), t);
      const r = await cdp.send("HeadlessExperimental.beginFrame", { screenshot: format === "png" ? { format } : { format, quality: 97 } });
      if (r.screenshotData) last = Buffer.from(r.screenshotData, "base64");
      if (!last) throw new Error(`no frame at t=${t}`);
      return last; // no damage → the previous frame is still exact
    },
  };
}

async function openPage(browser, base, dsf) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: dsf });
  page.on("pageerror", (e) => console.error("[page error]", e.message));
  await page.goto(base + "/index.html", { waitUntil: "load" });
  await page.waitForFunction(() => window.READY === true, null, { timeout: 120000 });
  return page;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const dsf = parseFloat(opt("dsf", mode === "video" ? "2" : "1"));

  if (mode === "cues") {
    const page = await openPage(browser, base, 1);
    const data = await page.evaluate(() => ({ duration: window.DURATION, bpm: window.BPM, cues: window.CUES }));
    fs.writeFileSync(path.join(OUT, "cues.json"), JSON.stringify(data, null, 1));
    console.log(`${data.cues.length} cues → out/cues.json`);
  } else if (mode === "stills") {
    const dir = path.join(OUT, "stills", opt("dir", "latest"));
    fs.mkdirSync(dir, { recursive: true });
    const fp = await openFramePage(base, dsf);
    for (const t of argv[1].split(",").map(Number)) {
      fs.writeFileSync(path.join(dir, `t${t.toFixed(2).padStart(6, "0")}.png`), await fp.frame(t, "png"));
    }
    await fp.browser.close();
    console.log("stills →", dir);
  } else if (mode === "video") {
    const fps = parseInt(opt("fps", "60"), 10);
    const workers = parseInt(opt("workers", "3"), 10);
    const duration = await (await openPage(browser, base, 1)).evaluate(() => window.DURATION);
    const from = parseFloat(opt("from", "0"));
    const to = parseFloat(opt("to", String(duration)));
    const f0 = Math.round(from * fps), f1 = Math.round(to * fps);
    const total = f1 - f0;
    const crf = opt("crf", "12");
    const tmp = path.join(OUT, "segments");
    fs.mkdirSync(tmp, { recursive: true });
    const per = Math.ceil(total / workers);
    const started = Date.now();
    let done = 0;
    const segs = [];
    await Promise.all([...Array(workers)].map(async (_, w) => {
      const a = f0 + w * per, b = Math.min(f1, a + per);
      if (a >= b) return;
      const seg = path.join(tmp, `seg-${String(w).padStart(2, "0")}.mp4`);
      segs[w] = seg;
      const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
        "-c:v", "libx264", "-preset", "slow", "-crf", crf, "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-x264-params", "keyint=" + fps * 2, seg], { stdio: ["pipe", "inherit", "inherit"] });
      const fp = await openFramePage(base, dsf); // one browser per worker
      for (let f = a; f < b; f++) {
        const buf = await fp.frame(f / fps);
        if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
        done++;
        if (done % 60 === 0) {
          const el = (Date.now() - started) / 1000;
          process.stdout.write(`\r${done}/${total} frames · ${(done / el).toFixed(1)} fps · eta ${Math.round((total - done) / (done / el))}s   `);
        }
      }
      ff.stdin.end();
      await new Promise((r) => ff.on("close", r));
      await fp.browser.close();
    }));
    const list = path.join(tmp, "list.txt");
    fs.writeFileSync(list, segs.filter(Boolean).map((s) => `file '${s}'`).join("\n"));
    const outFile = path.join(OUT, opt("out", `video-${1080 * dsf}p${fps}.mp4`));
    await new Promise((r, j) => spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", outFile], { stdio: "inherit" })
      .on("close", (c) => (c ? j(new Error("concat failed")) : r())));
    console.log(`\nvideo → ${outFile} in ${Math.round((Date.now() - started) / 1000)}s`);
  } else {
    console.log("usage: render.mjs stills <t,t,...> | cues | video [--fps 60 --dsf 2 --workers 3]");
  }
  await browser.close();
  server.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
