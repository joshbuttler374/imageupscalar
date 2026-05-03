"""Each pipeline must accept and return a PIL Image regardless of backend."""

from PIL import Image

from app.pipelines import list_pipelines, run_pipeline


def _img() -> Image.Image:
    return Image.new("RGB", (32, 32), (200, 100, 50))


def test_pipeline_registry_has_required():
    expected = {
        "UPSCALE_2X",
        "UPSCALE_4X",
        "FACE_ENHANCE",
        "BG_REMOVE",
        "RESTORE",
        "SHARPEN",
    }
    assert expected.issubset(set(list_pipelines()))


def test_upscale_2x_doubles_size():
    out = run_pipeline("UPSCALE_2X", _img())
    assert out.size == (64, 64)


def test_upscale_4x_quadruples_size():
    out = run_pipeline("UPSCALE_4X", _img())
    assert out.size == (128, 128)


def test_face_enhance_returns_image():
    out = run_pipeline("FACE_ENHANCE", _img())
    assert isinstance(out, Image.Image)


def test_bg_remove_returns_rgba():
    out = run_pipeline("BG_REMOVE", _img())
    assert out.mode == "RGBA"


def test_restore_returns_image():
    out = run_pipeline("RESTORE", _img())
    assert isinstance(out, Image.Image)


def test_sharpen_preserves_size():
    out = run_pipeline("SHARPEN", _img())
    assert out.size == (32, 32)
