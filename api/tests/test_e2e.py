"""End-to-end smoke: invoke the Celery task directly to confirm a real
upscale runs and produces an enlarged image."""

import io

from PIL import Image

from app.tasks import process_job
from app.storage import storage, hash_bytes, make_key


def _put_test_input() -> str:
    img = Image.new("RGB", (24, 24), (10, 100, 200))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    data = buf.getvalue()
    h = hash_bytes(data)
    key = make_key("inputs", h, ".png")
    storage.put_bytes(key, data, "image/png")
    return key


def test_upscale_4x_pipeline():
    in_key = _put_test_input()
    # Call the underlying task function directly (bypassing the broker).
    result = process_job.run(
        job_id="test-1", pipeline="UPSCALE_4X", input_key=in_key
    )
    assert result["ok"] is True
    out_key = result["outputKey"]
    out = storage.get_bytes(out_key)
    out_img = Image.open(io.BytesIO(out))
    assert out_img.size == (96, 96)


def test_face_pipeline():
    in_key = _put_test_input()
    result = process_job.run(
        job_id="test-2", pipeline="FACE_ENHANCE", input_key=in_key
    )
    assert result["ok"] is True


def test_bg_pipeline():
    in_key = _put_test_input()
    result = process_job.run(
        job_id="test-3", pipeline="BG_REMOVE", input_key=in_key
    )
    assert result["ok"] is True


def test_invalid_pipeline_fails():
    in_key = _put_test_input()
    result = process_job.run(
        job_id="test-4", pipeline="DOES_NOT_EXIST", input_key=in_key
    )
    assert result["ok"] is False
