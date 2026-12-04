"""Cut the full-page captures into GPU-friendly pieces.

A full-page capture at 2x is up to 2880x12344 px (~140 MB decoded); the 4K
render has to hold several of them at once and Chromium's raster/decode
budgets overflow, dropping tiles. The composition therefore never shows a
full capture directly:

  assets/strips/<page>-<theme>-<i>.jpg  1792 px bands (+16 px overlap so no
                                        seam can open under fractional scales)
  assets/wall/<page>-light.jpg          864 px wide (the 360 px wall strips)
  assets/cards/card-<i>.jpg             the project cards of the gallery

Usage: python3 promo/scripts/slice.py   (idempotent; run after capture.mjs)
"""
import json
from pathlib import Path

from PIL import Image

ASSETS = Path(__file__).resolve().parent.parent / "composition" / "assets"
BAND, OVERLAP = 1792, 16
JPEG = dict(quality=96, subsampling=0, optimize=True)


def main():
    layout = json.loads((ASSETS / "layout.json").read_text())
    dsf = layout["dsf"]
    for sub in ("strips", "wall", "cards"):
        (ASSETS / sub).mkdir(exist_ok=True)

    for key, page in layout["pages"].items():
        im = Image.open(ASSETS / f"{key}.jpg").convert("RGB")
        w, h = im.size
        assert h == round(page["scrollHeight"] * dsf), (key, h)
        for i, y in enumerate(range(0, h, BAND)):
            im.crop((0, y, w, min(h, y + BAND + OVERLAP))).save(ASSETS / "strips" / f"{key}-{i}.jpg", **JPEG)
        if key.endswith("-light"):
            ww = 864
            im.resize((ww, round(h * ww / w)), Image.LANCZOS).save(ASSETS / "wall" / f"{key}.jpg", **JPEG)
        if key == "projects-dark":
            for i, r in enumerate(page["cards"]):
                box = tuple(round(v * dsf) for v in (r["x"], r["y"], r["x"] + r["w"], r["y"] + r["h"]))
                im.crop(box).save(ASSETS / "cards" / f"card-{i}.jpg", **JPEG)
        print(f"{key}: {-(-h // BAND)} strips")


if __name__ == "__main__":
    main()
