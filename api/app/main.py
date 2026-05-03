from __future__ import annotations

import io
import mimetypes
import os
from pathlib import Path

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, RedirectResponse, Response
from PIL import Image
from pydantic import BaseModel

from .config import get_settings
from .pipelines import list_pipelines
from .public_api import router as public_router
from .storage import storage, hash_bytes, make_key
from .celery_app import celery

app = FastAPI(
    title="imageupscalar API",
    version="0.1.0",
    description=(
        "Free AI image upscaler — internal endpoints used by the Next.js "
        "frontend, plus a public /api/v1/* developer API."
    ),
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(public_router)


@app.get("/health")
def health():
    return {"ok": True, "pipelines": list_pipelines()}


# --------------------------------------------------------------------------
# Internal endpoints — protected by INTERNAL_API_TOKEN, called from Next.js
# --------------------------------------------------------------------------


def _check_internal(x_internal_token: str | None) -> None:
    if x_internal_token != get_settings().internal_api_token:
        raise HTTPException(status_code=401, detail="unauthorized")


@app.post("/internal/upload")
async def internal_upload(
    file: UploadFile = File(...),
    x_internal_token: str | None = Header(default=None),
):
    _check_internal(x_internal_token)
    settings = get_settings()
    data = await file.read()
    if len(data) > settings.max_file_size_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail="file too large")
    h = hash_bytes(data)
    ext = Path(file.filename or "upload.png").suffix.lower() or ".png"
    key = make_key("inputs", h, ext)
    storage.put_bytes(key, data, file.content_type or "image/png")
    width = height = None
    try:
        with Image.open(io.BytesIO(data)) as img:
            width, height = img.size
    except Exception:
        pass
    return {
        "key": key,
        "hash": h,
        "size": len(data),
        "width": width,
        "height": height,
    }


class JobIn(BaseModel):
    jobId: str
    pipeline: str
    inputKey: str
    options: dict | None = None


@app.post("/internal/jobs")
def internal_enqueue_job(
    body: JobIn,
    x_internal_token: str | None = Header(default=None),
):
    _check_internal(x_internal_token)
    if body.pipeline not in list_pipelines():
        raise HTTPException(status_code=400, detail="invalid pipeline")
    task = celery.send_task(
        "app.tasks.process_job",
        kwargs={
            "job_id": body.jobId,
            "pipeline": body.pipeline,
            "input_key": body.inputKey,
        },
        queue="upscale",
    )
    return {"ok": True, "taskId": task.id}


class DeleteIn(BaseModel):
    keys: list[str]


@app.post("/internal/delete")
def internal_delete(
    body: DeleteIn,
    x_internal_token: str | None = Header(default=None),
):
    _check_internal(x_internal_token)
    storage.delete([k for k in body.keys if k])
    return {"ok": True}


# --------------------------------------------------------------------------
# Public file delivery (when storage is local). When using R2, prefer
# r2_public_base_url + Cloudflare cache; the route below remains as a fallback
# for development and self-hosted deployments.
# --------------------------------------------------------------------------


@app.get("/files/{key:path}")
def files(key: str):
    settings = get_settings()
    if settings.use_r2:
        url = storage.public_url(key)  # type: ignore[attr-defined]
        return RedirectResponse(url=url, status_code=302)
    # local
    base = Path(settings.storage_local_dir).resolve()
    p = (base / key).resolve()
    if not str(p).startswith(str(base)):
        raise HTTPException(status_code=400, detail="invalid path")
    if not p.exists():
        raise HTTPException(status_code=404, detail="not found")
    mime, _ = mimetypes.guess_type(str(p))
    return FileResponse(p, media_type=mime or "application/octet-stream")
