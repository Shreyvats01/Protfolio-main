/*
 * shrey.online — promotional film composition.
 *
 * Every visual is a pure function of time: window.seek(t) poses the whole
 * stage for second t, so frames can be rendered in any order, in parallel,
 * with no drift. Music is cut to the same grid (96 BPM → 1 bar = 2.5 s) and
 * window.CUES exposes the sound-design hit points to the score generator.
 */
(async function () {
  "use strict";

  const BPM = 96;
  // 60 / BPM = 0.625 s per beat → one bar = 2.5 s; the film is 25 bars.
  const DURATION = 62.5;
  const stage = document.getElementById("stage");
  const LAYOUT = await (await fetch("assets/layout.json")).json();
  const A = (n) => `assets/${n}`;
  const CUES = [];
  const cue = (t, type, extra = {}) => CUES.push({ t: +t.toFixed(4), type, ...extra });

  /* ------------------------------------------------------------ math -- */
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, u) => a + (b - a) * u;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const E = {
    lin: (x) => x,
    oCub: (x) => 1 - Math.pow(1 - x, 3),
    iCub: (x) => x * x * x,
    ioCub: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    oQuart: (x) => 1 - Math.pow(1 - x, 4),
    oExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
    iExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
    ioExpo: (x) =>
      x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2,
    ioQuint: (x) => (x < 0.5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2),
    ioSine: (x) => -(Math.cos(Math.PI * x) - 1) / 2,
    oBack: (x) => {
      const c1 = 1.5, c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    },
  };
  /** Keyframes: [[t0, v0], [t1, v1, ease], ...]; values are numbers or arrays. */
  function kf(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e] = keys[i];
      if (t <= t1) {
        const [t0, v0] = keys[i - 1];
        const f = typeof e === "function" ? e : E[e || "ioCub"];
        const u = f(t1 === t0 ? 1 : (t - t0) / (t1 - t0));
        return Array.isArray(v0) ? v0.map((a, j) => lerp(a, v1[j], u)) : lerp(v0, v1, u);
      }
    }
    return keys[keys.length - 1][1];
  }
  const camCss = ([x, y, z, rx, ry, rz, s]) =>
    `translate3d(${x}px,${y}px,${z}px) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${s})`;
  /** Camera from separate tracks: position [x,y,z,s] and rotation [rx,ry,rz]. */
  const cam2 = (t, posKeys, rotKeys) => {
    const [x, y, z, s] = kf(t, posKeys);
    const [rx, ry, rz] = kf(t, rotKeys);
    return [x, y, z, rx, ry, rz, s];
  };
  /**
   * Apply a camera pose. Chromium rasterises anything under a perspective at
   * device scale only, so zooming in would magnify a soft raster. When the
   * pose is flat (no rotation, no depth) use a plain 2D transform and drop
   * the parent's perspective: the layer is then rasterised at full zoom.
   */
  function applyCam(el, c, world) {
    const [x, y, z, rx, ry, rz, s] = c;
    const flat = Math.abs(rx) < 1e-3 && Math.abs(ry) < 1e-3 && Math.abs(rz) < 1e-3 && Math.abs(z) < 1e-2;
    el.style.transform = flat ? `translate(${x}px,${y}px) scale(${s})` : camCss(c);
    if (world) world.style.perspective = flat ? "none" : "";
  }
  /** Map a browser-space point to the stage for an un-rotated camera. */
  const toStage = ([x, y, , , , , s], bx, by) => [960 + x + s * (bx - 720), 540 + y + s * (by - 472)];

  /* ------------------------------------------------------------- dom -- */
  function h(tag, cls, parent, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  const css = (e, o) => Object.assign(e.style, o);
  const show = (e, op) => {
    e.style.opacity = op;
    e.style.visibility = op <= 0.001 ? "hidden" : "visible";
  };
  /** Wrap words (and optionally characters) in spans, preserving <em>. */
  function split(el, mode = "word") {
    const out = [];
    const walk = (node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType === 3) {
          const parts = mode === "char" ? [...child.textContent] : child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          for (const part of parts) {
            if (!part) continue;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); continue; }
            const s = h("span", "w", null, null);
            s.textContent = part;
            frag.appendChild(s);
            out.push(s);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
      }
    };
    walk(el);
    return out;
  }
  /** Blur-rise reveal used across the film (the site's own `rise` motion). */
  function rise(span, t, start, { dur = 1.0, dist = 0.42, blur = 14, unit = "em" } = {}) {
    const u = E.oExpo(prog(t, start, start + dur));
    const o = E.oCub(prog(t, start, start + dur * 0.55));
    span.style.opacity = o;
    span.style.transform = `translate3d(0,${(1 - u) * dist}${unit},0)`;
    span.style.filter = u > 0.995 ? "none" : `blur(${(1 - u) * blur}px)`;
  }

  const ICON = {
    lock: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="10" height="7" rx="1.6"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    cursor: '<svg viewBox="0 0 28 28"><path d="M5 3v19.2l4.9-4.6 3.5 7.6 3.1-1.4-3.4-7.4h6.6z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>',
  };

  /* ------------------------------------------------------- components -- */
  const chromeHTML = (path) =>
    `<div class="lights"><i></i><i></i><i></i></div>` +
    `<div class="url">${ICON.lock}<span>shrey.online<span class="path">${path}</span></span></div>` +
    `<div class="tools"><i></i><i></i></div>`;

  /** A browser window showing full-page captures that can be scrolled. */
  function makeBrowser(parent, pages, { path = "", light = false } = {}) {
    const el = h("div", "browser", parent);
    const vp = h("div", "viewport", el);
    const layers = {};
    for (const key of pages) {
      const [name, theme] = key.split("-");
      const pg = h("div", "pg", vp);
      // The capture is shown as 1792 px bands (scripts/slice.py) and only the
      // bands inside the viewport are attached: a whole 2x page is too large
      // for Chromium's raster budget at 4K and frames would drop tiles.
      const img = h("div", "full", pg);
      const dsf = LAYOUT.dsf, H = Math.round(LAYOUT.pages[key].scrollHeight * dsf);
      const band = 1792 / dsf, strips = [];
      for (let i = 0, y = 0; y < H; i++, y += 1792) {
        const s = h("img", "", img);
        s.src = A(`strips/${key}-${i}.jpg`);
        css(s, { top: `${i * band}px`, height: `${Math.min(H, y + 1792 + 16) / dsf - i * band}px`, display: "none" });
        strips.push({ s, top: i * band, bot: (i + 1) * band });
      }
      const hdr = h("img", "hdr", pg);
      hdr.src = A(`header-${name}-${theme}.png`);
      layers[key] = { pg, img, hdr, strips };
    }
    const chrome = h("div", "chrome", el, chromeHTML(path));
    const chromeLight = light ? h("div", "chrome light", el, chromeHTML(path)) : null;
    return {
      el, vp, chrome, chromeLight, layers,
      page(key, scroll = 0, op = 1) {
        const l = layers[key];
        show(l.pg, op);
        if (op <= 0) return;
        l.img.style.transform = `translate3d(0,${-scroll}px,0)`;
        for (const st of l.strips) st.s.style.display = st.bot > scroll - 4 && st.top < scroll + 904 ? "" : "none";
        l.hdr.style.opacity = 1; // solid header always on top: no doubling while scrolling
      },
    };
  }

  function makeCursor(parent) {
    const el = h("div", "cursor", parent, ICON.cursor);
    const ring = h("div", "ripple", parent);
    return {
      set(x, y, { op = 1, scale = 1, press = 0 } = {}) {
        show(el, op);
        el.style.transform = `translate3d(${x - 6}px,${y - 4}px,0) scale(${scale * (1 - press * 0.16)})`;
      },
      ripple(x, y, u, scale = 1) {
        show(ring, u > 0 && u < 1 ? (1 - u) * 0.95 : 0);
        ring.style.transform = `translate3d(${x}px,${y}px,0) scale(${(0.25 + E.oCub(u) * 1.2) * scale})`;
      },
    };
  }

  /* ------------------------------------------------------ scene graph -- */
  const scenes = [];
  function scene(name, t0, t1, build) {
    const root = h("div", "layer", stage);
    root.dataset.scene = name;
    const s = { name, t0, t1, root };
    s.update = build(root, s) || (() => {});
    scenes.push(s);
    return s;
  }

  /* =================================================== BACKDROP (all) == */
  scene("backdrop", 0, DURATION + 1, (root) => {
    const dots = h("div", "dots", root);
    const g1 = h("div", "glow", root);
    const g2 = h("div", "glow", root);
    css(g1, { width: "1500px", height: "1500px" });
    css(g2, { width: "1100px", height: "1100px" });
    return (t) => {
      css(g1, { transform: `translate3d(${1050 + Math.sin(t * 0.21) * 120}px,${-760 + Math.cos(t * 0.17) * 90}px,0)` });
      css(g2, { transform: `translate3d(${-520 + Math.cos(t * 0.13) * 140}px,${380 + Math.sin(t * 0.19) * 80}px,0)`, opacity: 0.55 });
      dots.style.opacity = kf(t, [[0, 0], [6, 0], [7.5, 0.35], [50, 0.35], [53, 0.6]]);
      dots.style.transform = `translate3d(${(-t * 6) % 34}px,${(-t * 3) % 34}px,0)`;
    };
  });

  /* ========================================= 1 · HERO  (0 → 13.45 s) == */
  const HERO = { lineStarts: [1.875, 2.5, 3.125, 3.75], exit: 12.5 };
  scene("hero", 0, 13.45, (root) => {
    const world = h("div", "layer persp", root);
    const B = makeBrowser(world, ["home-dark"], { path: "/" });
    const live = h("div", "browser", world); // same frame as browser, holds live type
    css(live, { background: "transparent", boxShadow: "none", overflow: "visible" });
    const vpLive = h("div", "viewport", live);
    css(vpLive, { background: "transparent", overflow: "visible" });

    const lay = LAYOUT.pages["home-dark"];
    const f = lay.h1Font;
    const h1Box = lay.h1[0];
    // Eyebrow, exactly as the site sets it (mono 11px, .14em, muted-subtle).
    const eb = h("div", "vp-abs", vpLive);
    css(eb, { left: "148px", top: `${h1Box.y - 40 - 13.75}px`, height: "13.75px", display: "flex", alignItems: "center", gap: "12px",
      font: "400 11px/13.75px var(--mono)", letterSpacing: ".14em", textTransform: "uppercase", color: "#8c877e", whiteSpace: "nowrap" });
    const ebDot = h("span", "", eb);
    css(ebDot, { width: "6px", height: "6px", borderRadius: "50%", background: "var(--copper)", display: "inline-block" });
    const ebText = h("span", "", eb);
    const ebCaret = h("span", "", eb);
    css(ebCaret, { width: "7px", height: "12px", background: "var(--copper)", display: "inline-block", marginLeft: "-8px" });
    const EB = "Rust, Backend & Solana Developer";

    // Headline, set at the exact metrics of the site's <h1>.
    const hl = h("div", "vp-abs", vpLive,
      "I build software<br>to understand<br>how systems work<br><em>under the surface.</em>");
    css(hl, { left: `${h1Box.x}px`, top: `${h1Box.y}px`, width: `${h1Box.w + 40}px`, font: `400 ${f.size}px/${f.lineHeight} var(--serif)`,
      letterSpacing: f.letterSpacing, color: "var(--ink-fg)", whiteSpace: "nowrap" });
    hl.querySelector("em").style.color = "var(--copper)";
    const words = split(hl);
    const lineOf = [0, 0, 0, 1, 1, 2, 2, 2, 3, 3, 3];
    const emWords = words.slice(8);
    // Light sweep across the copper line.
    for (const w of emWords) {
      css(w, { backgroundImage: "linear-gradient(100deg, transparent 0%, rgba(255,226,200,0) 40%, rgba(255,226,200,.95) 50%, rgba(255,226,200,0) 60%, transparent 100%)",
        backgroundSize: "900px 100%", backgroundRepeat: "no-repeat", webkitBackgroundClip: "text", backgroundClip: "text" });
    }

    const letter = [h("div", "letterbox", root), h("div", "letterbox", root)];
    css(letter[0], { top: 0 });
    css(letter[1], { bottom: 0 });

    words.forEach((w, i) => {
      const ln = lineOf[i];
      const idx = words.slice(0, i).filter((_, j) => lineOf[j] === ln).length;
      w._start = HERO.lineStarts[ln] + idx * (ln === 3 ? 0.14 : 0.11);
      cue(w._start, ln === 3 ? "word-em" : "word", { i });
    });
    cue(0.35, "dot");
    for (let i = 0; i < EB.length; i += 2) cue(0.55 + (i / EB.length) * 1.0, "tick", { soft: 1 });
    cue(3.75, "impact", { size: 0.8 });
    cue(4.9, "riser", { len: 2.4 });
    cue(7.3, "settle");
    cue(12.15, "whoosh", { len: 1.2 });
    cue(12.62, "impact", { size: 1.0 });

    const cam = (t) =>
      cam2(t, [
        // tight on the eyebrow → first line → whole headline, then pull back
        [0, [1126, 614, 0, 2.6]],
        [1.5, [1083, 591, 0, 2.5], "ioSine"],
        [2.45, [519, 251, 0, 1.9], "ioCub"],
        [4.45, [246, -30, 0, 1.22], "ioCub"],
        [5.0, [259, -32, 0, 1.28], "oCub"],
        [7.4, [0, 18, 0, 0.88], "ioQuint"],
        [12.45, [24, 6, 0, 0.9], "ioSine"],
        [13.45, [0, 0, 1350, 0.9], "iExpo"],
      ], [
        [6.0, [0, 0, 0]],
        [7.7, [5, -9, 0], "ioCub"],
        [12.45, [3, -4, 0], "ioSine"],
        [13.45, [0, 0, 0], "iExpo"],
      ]);

    return (t) => {
      const c = cam(t);
      applyCam(B.el, c, world);
      applyCam(live, c);
      const pageOp = E.ioCub(prog(t, 5.0, 5.9));
      const exitBlur = E.iCub(prog(t, 12.7, 13.45)) * 22;
      show(B.el, pageOp * (1 - E.iCub(prog(t, 12.95, 13.45))));
      B.el.style.filter = exitBlur > 0.1 ? `blur(${exitBlur}px)` : "none";
      const scroll = kf(t, [[7.6, 0], [9.5, 560, "ioCub"], [10.1, 560], [12.5, 1220, "ioCub"]]);
      B.page("home-dark", scroll);

      // Live type layer.
      show(live, 1 - prog(t, 5.9, 6.3));
      show(ebDot, E.oBack(prog(t, 0.3, 0.6)));
      ebDot.style.transform = `scale(${E.oBack(prog(t, 0.3, 0.6))})`;
      const n = Math.round(prog(t, 0.55, 1.55) * EB.length);
      ebText.textContent = EB.slice(0, n);
      ebCaret.style.marginLeft = n ? "-8px" : "0";
      show(ebCaret, t < 0.5 || t > 2.3 ? 0 : (t > 1.55 ? (Math.floor(t / 0.3) % 2 ? 1 : 0) : 1));
      for (const w of words) rise(w, t, w._start, { dur: 1.05, dist: 0.38, blur: 16 });
      const sweep = kf(t, [[4.55, -500], [5.7, 1300, "ioCub"]]);
      for (const w of emWords) w.style.backgroundPosition = `${sweep - w.offsetLeft - 450}px 0`;

      const lb = E.ioCub(prog(t, 5.1, 6.7));
      letter[0].style.transform = `translateY(${-lb * 140}px)`;
      letter[1].style.transform = `translateY(${lb * 140}px)`;
    };
  });

  /* ============================================= chapter title cards == */
  function chapter(name, t0, t1, num, label, lines, sub) {
    cue(t0 + 0.1, "impact", { size: 0.7 });
    cue(t0 + 0.12, "chapter");
    cue(t1 - 0.55, "whoosh", { len: 0.7 });
    return scene(name, t0, t1, (root) => {
      const ch = h("div", "ch", root);
      const bg = h("div", "bg", ch);
      const glow = h("div", "glow", ch);
      css(glow, { width: "1600px", height: "1600px", left: "-300px", top: "-260px" });
      const content = h("div", "content", ch);
      const eb = h("div", "eyebrow", content, `<span class="num">${num}</span><span class="rule"></span><span class="label">${label}</span>`);
      const rule = eb.querySelector(".rule");
      const lab = eb.querySelector(".label");
      const num_ = eb.querySelector(".num");
      const h2 = h("h2", "", content, lines.map((l) => `<span class="line"><span class="in">${l}</span></span>`).join(""));
      const ins = [...h2.querySelectorAll(".in")];
      const subEl = sub ? h("div", "sub", content, sub) : null;
      const dur = t1 - t0;
      return (t) => {
        const lt = t - t0;
        show(bg, kf(lt, [[0, 0], [0.22, 1, "oCub"], [dur - 0.4, 1], [dur, 0, "ioCub"]]));
        show(glow, kf(lt, [[0, 0], [0.5, 0.9], [dur - 0.4, 1], [dur, 0]]));
        glow.style.transform = `translate3d(${lt * 30}px,0,0) scale(${1 + lt * 0.05})`;
        const out = E.iExpo(prog(lt, dur - 0.62, dur - 0.18));
        num_.style.opacity = E.oCub(prog(lt, 0.05, 0.4)) * (1 - out);
        rule.style.transform = `scaleX(${E.oExpo(prog(lt, 0.1, 0.9)) * (1 - out)})`;
        lab.style.opacity = E.oCub(prog(lt, 0.3, 0.7)) * (1 - out);
        lab.style.letterSpacing = `${0.5 - 0.18 * E.oExpo(prog(lt, 0.3, 1.2))}em`;
        ins.forEach((el, i) => {
          const a = 0.26 + i * 0.1;
          const uIn = E.oExpo(prog(lt, a, a + 1.0));
          const uOut = E.iExpo(prog(lt, dur - 0.62 + i * 0.05, dur - 0.22 + i * 0.05));
          el.style.transform = `translate3d(0,${(1 - uIn) * 140 - uOut * 140}%,0)`;
        });
        if (subEl) {
          subEl.style.opacity = E.oCub(prog(lt, 0.5, 0.9)) * (1 - out);
          subEl.style.transform = `translate3d(0,${(1 - E.oExpo(prog(lt, 0.5, 1.2))) * 18}px,0)`;
        }
        content.style.transform = `translateY(-50%) scale(${1 + lt * 0.012})`;
      };
    });
  }

  /* ========================================= 2 · WORK  (13.9 → 21.4) == */
  const PROJECTS = [
    ["Lemon", "Solana · Rust"],
    ["Solana On-Chain Programs", "Solana · Anchor"],
    ["Wiki Backend", "Backend · PostgreSQL"],
    ["Solana Token Launchpad", "Solana · TypeScript"],
    ["Endroite", "Systems · Node.js"],
  ];
  scene("work", 13.9, 21.4, (root) => {
    const ghost = h("div", "ghost", root, "Selected work — Selected work —");
    css(ghost, { top: "300px" });
    const world = h("div", "layer persp", root);
    const lay = LAYOUT.pages["projects-dark"];
    const S = 1.12, GAP = 150;
    let x = 0;
    const cards = lay.cards.map((r, i) => {
      // Scale baked into layout (not the 3D transform) so it rasterises sharp.
      const d = h("div", "", world);
      css(d, { position: "absolute", left: "50%", top: "50%", width: `${r.w * S}px`, height: `${r.h * S}px`, marginLeft: `${(-r.w * S) / 2}px`, marginTop: `${(-r.h * S) / 2}px`,
        backgroundImage: `url(${A(`cards/card-${i}.jpg`)})`, backgroundSize: "100% 100%", backgroundRepeat: "no-repeat" });
      const c = x + r.w / 2;
      x += r.w + GAP;
      return { d, r, c };
    });
    const label = h("div", "figlabel", root);
    const label2 = h("div", "figlabel", root);
    const stops = cards.map((c) => c.c);
    const moveT = (i) => 14.95 + i * 1.25;
    for (let i = 0; i < 4; i++) cue(moveT(i), "swish", { len: 0.9 });
    return (t) => {
      // Camera truck with a short dwell on each project.
      let camX = stops[0];
      for (let i = 0; i < 4; i++) camX += (stops[i + 1] - stops[i]) * E.ioQuint(prog(t, moveT(i), moveT(i) + 0.95));
      camX += (t - 14) * 18;
      const exit = E.iExpo(prog(t, 20.85, 21.4));
      cards.forEach(({ d, c }, i) => {
        const dx = (c - camX) * S - exit * 900;
        const enter = E.oExpo(prog(t, 13.95 + i * 0.07, 15.0 + i * 0.07));
        const rotY = clamp(-dx / 900 * 26, -34, 34);
        const z = -Math.abs(dx) * 0.42 - (1 - enter) * 1400 + exit * 500;
        const y = 28 + (1 - enter) * 160;
        const blur = clamp(Math.abs(dx) / 210 - 0.6, 0, 9) + exit * 12;
        const bright = 1 - clamp(Math.abs(dx) / 1500, 0, 0.6);
        d.style.transform = `translate3d(${dx}px,${y}px,${z}px) rotateX(3deg) rotateY(${rotY}deg)`;
        d.style.filter = `blur(${blur.toFixed(2)}px) brightness(${bright.toFixed(3)})`;
        show(d, enter * (1 - exit) * (Math.abs(dx) > 2600 ? 0 : 1));
      });
      ghost.style.transform = `translate3d(${200 - camX * 0.28}px,0,0)`;
      ghost.style.opacity = E.oCub(prog(t, 14, 15)) * (1 - exit);
      // Figure label for the project nearest the centre.
      let k = 0;
      for (let i = 0; i < stops.length; i++) if (Math.abs(stops[i] - camX) < Math.abs(stops[k] - camX)) k = i;
      const r = cards[k].r;
      const near = 1 - clamp(Math.abs(stops[k] - camX) / 260);
      label.innerHTML = `<b>0${k + 1}</b> &nbsp;/&nbsp; 05`;
      label2.innerHTML = PROJECTS[k][1];
      const top = 540 + 28 - (r.h * S) / 2 - 44;
      css(label, { left: `${960 - (r.w * S) / 2}px`, top: `${top}px` });
      css(label2, { right: `${960 - (r.w * S) / 2}px`, top: `${top}px` });
      const lo = E.oCub(near) * E.oCub(prog(t, 14.6, 15.1)) * (1 - exit);
      show(label, lo);
      show(label2, lo);
      label.style.transform = label2.style.transform = `translate3d(0,${(1 - near) * 10}px,0)`;
    };
  });

  /* ===================================== 3 · SURFACE (22.8 → 31.35) == */
  const ST = [25.94, 26.56, 27.19, 27.81]; // stage clicks, on the beat grid
  scene("surface", 22.8, 31.35, (root) => {
    const world = h("div", "layer persp", root);
    const B = makeBrowser(world, ["lemon-dark"], { path: "/projects/lemon" });
    const secY = LAYOUT.pages["lemon-dark"].architecture[0].y;
    const dia = h("div", "vp-abs", B.vp);
    css(dia, { width: "1440px" });
    const stages = [0, 1, 2, 3].map((i) => {
      const im = h("img", "vp-abs", dia);
      im.src = A(`diagram-dark-${i}.jpg`);
      css(im, { width: "1440px", height: "auto" });
      return im;
    });
    const NODES = [[424.5, 230], [635, 229.5], [844.5, 232], [1025.5, 230]];
    const PATHS = [
      [[[499, 230], [550, 230]]],
      [[[720, 205], [770, 195]], [[720, 262], [770, 270]]],
      [[[919, 195], [962, 222]], [[919, 270], [962, 240]]],
    ];
    const pulses = [0, 1].map(() => {
      const p = h("div", "vp-abs", B.vp);
      css(p, { width: "12px", height: "12px", margin: "-6px 0 0 -6px", borderRadius: "50%", background: "#ffd2b0",
        boxShadow: "0 0 10px 3px rgba(223,148,103,.95), 0 0 34px 10px rgba(223,148,103,.45)" });
      return p;
    });
    const cur = makeCursor(B.vp);

    const decisions = h("div", "decisions", root,
      `<div class="eyebrow"><span class="num">Lemon</span><span class="rule"></span><span class="label">Key decisions</span></div>` +
      [["01", "Async update handling <em>with Tokio.</em>"], ["02", "Simulate every transaction <em>before signing.</em>"], ["03", "Parser and signer, <em>kept apart.</em>"]]
        .map(([n, txt]) => `<div class="row"><span class="n">${n}</span><span class="t"><span class="in" style="display:inline-block">${txt}</span></span></div>`).join(""));
    const rows = [...decisions.querySelectorAll(".row .in")];
    const nums = [...decisions.querySelectorAll(".row .n")];
    const deb = decisions.querySelector(".eyebrow");
    const dRule = deb.querySelector(".rule");

    ST.forEach((s) => cue(s, "click"));
    [1, 2, 3].forEach((i) => cue(ST[i] - 0.42, "pulse", { len: 0.4 }));
    cue(22.9, "settle");
    cue(24.65, "zoom", { len: 1.0 });
    [28.75, 29.05, 29.35].forEach((s) => cue(s, "word-em"));
    cue(30.75, "whoosh", { len: 0.7 });

    const zoomS = 1.85;
    const scrollTo = 470;
    const focus = (t) => kf(t, [[25.4, 725], [ST[0], NODES[0][0]], [ST[1], NODES[1][0]], [ST[2], NODES[2][0]], [ST[3], NODES[3][0]], [28.6, 725]]);
    return (t) => {
      const scroll = kf(t, [[23.6, 0], [24.85, scrollTo, "ioCub"]]);
      const fx = focus(t);
      const zx = -zoomS * (725 - 720) - zoomS * (fx - 725) * 0.28;
      const zy = -zoomS * (44 + secY - scrollTo + 230 - 472);
      const c = cam2(t, [
        [22.8, [0, 420, -300, 0.86]],
        [23.75, [0, 10, 0, 0.88], "oExpo"],
        [24.65, [0, 10, 0, 0.88]],
        [25.6, [zx, zy, 0, zoomS], "ioQuint"],
        [28.3, [zx, zy, 0, zoomS + 0.08], "lin"],
        [29.0, [zx * 0.6, zy - 40, -250, zoomS + 0.1], "oCub"],
      ], [
        [22.8, [22, -6, 0]],
        [23.75, [4, -6, 0], "oExpo"],
        [24.6, [0, 0, 0], "ioCub"],
      ]);
      // During the zoomed section keep tracking the pan target live.
      if (t > 25.6 && t < 28.3) { c[0] = zx; c[1] = zy; }
      applyCam(B.el, c, world);
      show(B.el, E.oCub(prog(t, 22.8, 23.3)) * (1 - E.iCub(prog(t, 30.9, 31.35))));
      const dim = E.ioCub(prog(t, 28.35, 29.0));
      B.el.style.filter = dim > 0.001 ? `blur(${dim * 16}px) brightness(${1 - dim * 0.72})` : "none";
      B.page("lemon-dark", scroll);

      // High-resolution diagram, stage switching.
      dia.style.transform = `translate3d(0,${secY - scroll}px,0)`;
      let cur_ = 1;
      ST.forEach((s, i) => { if (t >= s) cur_ = i; });
      stages.forEach((im, i) => {
        let o = i === cur_ ? 1 : 0;
        const lastSwitch = ST.filter((s) => t >= s).pop();
        if (lastSwitch !== undefined) {
          const u = prog(t, lastSwitch, lastSwitch + 0.12);
          const prevIdx = ST.indexOf(lastSwitch) === 0 ? 1 : ST.indexOf(lastSwitch) - 1;
          if (i === prevIdx && u < 1) o = 1 - u;
          if (i === cur_) o = u;
        }
        show(im, o);
      });
      // Signal pulses travelling along the connectors.
      const yOff = secY - scroll;
      pulses.forEach((p) => show(p, 0));
      for (let i = 1; i <= 3; i++) {
        const u = prog(t, ST[i] - 0.42, ST[i] - 0.04);
        if (u <= 0 || u >= 1) continue;
        PATHS[i - 1].forEach(([a, b], j) => {
          const e = E.ioCub(u);
          const px = lerp(a[0], b[0], e), py = lerp(a[1], b[1], e) + yOff;
          pulses[j].style.transform = `translate3d(${px}px,${py}px,0)`;
          show(pulses[j], Math.sin(u * Math.PI));
        });
      }
      // Cursor tapping each stage.
      const nodePt = (i) => [NODES[i][0] + 16, NODES[i][1] + yOff + 18];
      const keys = [[25.35, [980, 760]], [ST[0] - 0.08, nodePt(0), "ioCub"]];
      for (let i = 1; i < 4; i++) keys.push([ST[i] - 0.5, nodePt(i - 1)], [ST[i] - 0.08, nodePt(i), "ioCub"]);
      keys.push([28.4, nodePt(3)], [28.9, [nodePt(3)[0] + 160, nodePt(3)[1] + 220], "iCub"]);
      const [cx, cy] = kf(t, keys);
      let press = 0, rip = -1, ripAt = null;
      ST.forEach((s, i) => {
        press = Math.max(press, 1 - clamp(Math.abs(t - s) / 0.09));
        if (t >= s && t < s + 0.5) { rip = (t - s) / 0.5; ripAt = nodePt(i); }
      });
      const s = c[6];
      cur.set(cx, cy, { op: E.oCub(prog(t, 25.3, 25.55)) * (1 - prog(t, 28.5, 28.85)), scale: 1 / s, press });
      cur.ripple(ripAt ? ripAt[0] - 16 : 0, ripAt ? ripAt[1] - 18 : 0, rip, 1 / s);

      // Key decisions, typographic.
      show(decisions, t > 28.5 ? 1 : 0);
      const dOut = E.iExpo(prog(t, 30.75, 31.25));
      deb.style.opacity = E.oCub(prog(t, 28.6, 29.0)) * (1 - dOut);
      dRule.style.transform = `scaleX(${E.oExpo(prog(t, 28.6, 29.4))})`;
      rows.forEach((r, i) => {
        const a = 28.75 + i * 0.3;
        const u = E.oExpo(prog(t, a, a + 1.0));
        const uo = E.iExpo(prog(t, 30.75 + i * 0.05, 31.2 + i * 0.05));
        r.style.transform = `translate3d(0,${(1 - u) * 135 - uo * 135}%,0)`;
        nums[i].style.opacity = E.oCub(prog(t, a + 0.1, a + 0.5)) * (1 - uo);
      });
    };
  });

  /* ===================================== 4 · STACK  (32.85 → 37.65) == */
  const GROUPS = [
    ["Systems and Rust", "Writing command-line tools, async workers, and network services in Rust.", ["Rust", "Tokio", "Serde", "Cargo", "Linux"]],
    ["Backend development", "Building HTTP APIs, WebSocket servers, and relational schemas.", ["PostgreSQL", "SQLx", "Node.js", "WebSockets", "REST APIs"]],
    ["Solana and smart contracts", "Writing on-chain programs, token vaults, and client transaction builders.", ["Solana", "Anchor", "SPL Token", "PDAs & CPI", "web3.js"]],
    ["Frontend and developer tools", "Creating web interfaces for developer tools and on-chain apps.", ["TypeScript", "React", "Next.js", "Tailwind CSS", "Git"]],
  ];
  scene("stack", 32.85, 37.65, (root) => {
    const ghost = h("div", "ghost", root, "Rust · Tokio · Solana · Anchor · PostgreSQL · TypeScript · Rust · Tokio · Solana ·");
    css(ghost, { top: "330px", fontSize: "300px" });
    const world = h("div", "layer persp", root);
    const top = h("div", "eyebrow", root, `<span class="num">20</span><span class="rule"></span><span class="label">Tools · four disciplines</span>`);
    css(top, { position: "absolute", left: "140px", top: "190px" });
    const grid = h("div", "capgrid", world);
    css(grid, { marginTop: "-205px" });
    const cols = GROUPS.map(([title, desc, tags], i) => {
      const col = h("div", "capcol", grid,
        `<div class="topline"></div><span class="n">0${i + 1}</span><div><h3>${title}</h3><p>${desc}</p></div><ul>${tags.map((x) => `<li class="tag">${x}</li>`).join("")}</ul>`);
      return { col, line: col.querySelector(".topline"), tagEls: [...col.querySelectorAll(".tag")], inner: [...col.children].slice(1) };
    });
    const HL = [34.375, 35.0, 35.625, 36.25];
    HL.forEach((s) => cue(s, "pluck"));
    cols.forEach((c, i) => c.tagEls.forEach((_, j) => j % 2 === 0 && cue(33.45 + i * 0.14 + j * 0.05, "tick", { soft: 1 })));
    cue(37.15, "whoosh", { len: 0.6 });
    return (t) => {
      const c = kf(t, [
        [32.85, [0, 160, -700, 32, 0, 0, 0.94]],
        [34.1, [0, 0, 0, 9, 0, 0, 1], "oExpo"],
        [37.1, [0, -16, 80, 4, -2, 0, 1.0], "ioSine"],
        [37.65, [0, -80, 700, 0, 0, 0, 1.0], "iExpo"],
      ]);
      grid.style.transform = camCss(c);
      const ex = E.iCub(prog(t, 37.2, 37.65));
      grid.style.filter = ex > 0.01 ? `blur(${ex * 18}px)` : "none";
      show(grid, E.oCub(prog(t, 32.9, 33.4)) * (1 - ex));
      ghost.style.transform = `translate3d(${-(t - 32.85) * 150}px,0,0)`;
      ghost.style.opacity = E.oCub(prog(t, 33, 34)) * (1 - ex);
      show(top, E.oCub(prog(t, 33.6, 34.1)) * (1 - ex));
      top.querySelector(".rule").style.transform = `scaleX(${E.oExpo(prog(t, 33.6, 34.4))})`;
      cols.forEach((cl, i) => {
        const a = 33.05 + i * 0.14;
        cl.inner.forEach((el, j) => {
          if (el.tagName === "UL") return;
          rise(el, t, a + j * 0.06, { dur: 1.0, dist: 26, blur: 10, unit: "px" });
        });
        cl.tagEls.forEach((tg, j) => {
          const s0 = a + 0.4 + j * 0.05;
          const u = E.oBack(prog(t, s0, s0 + 0.5));
          tg.style.opacity = E.oCub(prog(t, s0, s0 + 0.25));
          tg.style.transform = `scale(${0.6 + 0.4 * u})`;
        });
        const lu = E.oExpo(prog(t, HL[i], HL[i] + 0.6));
        cl.line.style.transform = `scaleX(${lu})`;
        cl.line.style.opacity = lu > 0 ? 1 - 0.55 * prog(t, HL[i] + 0.6, HL[i] + 1.2) : 0;
        const hot = Math.max(0, 1 - Math.abs(t - HL[i] - 0.3) / 0.6);
        cl.col.style.background = `color-mix(in oklab, #151411, #2a1f17 ${(hot * 60).toFixed(1)}%)`;
        cl.tagEls.forEach((tg) => {
          tg.style.borderColor = hot > 0.05 ? `color-mix(in oklab, #26241f, #df9467 ${(hot * 70).toFixed(1)}%)` : "";
          tg.style.color = hot > 0.05 ? `color-mix(in oklab, #a39e94, #ede9e1 ${(hot * 100).toFixed(1)}%)` : "";
        });
      });
    };
  });

  /* ================================== 5 · EXPLORE (39.1 → 46.35) ====== */
  const FLIP = 43.75; // theme toggle click, on the downbeat
  scene("explore", 39.1, 46.35, (root) => {
    const paper = h("div", "paper-bg", root);
    const pg1 = h("div", "glow", paper);
    css(pg1, { width: "1500px", height: "1500px", left: "900px", top: "-700px" });
    h("div", "dots", paper).style.opacity = 0.3;
    const world = h("div", "layer persp", root);
    const B = makeBrowser(world, ["home-dark", "home-light"], { path: "/", light: true });
    // Command palette frames (viewport captures) above the page layers.
    const N = LAYOUT.paletteFrames;
    const pal = [...Array(N)].map((_, i) => {
      const im = h("img", "vp-abs", B.vp);
      im.src = A(`palette-dark-${i}.jpg`);
      css(im, { width: "1440px", height: "900px" });
      return im;
    });
    const cur = makeCursor(B.vp);
    const keys = h("div", "keys", root, `<div class="key">⌘</div><div class="key k">K</div>`);
    const [k1, k2] = keys.children;
    const caption = h("div", "cap-paper", root,
      `<div class="eyebrow"><span class="num">04</span><span class="rule"></span><span class="label">Light &amp; dark, by design</span></div>` +
      `<h2 style="margin-top:40px"><span class="line" style="display:block;overflow:hidden;padding-bottom:.1em"><span class="in" style="display:block">Ink &amp;</span></span>` +
      `<span class="line" style="display:block;overflow:hidden;padding-bottom:.24em;margin-top:-.2em"><span class="in" style="display:block"><em>Paper.</em></span></span></h2>`);
    css(caption, { left: "150px", top: "300px" });
    const capIns = [...caption.querySelectorAll(".in")];
    const capRule = caption.querySelector(".rule");
    const capEb = caption.querySelector(".eyebrow");

    const typeT = (k) => 40.9 + k * 0.13;
    cue(39.84, "key");
    cue(40.0, "key", { strong: 1 });
    cue(40.02, "impact", { size: 0.45 });
    for (let k = 1; k <= 6; k++) cue(typeT(k), "type");
    cue(42.0, "tick");
    cue(FLIP, "click", { strong: 1 });
    cue(FLIP + 0.02, "flip", { len: 1.1 });
    cue(44.95, "settle");

    const toggle = LAYOUT.pages["home-dark"].themeToggle[0];
    const tgX = toggle.x + toggle.w / 2, tgY = toggle.y + toggle.h / 2;
    return (t) => {
      const zoomS = 1.42;
      const c = cam2(t, [
        [39.1, [0, 300, -450, 0.84]],
        [39.85, [0, 10, 0, 0.88], "oExpo"],
        [40.1, [0, 10, 0, 0.88]],
        [40.95, [0, -zoomS * (384 - 472), 0, zoomS], "ioQuint"],
        [42.35, [0, -zoomS * (384 - 472) - 10, 0, zoomS + 0.04], "lin"],
        [43.15, [0, 0, 0, 0.9], "ioQuint"],
        [44.85, [0, 0, 0, 0.9]],
        [45.75, [300, 30, 0, 0.72], "ioCub"],
        [46.35, [520, 30, -500, 0.72], "iCub"],
      ], [
        [39.1, [16, -8, 0]],
        [39.85, [4, -6, 0], "oExpo"],
        [40.1, [4, -6, 0]],
        [40.55, [0, 0, 0], "ioCub"],
        [44.85, [0, 0, 0]],
        [45.75, [3, -14, 0], "ioCub"],
        [46.35, [4, -18, 0], "iCub"],
      ]);
      applyCam(B.el, c, world);
      const out = E.iCub(prog(t, 45.95, 46.35));
      show(B.el, E.oCub(prog(t, 39.1, 39.5)) * (1 - out));
      B.el.classList.toggle("on-paper", t > FLIP + 0.5);
      B.page("home-dark", 0);
      // Theme flip: circular reveal from the toggle, like the site's View Transition.
      const r = kf(t, [[FLIP, 0], [FLIP + 0.85, 1750, "ioCub"]]);
      const lightOn = t >= FLIP;
      B.page("home-light", 0, lightOn ? 1 : 0);
      B.layers["home-light"].pg.style.clipPath = `circle(${r}px at ${tgX}px ${tgY}px)`;
      B.chromeLight.style.clipPath = `circle(${r}px at ${tgX}px ${tgY + 44}px)`;
      show(B.chromeLight, lightOn ? 1 : 0);
      const [sx, sy] = toStage([0, 0, 0, 0, 0, 0, 0.9], tgX, tgY + 44);
      const pr = kf(t, [[FLIP + 0.08, 0], [FLIP + 1.05, 2400, "ioCub"]]);
      paper.style.clipPath = `circle(${pr}px at ${sx}px ${sy}px)`;
      show(paper, t > FLIP + 0.08 ? 1 : 0);

      // Command palette.
      const open = prog(t, 40.0, 40.16) * (1 - prog(t, 42.45, 42.6));
      let frame = 0;
      for (let k = 1; k <= 6; k++) if (t >= typeT(k)) frame = k;
      if (t >= 42.0) frame = 7;
      pal.forEach((im, i) => show(im, i === frame ? open : 0));

      // Keycaps.
      const kin = E.oExpo(prog(t, 39.3, 39.85));
      const kout = E.iCub(prog(t, 40.3, 40.7));
      show(keys, kin * (1 - kout));
      keys.style.transform = `translate(-50%,-50%) translate3d(0,${(1 - kin) * 120 + kout * 60}px,0) scale(${(0.9 + 0.1 * kin) * (1 - kout * 0.25)})`;
      const press = (at) => Math.max(0, 1 - Math.abs(t - at) / 0.1);
      const held = (at) => (t > at && t < 40.3 ? 1 : 0);
      [[k1, 39.84], [k2, 40.0]].forEach(([k, at]) => {
        const d = Math.max(press(at), held(at) * 0.7);
        k.style.transform = `translateY(${d * 8}px)`;
        k.style.boxShadow = d > 0.05
          ? `inset 0 1px 0 rgba(255,255,255,.06), inset 0 -2px 0 rgba(0,0,0,.35), 0 10px 26px -12px rgba(0,0,0,.9), 0 0 0 1px rgba(0,0,0,.5), 0 0 ${40 * d}px ${6 * d}px rgba(223,148,103,${0.35 * d})`
          : "";
        k.style.borderColor = d > 0.05 ? `rgba(223,148,103,${0.25 + 0.5 * d})` : "";
      });

      // Cursor to the theme toggle.
      const [cx, cy] = kf(t, [[42.85, [1120, 640]], [FLIP - 0.12, [tgX, tgY], "ioCub"], [44.6, [tgX, tgY]], [45.2, [tgX - 120, tgY + 260], "iCub"]]);
      const pr2 = Math.max(0, 1 - Math.abs(t - FLIP) / 0.09);
      cur.set(cx, cy, { op: E.oCub(prog(t, 42.8, 43.05)) * (1 - prog(t, 44.7, 45.1)), scale: 1 / 0.9, press: pr2 });
      cur.ripple(tgX, tgY, prog(t, FLIP, FLIP + 0.5), 1 / 0.9);

      // Caption.
      show(caption, t > 44.85 ? 1 : 0);
      const capOut = E.iExpo(prog(t, 45.85, 46.3));
      capEb.style.opacity = E.oCub(prog(t, 45.0, 45.4)) * (1 - capOut);
      capRule.style.transform = `scaleX(${E.oExpo(prog(t, 45.0, 45.8))})`;
      capIns.forEach((el, i) => {
        const u = E.oExpo(prog(t, 45.05 + i * 0.1, 46.0 + i * 0.1));
        const uo = E.iExpo(prog(t, 45.85 + i * 0.05, 46.3 + i * 0.05));
        el.style.transform = `translate3d(0,${(1 - u) * 140 - uo * 140}%,0)`;
      });
    };
  });

  /* ===================================== 6 · WALL   (46.0 → 48.95) ==== */
  scene("wall", 46.0, 48.95, (root) => {
    const bg = h("div", "paper-bg", root);
    const g = h("div", "glow", bg);
    css(g, { width: "1700px", height: "1700px", left: "100px", top: "-500px" });
    const world = h("div", "layer persp", root);
    const plane = h("div", "", world);
    css(plane, { position: "absolute", left: "50%", top: "50%", width: "0", height: "0", transformStyle: "preserve-3d" });
    const COLS = [["about", "contact"], ["home", "lemon"], ["projects", "activity"], ["solana", "home"], ["activity", "projects"], ["contact", "about"]];
    const colEls = COLS.map((pages, j) => {
      const col = h("div", "", plane);
      css(col, { position: "absolute", left: `${(j - COLS.length / 2) * 400 + 20}px`, top: "-1400px", width: "360px" });
      let y = 0;
      pages.forEach((p) => {
        const s = h("div", "strip", col);
        const im = h("img", "", s);
        im.src = A(`wall/${p}-light.jpg`);
        const hgt = (LAYOUT.pages[`${p}-light`].scrollHeight * 360) / 1440;
        css(s, { top: `${y}px` });
        y += hgt + 40;
      });
      return col;
    });
    const cap = h("div", "cap-paper", root,
      `<h2 style="text-align:center;font-size:132px"><span class="line" style="display:block;overflow:hidden;padding-bottom:.1em"><span class="in" style="display:block">Every page.</span></span>` +
      `<span class="line" style="display:block;overflow:hidden;padding-bottom:.24em;margin-top:-.2em"><span class="in" style="display:block"><em>One system.</em></span></span></h2>`);
    css(cap, { left: "0", right: "0", top: "395px" });
    const veil = h("div", "", root);
    css(veil, { position: "absolute", inset: "0", background: "radial-gradient(ellipse 48% 34% at 50% 50%, rgba(246,244,239,.97) 30%, rgba(246,244,239,.75) 60%, rgba(246,244,239,0) 100%)" });
    root.appendChild(cap);
    const ins = [...cap.querySelectorAll(".in")];
    cue(46.6, "word-em");
    return (t) => {
      const lt = t - 46.0;
      root.style.opacity = E.oCub(prog(t, 46.0, 46.32));
      const zin = E.oExpo(prog(t, 46.0, 47.0));
      plane.style.transform = `translate3d(0,0,${-300 + zin * 300 + lt * 40}px) rotateX(32deg) rotateZ(-14deg) scale(1.05)`;
      show(world, E.oCub(prog(t, 46.0, 46.45)));
      colEls.forEach((col, j) => {
        const dir = j % 2 ? -1 : 1;
        col.style.transform = `translate3d(0,${dir * (lt * 220 + 120) - 300}px,0)`;
      });
      show(veil, E.oCub(prog(t, 46.4, 47.0)) * 0.98);
      ins.forEach((el, i) => {
        const u = E.oExpo(prog(t, 46.55 + i * 0.12, 47.5 + i * 0.12));
        const uo = E.iExpo(prog(t, 47.85 + i * 0.05, 48.25 + i * 0.05));
        el.style.transform = `translate3d(0,${(1 - u) * 140 - uo * 140}%,0)`;
      });
    };
  });

  /* ================================== 7 · ACTIVITY (48.3 → 51.45) ===== */
  scene("activity", 48.3, 51.45, (root) => {
    const bg = h("div", "", root);
    css(bg, { position: "absolute", inset: "0", background: "var(--ink)" });
    const glow = h("div", "glow", root);
    css(glow, { width: "1500px", height: "1500px", left: "800px", top: "-650px" });
    const world = h("div", "layer persp", root);
    const B = makeBrowser(world, ["activity-dark"], { path: "/activity" });
    cue(48.3, "flip", { len: 0.7, rev: 1 });
    cue(49.0, "settle");
    cue(50.95, "whip", { len: 0.5 });
    return (t) => {
      const r = kf(t, [[48.3, 0], [48.95, 1250, "ioCub"]]);
      root.style.clipPath = t < 48.95 ? `circle(${r}px at 960px 540px)` : "none";
      const c = kf(t, [
        [48.3, [0, 40, -500, 8, -12, 0, 0.84]],
        [49.2, [0, 10, 0, 4, -9, 0, 0.88], "oExpo"],
        [50.95, [40, 0, 0, 2, -5, 0, 0.9], "ioSine"],
        [51.45, [-2300, 0, 0, 0, -10, 0, 0.9], "iExpo"],
      ]);
      B.el.style.transform = camCss(c);
      const whip = E.iCub(prog(t, 51.0, 51.45));
      B.el.style.filter = whip > 0.01 ? `blur(${whip * 26}px)` : "none";
      const scroll = kf(t, [[49.05, 0], [49.95, 640, "ioCub"], [50.35, 640], [51.3, 1440, "ioCub"]]);
      B.page("activity-dark", scroll);
    };
  });

  scene("activity-wipe-ring", 48.3, 48.95, (root) => {
    const ring = h("div", "", root);
    css(ring, { position: "absolute", left: "960px", top: "540px", borderRadius: "50%", border: "1.5px solid var(--copper)" });
    return (t) => {
      const r = kf(t, [[48.3, 0], [48.95, 1250, "ioCub"]]);
      css(ring, { width: `${2 * r}px`, height: `${2 * r}px`, marginLeft: `${-r}px`, marginTop: `${-r}px` });
      show(ring, r > 1 ? 0.9 * (1 - prog(t, 48.7, 48.95)) : 0);
    };
  });

  /* ==================================== 8 · OUTRO (51.0 → 62.5) ======= */
  scene("outro", 51.0, DURATION + 0.5, (root) => {
    const world = h("div", "layer persp", root);
    const B = makeBrowser(world, ["contact-dark"], { path: "/contact" });
    const end = h("div", "end", root);
    const giant = h("div", "giant", end, "Shrey Vats");
    const glow = h("div", "glow", end);
    css(glow, { width: "1800px", height: "1300px", left: "60px", top: "-80px" });
    const mark = h("div", "mark", end, 'Shrey Vats<span class="dot">.</span>');
    const chars = split(mark, "char");
    const dot = chars[chars.length - 1];
    const tag = h("div", "tagline", end, "Rust &nbsp;·&nbsp; Backend &nbsp;·&nbsp; Solana");
    const cta = h("div", "cta", end, `Visit shrey.online ${ICON.arrow}`);
    const arrow = cta.querySelector("svg");
    const soc = h("div", "socials", end, "<span>github.com/shreyvats01</span><span>x.com/shreyvats01</span><span>linkedin.com/in/shreyvats01</span>");
    const ring = h("div", "", end);
    css(ring, { position: "absolute", width: "60px", height: "60px", borderRadius: "50%", border: "2px solid var(--copper)" });
    root.insertBefore(end, world);
    const CH0 = 53.95;
    chars.forEach((c, i) => i % 2 === 0 && cue(CH0 + i * 0.045, "tick", { soft: 1 }));
    cue(51.05, "settle");
    cue(53.3, "riser", { len: 1.3 });
    cue(54.55, "boom");
    cue(55.45, "pluck");
    cue(61.4, "tail");
    return (t) => {
      const c = cam2(t, [
        [51.0, [2300, 0, 0, 0.9]],
        [51.6, [0, 10, 0, 0.9], "oExpo"],
        [53.3, [256, 36, 0, 1.28], "ioCub"],
        [54.3, [180, -20, -1100, 1.28], "iCub"],
      ], [
        [51.0, [0, -14, 0]],
        [51.6, [3, -6, 0], "oExpo"],
        [52.4, [0, 0, 0], "ioCub"],
        [53.35, [0, 0, 0]],
        [54.3, [6, -4, 0], "iCub"],
      ]);
      applyCam(B.el, c, world);
      const ent = E.oCub(prog(t, 51.0, 51.3));
      const gone = E.iCub(prog(t, 53.55, 54.3));
      show(B.el, ent * (1 - gone));
      const bl = Math.max(E.iCub(1 - prog(t, 51.0, 51.45)) * 24, gone * 16);
      B.el.style.filter = bl > 0.05 ? `blur(${bl}px)` : "none";
      B.page("contact-dark", 0);

      show(end, t > 53.6 ? 1 : 0);
      chars.forEach((ch, i) => {
        if (ch === dot) return;
        rise(ch, t, CH0 + i * 0.045, { dur: 1.2, dist: 0.32, blur: 18 });
      });
      const du = E.oBack(prog(t, 54.5, 54.95));
      dot.style.opacity = E.oCub(prog(t, 54.5, 54.65));
      dot.style.display = "inline-block";
      dot.style.transform = `scale(${0.2 + 0.8 * du})`;
      // Ring burst from the full stop.
      const rr = prog(t, 54.55, 55.4);
      const dr = dot.getBoundingClientRect();
      const ringScale = 0.3 + E.oCub(rr) * 3.2;
      css(ring, { left: `${dr.left + dr.width / 2 - 30}px`, top: `${dr.top + dr.height * 0.78 - 30}px`, transform: `scale(${ringScale})` });
      show(ring, rr > 0 && rr < 1 ? (1 - rr) * 0.9 : 0);
      tag.style.opacity = E.oCub(prog(t, 54.9, 55.6));
      tag.style.letterSpacing = `${0.85 - 0.35 * E.oExpo(prog(t, 54.9, 56.2))}em`;
      const cu = E.oExpo(prog(t, 55.4, 56.3));
      cta.style.opacity = E.oCub(prog(t, 55.4, 55.8));
      cta.style.transform = `translate3d(-50%,${(1 - cu) * 26}px,0) scale(${0.94 + 0.06 * cu})`;
      arrow.style.transform = `translateX(${Math.max(0, Math.sin((t - 56.4) * 2.6)) * 5 * (t > 56.4 ? 1 : 0)}px)`;
      soc.style.opacity = E.oCub(prog(t, 55.9, 56.6));
      soc.style.transform = `translate3d(0,${(1 - E.oExpo(prog(t, 55.9, 56.8))) * 14}px,0)`;
      giant.style.transform = `translate3d(-50%,${(1 - E.oCub(prog(t, 53.7, 62.5))) * 120}px,0)`;
      giant.style.opacity = E.oCub(prog(t, 54.0, 56.0));
      glow.style.opacity = (0.75 + 0.25 * Math.sin((t - 54) * 1.3)) * E.oCub(prog(t, 53.7, 55.0));
      mark.style.transform = `scale(${1 + (t - 54) * 0.004})`;
    };
  });

  /* ==================== chapter cards (above content, below the HUD) == */
  chapter("ch01", 12.9, 14.85, "01", "Selected work", ["Selected <em>work.</em>"], "Rust tools, Solana programs and backend services — each with a full write-up.");
  chapter("ch02", 21.25, 23.15, "02", "Case studies", ["Under the <em>surface.</em>"], "Every project is documented down to its architecture.");
  chapter("ch03", 31.25, 33.15, "03", "Capabilities", ["What I <em>work with.</em>"]);
  chapter("ch04", 37.5, 39.4, "04", "Interaction", ["Built to be <em>explored.</em>"]);

  /* ================================================== HUD & finish == */
  const HUDSEG = [
    [7.2, 12.6, "00", "Introduction", "shrey.online/"],
    [14.7, 20.95, "01", "Selected work", "/projects"],
    [23.0, 28.45, "02", "Case study — Lemon", "/projects/lemon"],
    [33.6, 37.2, "03", "Capabilities", "/#capabilities"],
    [39.5, 43.2, "04", "Command palette", "⌘K"],
    [43.3, 45.9, "04", "Theme", "Ink → Paper"],
    [48.9, 50.95, "05", "Live GitHub activity", "/activity"],
    [51.6, 53.5, "06", "Contact", "/contact"],
  ];
  scene("hud", 0, DURATION + 1, (root) => {
    const hud = h("div", "layer hud", root,
      `<div class="tl">Shrey Vats<b>.</b></div><div class="tr">Portfolio — 2026</div>` +
      `<div class="bl"><span class="num"></span><span class="bar"><i></i></span><span class="lbl"></span></div><div class="br"></div>`);
    const [tl, tr, bl, br] = hud.children;
    const num = bl.querySelector(".num"), lbl = bl.querySelector(".lbl"), fill = bl.querySelector("i");
    return (t) => {
      const seg = HUDSEG.find(([a, b]) => t >= a - 0.4 && t <= b + 0.4);
      // Corner marks step aside whenever the camera zooms into the page.
      const frameOn = kf(t, [[6.8, 0], [7.6, 1], [12.4, 1], [12.7, 0], [14.6, 0], [15.0, 1], [20.9, 1], [21.25, 0], [23.0, 0], [23.4, 1], [24.7, 1], [25.1, 0],
        [33.5, 0], [33.9, 1], [37.2, 1], [37.5, 0], [39.4, 0], [39.8, 1], [40.1, 1], [40.4, 0], [42.9, 0], [43.3, 1], [45.9, 1], [46.2, 0],
        [48.8, 0], [49.2, 1], [51.9, 1], [52.3, 0]]);
      show(tl, frameOn);
      show(tr, frameOn);
      const paper = t > FLIP + 0.3 && t < 48.6;
      hud.style.color = paper ? "#8a8478" : "";
      tl.style.color = paper ? "var(--paper-fg)" : "";
      tl.querySelector("b").style.color = paper ? "var(--sienna)" : "";
      if (!seg) { show(bl, 0); show(br, 0); return; }
      const [a, b, n, l, route] = seg;
      const o = Math.min(prog(t, a - 0.4, a), 1 - prog(t, b, b + 0.4));
      show(bl, o);
      show(br, o);
      num.textContent = n;
      num.style.color = paper ? "var(--sienna)" : "";
      lbl.textContent = l;
      br.textContent = route;
      fill.style.transform = `scaleX(${prog(t, a, b)})`;
      fill.style.background = paper ? "var(--sienna)" : "";
      bl.querySelector(".bar").style.background = paper ? "#d8d2c6" : "";
      bl.style.transform = `translate3d(0,${(1 - E.oCub(o)) * 8}px,0)`;
    };
  });

  scene("finish", 0, DURATION + 1, (root) => {
    const flash = h("div", "flash", root);
    const vig = h("div", "vignette", root);
    const grain = h("div", "grain", root);
    const fade = h("div", "fade", root);
    // Film grain: a few noise plates cycled at 24 fps.
    const plates = [];
    for (let i = 0; i < 6; i++) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 256;
      const cx = cv.getContext("2d");
      const id = cx.createImageData(256, 256);
      let seed = 1234 + i * 977;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let p = 0; p < id.data.length; p += 4) {
        const v = 128 + (rnd() + rnd() + rnd() - 1.5) * 120;
        id.data[p] = id.data[p + 1] = id.data[p + 2] = v;
        id.data[p + 3] = 255;
      }
      cx.putImageData(id, 0, 0);
      plates.push(`url(${cv.toDataURL()})`);
    }
    const FL = [[12.62, 0.55], [21.3, 0.3], [31.3, 0.3], [37.55, 0.3], [FLIP, 0.35], [54.55, 0.45]];
    return (t) => {
      const gf = Math.floor(t * 12);
      grain.style.backgroundImage = plates[gf % plates.length];
      grain.style.backgroundPosition = `${(gf * 97) % 384}px ${(gf * 61) % 384}px`;
      let f = 0;
      for (const [at, amt] of FL) f = Math.max(f, amt * Math.exp(-Math.max(0, t - at) * 5) * (t >= at - 0.08 ? Math.min(1, (t - at + 0.08) / 0.08) : 0));
      flash.style.opacity = f;
      vig.style.opacity = t > FLIP + 0.3 && t < 48.6 ? 0.35 : 1;
      fade.style.opacity = Math.max(1 - prog(t, 0, 0.45), E.ioSine(prog(t, 61.4, 62.5)));
    };
  });

  /* ------------------------------------------------------------ seek -- */
  function seek(t) {
    for (const s of scenes) {
      const on = t >= s.t0 && t < s.t1;
      if (on !== s._on) {
        s.root.classList.toggle("hidden", !on);
        s._on = on;
      }
      if (on) s.update(t);
    }
  }

  // Decode every image up front so no frame paints a half-loaded asset.
  const imgs = [...document.images];
  await Promise.all(imgs.map((im) => (im.complete ? im.decode() : new Promise((r) => (im.onload = r)).then(() => im.decode())).catch(() => {})));
  const bgUrls = new Set();
  document.querySelectorAll("[style*='url(assets']").forEach((e) => {
    const m = e.style.backgroundImage.match(/url\("?([^")]+)"?\)/);
    if (m) bgUrls.add(m[1]);
  });
  await Promise.all([...bgUrls].map((u) => { const im = new Image(); im.src = u; return im.decode().catch(() => {}); }));
  await document.fonts.ready;

  CUES.sort((a, b) => a.t - b.t);
  window.DURATION = DURATION;
  window.BPM = BPM;
  window.CUES = CUES;
  window.seek = seek;

  const q = new URLSearchParams(location.search);
  if (q.has("t")) seek(parseFloat(q.get("t")));
  if (q.has("play")) {
    const t0 = performance.now() - parseFloat(q.get("play") || 0) * 1000;
    const loop = () => { seek(((performance.now() - t0) / 1000) % DURATION); requestAnimationFrame(loop); };
    loop();
  }
  window.READY = true;
})();
