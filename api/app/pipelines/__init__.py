"""AI pipelines. Each module exposes `apply(img: PIL.Image, **opts) -> PIL.Image`.

Pipelines are designed to gracefully fall back to a PIL-only implementation
when the heavy AI deps (torch / realesrgan / gfpgan / rembg / DeOldify) aren't
installed. This keeps tests / CI / local dev fast while still having a single
code path.

Set `AI_BACKEND=real` in the environment (and install the `[ai]` extra) to
opt into the real models.
"""

from __future__ import annotations

from PIL import Image

from . import bg, face, restore, sharpen, upscale


_REGISTRY = {
    "UPSCALE_2X": lambda img: upscale.apply(img, scale=2),
    "UPSCALE_4X": lambda img: upscale.apply(img, scale=4),
    "FACE_ENHANCE": face.apply,
    "BG_REMOVE": bg.apply,
    "RESTORE": restore.apply,
    "SHARPEN": sharpen.apply,
}


def run_pipeline(name: str, img: Image.Image) -> Image.Image:
    fn = _REGISTRY.get(name)
    if fn is None:
        raise ValueError(f"unknown pipeline: {name}")
    img = img.convert("RGBA" if name == "BG_REMOVE" else "RGB")
    return fn(img)


def list_pipelines() -> list[str]:
    return sorted(_REGISTRY.keys())
