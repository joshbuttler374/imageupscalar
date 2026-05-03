"""2× / 4× upscale.

Real backend: Real-ESRGAN x2plus / x4plus (loaded lazily, weights downloaded
on first run).
Stub backend: PIL Lanczos resample with light unsharp mask — keeps the API
contract identical so the rest of the app is testable without GPU/torch.
"""

from __future__ import annotations

from PIL import Image, ImageFilter

from ..config import get_settings


_real_pipelines: dict[int, object] = {}


def _real(scale: int):
    """Lazy-load Real-ESRGAN. Imports are kept inside the function so the rest
    of the app works without torch/realesrgan installed."""
    if scale in _real_pipelines:
        return _real_pipelines[scale]

    import numpy as np  # type: ignore
    import torch  # type: ignore
    from basicsr.archs.rrdbnet_arch import RRDBNet  # type: ignore
    from realesrgan import RealESRGANer  # type: ignore

    if scale == 2:
        model_name = "RealESRGAN_x2plus"
        netscale = 2
        url = (
            "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/"
            "RealESRGAN_x2plus.pth"
        )
        model = RRDBNet(
            num_in_ch=3,
            num_out_ch=3,
            num_feat=64,
            num_block=23,
            num_grow_ch=32,
            scale=2,
        )
    else:
        model_name = "RealESRGAN_x4plus"
        netscale = 4
        url = (
            "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/"
            "RealESRGAN_x4plus.pth"
        )
        model = RRDBNet(
            num_in_ch=3,
            num_out_ch=3,
            num_feat=64,
            num_block=23,
            num_grow_ch=32,
            scale=4,
        )

    upsampler = RealESRGANer(
        scale=netscale,
        model_path=url,
        model=model,
        tile=400,
        tile_pad=10,
        pre_pad=0,
        half=torch.cuda.is_available(),
        gpu_id=0 if torch.cuda.is_available() else None,
    )
    _real_pipelines[scale] = upsampler
    _ = model_name  # silence unused var when running lint
    return upsampler


def apply(img: Image.Image, scale: int = 2) -> Image.Image:
    s = get_settings()
    if s.ai_backend == "real":
        try:
            import numpy as np  # type: ignore

            up = _real(scale)
            arr = np.array(img.convert("RGB"))
            output, _ = up.enhance(arr, outscale=scale)
            return Image.fromarray(output)
        except Exception:
            # If the real backend fails (missing deps, CUDA, etc.), fall back
            # gracefully so the user always gets *something* back.
            pass
    return _stub(img, scale)


def _stub(img: Image.Image, scale: int) -> Image.Image:
    w, h = img.size
    out = img.resize((w * scale, h * scale), Image.LANCZOS)
    out = out.filter(ImageFilter.UnsharpMask(radius=1.5, percent=120, threshold=2))
    return out
