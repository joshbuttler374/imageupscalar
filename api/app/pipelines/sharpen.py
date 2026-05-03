"""Standalone sharpening pass — same in both stub and real modes."""

from __future__ import annotations

from PIL import Image, ImageFilter


def apply(img: Image.Image) -> Image.Image:
    return img.filter(ImageFilter.UnsharpMask(radius=2.0, percent=160, threshold=2))
