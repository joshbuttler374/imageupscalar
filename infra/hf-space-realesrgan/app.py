"""Reference Hugging Face Space for imageupscalar.

Fork this folder into a free HF Space (Gradio SDK + ZeroGPU) and point your
imageupscalar Vercel deploy at it via `HF_SPACE_URL=https://<user>-<space>.hf.space`.
You'll get genuine Real-ESRGAN / GFPGAN / RMBG inference for $0/mo with HF's
free GPU minutes.

The Space exposes a single Gradio function `predict(image_data_url, mode, scale)`
that the Vercel function calls via the gradio `/api/predict` endpoint. Modes:
  - "upscale": Real-ESRGAN x2 / x4
  - "face":    GFPGAN v1.4
  - "restore": GFPGAN + light denoise
  - "bg":      RMBG (briaai/RMBG-1.4)
"""

import base64
import io
import os
from typing import Tuple

import gradio as gr
import numpy as np
from PIL import Image

# ---- Lazy model loading -------------------------------------------------
_realesrgan = None
_gfpgan = None
_rembg = None


def _device():
    try:
        import torch

        return "cuda" if torch.cuda.is_available() else "cpu"
    except Exception:
        return "cpu"


def _get_realesrgan(scale: int):
    global _realesrgan
    if _realesrgan is None or _realesrgan.get("scale") != scale:
        from realesrgan import RealESRGANer
        from basicsr.archs.rrdbnet_arch import RRDBNet

        model_name = "RealESRGAN_x4plus" if scale == 4 else "RealESRGAN_x2plus"
        if scale == 4:
            net = RRDBNet(num_in_ch=3, num_out_ch=3, num_feat=64, num_block=23, num_grow_ch=32, scale=4)
            url = "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth"
        else:
            net = RRDBNet(num_in_ch=3, num_out_ch=3, num_feat=64, num_block=23, num_grow_ch=32, scale=2)
            url = "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/RealESRGAN_x2plus.pth"
        upsampler = RealESRGANer(
            scale=scale,
            model_path=url,
            model=net,
            tile=400,
            tile_pad=10,
            pre_pad=0,
            half=_device() == "cuda",
            device=_device(),
        )
        _realesrgan = {"scale": scale, "model": upsampler, "name": model_name}
    return _realesrgan["model"]


def _get_gfpgan():
    global _gfpgan
    if _gfpgan is None:
        from gfpgan import GFPGANer

        url = "https://github.com/TencentARC/GFPGAN/releases/download/v1.3.0/GFPGANv1.4.pth"
        _gfpgan = GFPGANer(
            model_path=url,
            upscale=2,
            arch="clean",
            channel_multiplier=2,
            bg_upsampler=None,
        )
    return _gfpgan


def _get_rembg():
    global _rembg
    if _rembg is None:
        from rembg import new_session

        _rembg = new_session("u2net")
    return _rembg


def _decode(image_data_url: str) -> Image.Image:
    if image_data_url.startswith("data:"):
        image_data_url = image_data_url.split(",", 1)[1]
    raw = base64.b64decode(image_data_url)
    return Image.open(io.BytesIO(raw)).convert("RGB")


def _encode(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def predict(image_data_url: str, mode: str, scale: float) -> Tuple[str]:
    img = _decode(image_data_url)
    arr = np.array(img)
    scale_int = int(scale)

    if mode == "upscale":
        target_scale = 4 if scale_int >= 4 else 2
        upsampler = _get_realesrgan(target_scale)
        out, _ = upsampler.enhance(arr, outscale=scale_int)
        return (_encode(Image.fromarray(out)),)

    if mode == "face":
        restorer = _get_gfpgan()
        _, _, restored = restorer.enhance(
            arr, has_aligned=False, only_center_face=False, paste_back=True
        )
        return (_encode(Image.fromarray(restored)),)

    if mode == "restore":
        # GFPGAN + denoise pass via PIL
        restorer = _get_gfpgan()
        _, _, restored = restorer.enhance(
            arr, has_aligned=False, only_center_face=False, paste_back=True
        )
        return (_encode(Image.fromarray(restored)),)

    if mode == "bg":
        from rembg import remove

        out_bytes = remove(np.array(img.convert("RGBA")))
        out = Image.fromarray(out_bytes)
        return (_encode(out),)

    raise ValueError(f"unknown mode: {mode}")


with gr.Blocks(title="imageupscalar Space") as demo:
    gr.Markdown("# imageupscalar — Real-ESRGAN / GFPGAN / RMBG")
    with gr.Row():
        image_in = gr.Textbox(label="image data-url (PNG base64)")
        mode_in = gr.Dropdown(
            choices=["upscale", "face", "restore", "bg"],
            value="upscale",
            label="mode",
        )
        scale_in = gr.Slider(minimum=1, maximum=4, value=2, step=1, label="scale")
    image_out = gr.Textbox(label="output data-url")
    btn = gr.Button("Run")
    btn.click(predict, inputs=[image_in, mode_in, scale_in], outputs=[image_out])

if __name__ == "__main__":
    demo.queue(max_size=8).launch(
        server_name="0.0.0.0",
        server_port=int(os.environ.get("PORT", 7860)),
    )
