# Deployment

## Production stack

* **Frontend** — Vercel
* **Backend (FastAPI + worker)** — Railway, Render, or Fly.io
* **Database** — Supabase Postgres (Prisma-compatible)
* **Object storage** — Cloudflare R2 (S3-compatible)
* **Redis** — Upstash (REST + redis-cli compatible)

Everything fits on the providers' free tiers for low-traffic instances.

## Step-by-step

### 1. Database (Supabase)

1. Create a Supabase project.
2. Copy the **Pooled Transaction-mode** connection string into `DATABASE_URL`
   and the direct (non-pooled) one into `DIRECT_URL`. Append
   `?pgbouncer=true&connection_limit=1` to `DATABASE_URL`.
3. Run `cd web && npx prisma db push && npx prisma db seed`.

### 2. Storage (Cloudflare R2)

1. Create an R2 bucket called `imageupscalar` (or anything).
2. Generate an R2 API token; copy the access key, secret, and account ID into
   `.env`.
3. (Optional) attach a Cloudflare custom domain to the bucket and set
   `R2_PUBLIC_BASE_URL` so output images can be served straight from R2.

### 3. Redis (Upstash)

1. Create a Redis database in Upstash.
2. Copy the redis-cli URL into `REDIS_URL`.
3. Copy the REST URL/token into `UPSTASH_REDIS_REST_URL` /
   `UPSTASH_REDIS_REST_TOKEN` (used by the rate limiter).

### 4. Frontend (Vercel)

1. Import the repo on Vercel. Set the **Root Directory** to `web`.
2. Build command: `npm run build`. Install command: `npm install`.
3. Environment variables: copy from `.env.example` (DATABASE_URL,
   NEXTAUTH_*, GOOGLE_*, RESEND_*, INTERNAL_API_TOKEN, API_BASE_URL,
   NEXT_PUBLIC_API_BASE_URL, R2_*, UPSTASH_*, ADMIN_EMAILS).
4. Deploy.

### 5. Backend & worker (Railway)

The repo includes a Dockerfile under `api/`. Two services off the same image:

| Service | Start command |
|---------|---------------|
| `api`    | `uvicorn app.main:app --host 0.0.0.0 --port 8000` |
| `worker` | `celery -A app.celery_app worker -l info -Q default,upscale` |

Both need the same environment variables — at minimum:
`DATABASE_URL`, `REDIS_URL`, `INTERNAL_API_TOKEN`, `WEB_BASE_URL`,
`R2_*`, and `AI_BACKEND=real` once you've installed the `[ai]` extra
(`pip install -e .[ai]` inside the worker container).

For real-AI mode, prefer a worker with at least 4 GB RAM and ideally an
NVIDIA GPU (CUDA). The pipelines run on CPU in `stub` mode out of the box.

### 6. Smoke test

```
curl -X POST https://your-vercel-domain/api/v1/upscale \
  -H "Authorization: Bearer iuk_xxx" \
  -F "file=@./test.png" \
  -F "pipeline=UPSCALE_2X"
```

Expect a JSON `{ "id": "...", "status": "PENDING" }`. Poll
`/api/v1/status/{id}` until `COMPLETED`, then GET `/api/v1/download/{id}`.
