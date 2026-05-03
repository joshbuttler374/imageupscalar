"""Public developer API (`/api/v1/*`).

Authenticated with API keys (Bearer iuk_xxx). The keys live in the Next.js
Postgres DB; we proxy auth through a Next.js-side endpoint so this service
remains stateless w.r.t. application data.
"""

from __future__ import annotations

import io
import time
from pathlib import Path
from typing import Any

import httpx
from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import RedirectResponse, Response
from PIL import Image
from pydantic import BaseModel

from .celery_app import celery
from .config import get_settings
from .pipelines import list_pipelines
from .storage import storage, hash_bytes, make_key

router = APIRouter(prefix="/api/v1")

# In-memory rate-limit fallback (per-process). For production use Upstash via
# the Next.js layer, but this keeps single-instance deployments safe.
_buckets: dict[str, dict[str, Any]] = {}
_DEFAULT_LIMIT = 1000  # per hour


def _rl_check(key: str, limit: int) -> tuple[bool, int]:
    now = time.time()
    bucket = _buckets.get(key)
    if not bucket or bucket["reset"] < now:
        _buckets[key] = {"count": 1, "reset": now + 3600}
        return True, limit - 1
    if bucket["count"] >= limit:
        return False, 0
    bucket["count"] += 1
    return True, limit - bucket["count"]


async def _resolve_api_key(req: Request) -> dict[str, Any]:
    settings = get_settings()
    auth = req.headers.get("authorization", "")
    if not auth:
        raise HTTPException(status_code=401, detail="missing api key")
    # Defer to Next.js for the lookup. This keeps the Postgres schema in one
    # place and gives the worker code zero direct DB knowledge.
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.post(
                f"{settings.web_base_url}/api/internal/api-key/resolve",
                headers={"x-internal-token": settings.internal_api_token},
                json={"authorization": auth},
            )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="invalid api key")
        return r.json()
    except httpx.HTTPError:
        raise HTTPException(status_code=503, detail="auth backend unreachable")


@router.post("/upscale")
async def upscale(
    request: Request,
    file: UploadFile = File(...),
    pipeline: str = Form("UPSCALE_2X"),
):
    if pipeline not in list_pipelines():
        raise HTTPException(status_code=400, detail="invalid pipeline")
    apikey = await _resolve_api_key(request)
    rl_key = f"api:{apikey['id']}"
    ok, remaining = _rl_check(rl_key, apikey.get("rateLimit", _DEFAULT_LIMIT))
    if not ok:
        raise HTTPException(status_code=429, detail="rate limit exceeded")

    settings = get_settings()
    data = await file.read()
    if len(data) > settings.max_file_size_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail="file too large")
    h = hash_bytes(data)
    ext = Path(file.filename or "upload.png").suffix.lower() or ".png"
    key = make_key("inputs", h, ext)
    storage.put_bytes(key, data, file.content_type or "image/png")

    # Record the job in Next.js so it shows up in the dashboard.
    async with httpx.AsyncClient(timeout=5.0) as client:
        r = await client.post(
            f"{settings.web_base_url}/api/internal/api-job",
            headers={"x-internal-token": settings.internal_api_token},
            json={
                "apiKeyId": apikey["id"],
                "userId": apikey["userId"],
                "pipeline": pipeline,
                "inputKey": key,
                "inputHash": h,
                "fileSize": len(data),
            },
        )
    if r.status_code != 200:
        raise HTTPException(status_code=500, detail="failed to create job record")
    job_id = r.json()["id"]

    celery.send_task(
        "app.tasks.process_job",
        kwargs={"job_id": job_id, "pipeline": pipeline, "input_key": key},
        queue="upscale",
    )
    headers = {
        "X-RateLimit-Limit": str(apikey.get("rateLimit", _DEFAULT_LIMIT)),
        "X-RateLimit-Remaining": str(remaining),
    }
    return Response(
        content=f'{{"id":"{job_id}","status":"PENDING"}}',
        media_type="application/json",
        headers=headers,
    )


@router.get("/status/{job_id}")
async def status(job_id: str, request: Request):
    apikey = await _resolve_api_key(request)
    settings = get_settings()
    async with httpx.AsyncClient(timeout=5.0) as client:
        r = await client.get(
            f"{settings.web_base_url}/api/internal/job/{job_id}",
            headers={"x-internal-token": settings.internal_api_token},
            params={"apiKeyId": apikey["id"]},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=r.status_code, detail=r.text)
    return r.json()


@router.get("/download/{job_id}")
async def download(job_id: str, request: Request):
    apikey = await _resolve_api_key(request)
    settings = get_settings()
    async with httpx.AsyncClient(timeout=5.0) as client:
        r = await client.get(
            f"{settings.web_base_url}/api/internal/job/{job_id}",
            headers={"x-internal-token": settings.internal_api_token},
            params={"apiKeyId": apikey["id"]},
        )
    if r.status_code != 200:
        raise HTTPException(status_code=r.status_code, detail=r.text)
    job = r.json()
    if job.get("status") != "COMPLETED" or not job.get("outputKey"):
        raise HTTPException(status_code=409, detail="job not complete")
    if settings.use_r2:
        return RedirectResponse(
            url=storage.public_url(job["outputKey"]),  # type: ignore[attr-defined]
            status_code=302,
        )
    data = storage.get_bytes(job["outputKey"])
    return Response(content=data, media_type="image/png")
