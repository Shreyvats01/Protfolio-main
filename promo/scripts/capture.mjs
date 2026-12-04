// Captures the running portfolio (default http://localhost:3100) into
// promo/composition/assets: full-page shots in both themes, interaction
// states (diagram stages, command palette typing), and a layout.json with
// element rectangles so the composition can crop / match-cut precisely.
//
//   node promo/scripts/capture.mjs [baseUrl]
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Playwright is resolved via NODE_PATH (globally installed), not the site deps.
const { chromium } = createRequire(import.meta.url)("playwright");

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../composition/assets");
const BASE = process.argv[2] || "http://localhost:3100";
const VIEW = { width: 1440, height: 900 };
const DSF = 2;

const PAGES = {
  home: "/",
  projects: "/projects",
  lemon: "/projects/lemon",
  solana: "/projects/solana-programs",
  about: "/about",
  activity: "/activity",
  contact: "/contact",
};

// Named element groups whose document-space rectangles we record.
const SELECTORS = {
  h1: "h1",
  header: "header",
  nav: "header nav ul",
  themeToggle: 'header button[aria-label*="theme" i]',
  search: 'header button:has(kbd), header button[aria-label*="search" i]',
  cards: "article.plate-host",
  capabilities: 'section[aria-labelledby="capabilities-heading"]',
  capabilityGrid: 'section[aria-labelledby="capabilities-heading"] .grid',
  architecture: 'section[aria-labelledby="architecture-heading"]',
  diagram: '[role="img"][aria-label^="Architecture diagram"]',
  diagramFrame: 'section[aria-labelledby="architecture-heading"] figure, section[aria-labelledby="architecture-heading"] > div > div:last-child',
  decisions: 'section[aria-labelledby="decisions-heading"]',
  stats: 'section[aria-label="Summary"]',
  languages: '[aria-label^="Primary languages"]',
  prTabs: '[aria-label="Filter pull requests by state"]',
  contactForm: 'section[aria-labelledby="contact-form-heading"], form',
  footer: "footer",
  sections: "main section",
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function prepare(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.classList.toggle("dark", t === "dark");
    try { localStorage.setItem("theme", t); } catch {}
  }, theme);
  await page.evaluate(() => document.fonts.ready);
  await sleep(350);
}

async function collectLayout(page) {
  return page.evaluate((selectors) => {
    const sy = window.scrollY;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left, y: r.top + sy, w: r.width, h: r.height };
    };
    const out = { scrollHeight: document.documentElement.scrollHeight };
    for (const [name, sel] of Object.entries(selectors)) {
      try {
        out[name] = [...document.querySelectorAll(sel)].map(box);
      } catch {
        out[name] = [];
      }
    }
    // Per-line boxes of the main heading, for typographic match-cuts.
    const h1 = document.querySelector("h1");
    if (h1) {
      const range = document.createRange();
      range.selectNodeContents(h1);
      const rects = [...range.getClientRects()].filter((r) => r.width > 2);
      const lines = [];
      for (const r of rects) {
        const top = Math.round(r.top + sy);
        let line = lines.find((l) => Math.abs(l.top - top) < r.height * 0.5);
        if (!line) lines.push((line = { top, left: r.left, right: r.right, bottom: r.bottom + sy }));
        line.left = Math.min(line.left, r.left);
        line.right = Math.max(line.right, r.right);
        line.bottom = Math.max(line.bottom, r.bottom + sy);
      }
      const cs = getComputedStyle(h1);
      out.h1Lines = lines;
      out.h1Font = { size: parseFloat(cs.fontSize), lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing };
    }
    return out;
  }, SELECTORS);
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const layout = { viewport: VIEW, dsf: DSF, pages: {} };

  for (const theme of ["dark", "light"]) {
    const ctx = await browser.newContext({
      viewport: VIEW,
      deviceScaleFactor: DSF,
      colorScheme: theme,
      reducedMotion: "reduce",
      timezoneId: "Asia/Kolkata",
    });
    // Show the macOS shortcut hint (⌘K) the way most visitors see it.
    await ctx.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, "platform", { get: () => "MacIntel" });
    });
    const page = await ctx.newPage();
    await page.clock.setFixedTime(new Date("2026-12-04T10:24:00+05:30"));

    for (const [name, route] of Object.entries(PAGES)) {
      await page.goto(BASE + route, { waitUntil: "networkidle" });
      await prepare(page, theme);
      const info = await collectLayout(page);
      layout.pages[`${name}-${theme}`] = info;
      await page.screenshot({ path: `${OUT}/${name}-${theme}.jpg`, fullPage: true, type: "jpeg", quality: 92 });

      // Solid (scrolled) header for this page, used while the page scrolls.
      await page.evaluate(() => window.scrollTo(0, 1));
      await page.evaluate(() => window.dispatchEvent(new Event("scroll")));
      await sleep(500);
      await page.screenshot({ path: `${OUT}/header-${name}-${theme}.png`, clip: { x: 0, y: 0, width: VIEW.width, height: 72 } });
      await page.evaluate(() => window.scrollTo(0, 0));
      console.log(theme, name, info.scrollHeight, "cards:", info.cards.length);
    }

    // Architecture diagram: every stage, high resolution for close-ups.
    {
      const hi = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 4, colorScheme: theme, reducedMotion: "reduce" });
      const p = await hi.newPage();
      await p.goto(BASE + PAGES.lemon, { waitUntil: "networkidle" });
      await prepare(p, theme);
      const frame = p.locator('section[aria-labelledby="architecture-heading"]');
      const buttons = p.locator('[role="group"][aria-label="Select a stage"] button');
      const n = await buttons.count();
      const fb = await frame.boundingBox();
      layout.diagramStages = n;
      for (let i = 0; i < n; i++) {
        await buttons.nth(i).click();
        await p.mouse.move(2, 2);
        await sleep(450);
        await frame.screenshot({ path: `${OUT}/diagram-${theme}-${i}.jpg`, type: "jpeg", quality: 93 });
      }
      layout[`diagramSection-${theme}`] = fb;
      await hi.close();
    }

    // Command palette: open with ⌘K and type a query, one shot per keystroke.
    {
      await page.goto(BASE + "/", { waitUntil: "networkidle" });
      await prepare(page, theme);
      await page.keyboard.press("Meta+k");
      await sleep(700);
      await page.screenshot({ path: `${OUT}/palette-${theme}-0.jpg`, type: "jpeg", quality: 93 });
      const query = "solana";
      for (let i = 1; i <= query.length; i++) {
        await page.keyboard.type(query[i - 1]);
        await sleep(350);
        await page.screenshot({ path: `${OUT}/palette-${theme}-${i}.jpg`, type: "jpeg", quality: 93 });
      }
      await page.keyboard.press("ArrowDown");
      await sleep(300);
      await page.screenshot({ path: `${OUT}/palette-${theme}-${query.length + 1}.jpg`, type: "jpeg", quality: 93 });
      layout.paletteFrames = query.length + 2;
      layout.paletteDialog = await page.evaluate(() => {
        const d = document.querySelector('[role="dialog"]');
        if (!d) return null;
        const r = d.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      });
      await page.keyboard.press("Escape");
    }
    await ctx.close();
  }

  fs.writeFileSync(`${OUT}/layout.json`, JSON.stringify(layout, null, 1));
  await browser.close();
  console.log("done →", OUT);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
