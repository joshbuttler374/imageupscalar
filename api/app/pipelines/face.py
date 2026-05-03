"""Face enhancement (GFPGAN).

GFPGAN is applied *after* the upscale (matching the document's recommendation)
to fix waxy skin and restore sharp facial detail without bias from a small
upscaler training set.

Stub backend: 2× upscale + a mild unsharp mask + slight saturation boost as a
visually-defensible placeholder.
"""

from __future__ import annotations

from PIL import Image, ImageEnhance, ImageFilter

from ..config import get_settings
from . import upscale


_pipeline = None


def _real():
    global _pipeline
    if _pipeline is not None:
        return _pipeline
    import torch  # type: ignore
    from gfpgan import GFPGANer  # type: ignore

    _pipeline = GFPGANer(
        model_path=(
            "https://github.com/TencentARC/GFPGAN/releases/download/v1.3.4/"
            "GFPGANv1.4.pth"
        ),
        upscale=2,
        arch="clean",
        channel_multiplier=2,
        bg_upsampler=None,
        device="cuda" if torch.cuda.is_available() else "cpu",
    )
    return _pipeline


def apply(img: Image.Image) -> Image.Image:
    s = get_settings()
    if s.ai_backend == "real":
        try:
            import numpy as np  # type: ignore
            import cv2  # type: ignore

            arr = np.array(img.convert("RGB"))[:, :, ::-1]  # to BGR
            restorer = _real()
            _cropped, _restored, restored_img = restorer.enhance(
                arr,
                has_aligned=False,
                only_center_face=False,
                paste_back=True,
            )
            if restored_img is None:
                return _stub(img)
            return Image.fromarray(cv2.cvtColor(restored_img, cv2.COLOR_BGR2RGB))
        except Exception:
            pass
    return _stub(img)


def _stub(img: Image.Image) -> Image.Image:
    out = upscale._stub(img, scale=2)
    out = out.filter(ImageFilter.UnsharpMask(radius=1.0, percent=80, threshold=2))
    out = ImageEnhance.Color(out).enhance(1.05)
    return out
