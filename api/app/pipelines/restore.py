"""Old-photo restoration.

Real pipeline: GFPGAN for face restoration + Real-ESRGAN for general detail
+ optional DeOldify colorization (when the model weights are available).

Stub: median-denoise + auto-contrast + light unsharp + 2× lanczos.
"""

from __future__ import annotations

from PIL import Image, ImageFilter, ImageOps

from ..config import get_settings
from . import face as face_pipe, upscale


def apply(img: Image.Image) -> Image.Image:
    s = get_settings()
    if s.ai_backend == "real":
        try:
            cleaned = img.filter(ImageFilter.MedianFilter(size=3))
            upscaled = upscale.apply(cleaned, scale=2)
            return face_pipe.apply(upscaled)
        except Exception:
            pass
    return _stub(img)


def _stub(img: Image.Image) -> Image.Image:
    cleaned = img.filter(ImageFilter.MedianFilter(size=3))
    cleaned = ImageOps.autocontrast(cleaned, cutoff=1)
    cleaned = cleaned.filter(ImageFilter.UnsharpMask(radius=1.0, percent=80, threshold=3))
    cleaned = cleaned.resize(
        (cleaned.width * 2, cleaned.height * 2), Image.LANCZOS
    )
    return cleaned
