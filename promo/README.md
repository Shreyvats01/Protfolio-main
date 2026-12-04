# shrey.online — promo film

A ~62 s cinematic promo of the portfolio, built from the site itself.

| File | What it is |
| --- | --- |
| `out/shrey-online-promo-1080p60.mp4` | Web / social cut (1920×1080, 60 fps, H.264 + AAC) |
| `out/shrey-online-promo-2160p60.mp4` | 4K master (3840×2160, 60 fps) — generated locally, not committed (size) |

## How it is made

Nothing is hand-keyed in an editor: the film is code, so it can be re-rendered
whenever the site changes.

1. **Capture** — `scripts/capture.mjs` drives the real site with Playwright and
   records full-page captures in both themes (Ink / Paper), every stage of the
   architecture diagram, each keystroke of the ⌘K palette, and a `layout.json`
   of element rectangles (headline lines, toggle, cards…). `scripts/slice.py`
   then cuts the 2x full-page captures into 1792 px bands (plus wall and card
   crops), so the composition only ever holds the part of a page on screen.
2. **Composition** — `composition/` is an HTML page whose `seek(t)` poses every
   element for second `t` (pure function of time, no CSS animations). It uses
   the site's own tokens and typefaces (Instrument Serif, Geist, Geist Mono,
   the copper accent), and match-cuts live type into the real UI.
3. **Score** — `scripts/score.py` synthesises an original soundtrack with
   numpy/scipy (96 BPM, D minor; pads, felt piano, FM bells, half-time drums)
   and places sound design on the composition's cue sheet (`window.CUES`), so
   every whoosh, click and impact lands on its frame.
4. **Render** — `scripts/render.mjs` renders frames in parallel headless
   Chromium workers straight into ffmpeg. Each frame is produced with
   `HeadlessExperimental.beginFrame` under begin-frame control, so Chromium
   only hands back a frame once raster has fully finished: no dropped or stale
   tiles at 4K, however busy the machine is. `scripts/build.sh` masters the
   audio to −14 LUFS / −1 dBTP and muxes the 4K and 1080p deliverables.

## Storyboard (1 bar = 2.5 s)

| Time | Scene |
| --- | --- |
| 0–7.5 s | Cold open: the eyebrow types in, the headline rises word by word, then the camera pulls back and the type match-cuts into the live hero |
| 7.5–13 s | The site floats in 3D and scrolls to the selected work |
| 13–21 s | **01 Selected work** — depth-of-field gallery of the five projects |
| 21–31 s | **02 Under the surface** — Lemon case study: zoom into the architecture diagram, each stage tapped, signal pulses along the connectors; key decisions as typography |
| 31–37.5 s | **03 What I work with** — the capability grid rebuilt natively, 20 tools |
| 37.5–48 s | **04 Built to be explored** — ⌘K palette typed live, then the theme toggle's circular reveal from Ink to Paper; "Every page. One system." |
| 48–53.5 s | Live GitHub activity, then a whip-pan to Contact |
| 53.5–62.5 s | End card: wordmark, Rust · Backend · Solana, "Visit shrey.online" |

## Rebuild

```bash
npm run build && npx next start -p 3100 &   # serve the site locally
CAPTURE=1 promo/scripts/build.sh            # capture → score → render → mux
```

Quick review stills: `node promo/scripts/render.mjs stills 4.2,26,44 --dsf 1`.
