"""Celery tasks. The single entrypoint `process_job` picks the right pipeline
based on the requested operation, runs it, writes the output back to storage,
and notifies the Next.js webhook."""

from __future__ import annotations

import io
import time
import traceback
from typing import Any

import httpx
from PIL import Image

from .celery_app import celery
from .config import get_settings
from .pipelines import run_pipeline
from .storage import storage, hash_bytes, make_key


def _notify(job_id: str, payload: dict[str, Any]) -> None:
    s = get_settings()
    try:
        httpx.post(
            f"{s.web_base_url}/api/internal/job-update",
            json={"jobId": job_id, **payload},
            headers={"x-internal-token": s.internal_api_token},
            timeout=10.0,
        )
    except Exception:
        # Web may be down during local dev — the worker shouldn't crash.
        pass


@celery.task(name="app.tasks.process_job", bind=True, max_retries=2)
def process_job(self, job_id: str, pipeline: str, input_key: str) -> dict[str, Any]:
    started = time.time()
    _notify(job_id, {"status": "PROCESSING"})
    try:
        data = storage.get_bytes(input_key)
        with Image.open(io.BytesIO(data)) as img:
            img.load()
            in_w, in_h = img.size
            result = run_pipeline(pipeline, img)

        buf = io.BytesIO()
        ext = ".png"
        result.save(buf, format="PNG", optimize=True)
        out_bytes = buf.getvalue()
        out_hash = hash_bytes(out_bytes)
        out_key = make_key("outputs", out_hash, ext)
        storage.put_bytes(out_key, out_bytes, "image/png")

        duration_ms = int((time.time() - started) * 1000)
        _notify(
            job_id,
            {
                "status": "COMPLETED",
                "outputKey": out_key,
                "outputWidth": result.width,
                "outputHeight": result.height,
                "durationMs": duration_ms,
            },
        )
        return {
            "ok": True,
            "outputKey": out_key,
            "in": (in_w, in_h),
            "out": (result.width, result.height),
            "durationMs": duration_ms,
        }
    except Exception as e:
        duration_ms = int((time.time() - started) * 1000)
        tb = traceback.format_exc(limit=5)
        _notify(
            job_id,
            {
                "status": "FAILED",
                "error": str(e)[:500],
                "durationMs": duration_ms,
            },
        )
        # Don't swallow — Celery records it for inspection.
        return {"ok": False, "error": str(e), "tb": tb}
