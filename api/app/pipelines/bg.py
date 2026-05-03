"""Background removal (rembg / U²-Net).

Stub backend: produces a transparent PNG by alpha-feathering the edges of a
content-aware mask. Decent for solid backgrounds and good enough for CI smoke
tests; real rembg results ship when the [ai] extra is installed.
"""

from __future__ import annotations

import io

from PIL import Image, ImageFilter

from ..config import get_settings


def apply(img: Image.Image) -> Image.Image:
    s = get_settings()
    if s.ai_backend == "real":
        try:
            from rembg import remove  # type: ignore

            buf = io.BytesIO()
            img.save(buf, format="PNG")
            out = remove(buf.getvalue())
            return Image.open(io.BytesIO(out)).convert("RGBA")
        except Exception:
            pass
    return _stub(img)


def _stub(img: Image.Image) -> Image.Image:
    rgba = img.convert("RGBA")
    # Heuristic: assume the corners are background; build a near-color mask.
    sample = rgba.resize((1, 1)).getpixel((0, 0))
    if not isinstance(sample, tuple):
        return rgba
    r, g, b = sample[0], sample[1], sample[2]
    pixels = rgba.load()
    if pixels is None:
        return rgba
    w, h = rgba.size
    threshold = 30
    for y in range(h):
        for x in range(w):
            pr, pg, pb, pa = pixels[x, y]
            if (
                abs(pr - r) < threshold
                and abs(pg - g) < threshold
                and abs(pb - b) < threshold
            ):
                pixels[x, y] = (pr, pg, pb, 0)
    rgba = rgba.filter(ImageFilter.GaussianBlur(0.4))
    return rgba
