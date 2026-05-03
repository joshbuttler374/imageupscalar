"""Storage adapter — Cloudflare R2 (S3-compatible) when configured, otherwise
local filesystem under `storage/`.

All keys are stored verbatim (no prefixing) so the same key works across
backends. Both modes expose: put_bytes, get_bytes, delete, exists, public_url.
"""

from __future__ import annotations

import hashlib
import os
from pathlib import Path
from typing import Iterable

import boto3
from botocore.client import Config as BotoConfig

from .config import get_settings


def _hash_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


class _R2:
    def __init__(self, settings) -> None:
        endpoint = f"https://{settings.r2_account_id}.r2.cloudflarestorage.com"
        self._client = boto3.client(
            "s3",
            endpoint_url=endpoint,
            aws_access_key_id=settings.r2_access_key_id,
            aws_secret_access_key=settings.r2_secret_access_key,
            config=BotoConfig(signature_version="s3v4"),
            region_name="auto",
        )
        self._bucket = settings.r2_bucket
        self._public = settings.r2_public_base_url

    def put_bytes(self, key: str, data: bytes, content_type: str | None = None) -> None:
        kwargs = {"Bucket": self._bucket, "Key": key, "Body": data}
        if content_type:
            kwargs["ContentType"] = content_type
        self._client.put_object(**kwargs)

    def get_bytes(self, key: str) -> bytes:
        r = self._client.get_object(Bucket=self._bucket, Key=key)
        return r["Body"].read()

    def delete(self, keys: Iterable[str]) -> None:
        objs = [{"Key": k} for k in keys if k]
        if not objs:
            return
        self._client.delete_objects(Bucket=self._bucket, Delete={"Objects": objs})

    def exists(self, key: str) -> bool:
        try:
            self._client.head_object(Bucket=self._bucket, Key=key)
            return True
        except Exception:
            return False

    def public_url(self, key: str) -> str:
        if self._public:
            return f"{self._public.rstrip('/')}/{key}"
        return self._client.generate_presigned_url(
            "get_object",
            Params={"Bucket": self._bucket, "Key": key},
            ExpiresIn=3600,
        )


class _Local:
    def __init__(self, root: str) -> None:
        self.root = Path(root)
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        # keys contain slashes already; sanitize traversal attempts
        safe = key.replace("..", "")
        p = self.root / safe
        p.parent.mkdir(parents=True, exist_ok=True)
        return p

    def put_bytes(self, key: str, data: bytes, content_type: str | None = None) -> None:
        self._path(key).write_bytes(data)

    def get_bytes(self, key: str) -> bytes:
        return self._path(key).read_bytes()

    def delete(self, keys: Iterable[str]) -> None:
        for k in keys:
            if not k:
                continue
            try:
                self._path(k).unlink()
            except FileNotFoundError:
                pass

    def exists(self, key: str) -> bool:
        return self._path(key).exists()

    def public_url(self, key: str) -> str:
        # served by FastAPI static
        return f"/files/{key}"


_settings = get_settings()
storage = _R2(_settings) if _settings.use_r2 else _Local(_settings.storage_local_dir)


def hash_bytes(data: bytes) -> str:
    return _hash_bytes(data)


def make_key(prefix: str, hash_: str, ext: str) -> str:
    return f"{prefix}/{hash_[:2]}/{hash_[2:4]}/{hash_}{ext}"
