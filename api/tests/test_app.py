import io

from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.config import get_settings

client = TestClient(app)
TOKEN = get_settings().internal_api_token


def _png_bytes() -> bytes:
    img = Image.new("RGB", (16, 16), (255, 0, 0))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["ok"] is True
    assert "UPSCALE_2X" in body["pipelines"]


def test_internal_upload_requires_token():
    r = client.post(
        "/internal/upload", files={"file": ("a.png", _png_bytes(), "image/png")}
    )
    assert r.status_code == 401


def test_internal_upload_succeeds_with_token():
    r = client.post(
        "/internal/upload",
        files={"file": ("a.png", _png_bytes(), "image/png")},
        headers={"x-internal-token": TOKEN},
    )
    assert r.status_code == 200
    body = r.json()
    assert body["key"].startswith("inputs/")
    assert body["width"] == 16
    assert body["height"] == 16


def test_files_endpoint_serves_uploaded_bytes():
    payload = _png_bytes()
    r = client.post(
        "/internal/upload",
        files={"file": ("b.png", payload, "image/png")},
        headers={"x-internal-token": TOKEN},
    )
    key = r.json()["key"]
    r2 = client.get(f"/files/{key}")
    assert r2.status_code == 200
    assert r2.content == payload


def test_internal_delete_removes_files():
    payload = _png_bytes()
    up = client.post(
        "/internal/upload",
        files={"file": ("c.png", payload, "image/png")},
        headers={"x-internal-token": TOKEN},
    )
    key = up.json()["key"]
    r = client.post(
        "/internal/delete",
        json={"keys": [key]},
        headers={"x-internal-token": TOKEN},
    )
    assert r.status_code == 200
    miss = client.get(f"/files/{key}")
    assert miss.status_code == 404
