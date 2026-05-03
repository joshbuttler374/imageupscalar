# Public API

Base URL: `https://your-domain/api/v1`

All endpoints accept an `Authorization: Bearer iuk_xxx` header. Get a key
from `/account/api-keys` after signing in.

## POST /upscale

Multipart upload. Returns `{ id, status }` immediately; the job runs
asynchronously in the worker queue.

### Form fields

| Field | Type | Description |
|-------|------|-------------|
| `file` | File | The image to process (JPG, PNG, WebP) |
| `pipeline` | String | One of `UPSCALE_2X`, `UPSCALE_4X`, `FACE_ENHANCE`, `BG_REMOVE`, `RESTORE`, `SHARPEN` |

### Examples

```bash
curl -X POST https://your-host/api/v1/upscale \
  -H "Authorization: Bearer iuk_xxx" \
  -F "file=@photo.jpg" \
  -F "pipeline=UPSCALE_4X"
# => { "id": "clxyz...", "status": "PENDING" }
```

```python
import requests
r = requests.post(
    "https://your-host/api/v1/upscale",
    headers={"Authorization": "Bearer iuk_xxx"},
    files={"file": open("photo.jpg", "rb")},
    data={"pipeline": "UPSCALE_4X"},
)
print(r.json())
```

## GET /status/{id}

```json
{
  "id": "clxyz",
  "status": "COMPLETED",
  "pipeline": "UPSCALE_4X",
  "outputKey": "outputs/ab/cd/abcdef.png",
  "error": null,
  "createdAt": "2026-05-01T00:00:00Z",
  "completedAt": "2026-05-01T00:00:08Z"
}
```

Possible `status` values: `PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`.

## GET /download/{id}

Streams the processed image bytes (or 302-redirects to a public R2 URL when
configured). Returns 409 if the job isn't done yet.

## Rate limiting

Default: **1,000 requests/hour** per API key. Tune from `/admin/pipelines`.
Limits are exposed via headers:

```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 998
```

When exceeded, the response is `429 Too Many Requests`.

## Errors

| Status | Meaning |
|--------|---------|
| 400 | Invalid pipeline / missing file |
| 401 | Missing or invalid API key |
| 409 | Tried to download before completion |
| 413 | File too large |
| 429 | Rate limit exceeded |
| 503 | Auth backend unreachable |
