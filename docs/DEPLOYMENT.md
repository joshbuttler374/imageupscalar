# Deployment

The repo supports two deployment shapes, both 100% free. Pick one.

## Shape A — Vercel-only (recommended, $0/mo, no card required)

You only need two free accounts: **Vercel** (frontend + serverless function) and
**Supabase** (Postgres + Object Storage). Image processing runs synchronously
inside the Vercel function using `sharp`, so there's no separate FastAPI/Celery
host to operate.

### 1. Supabase (free, no credit card)

1. Sign up at https://supabase.com and create a new project named
   `imageupscalar`. Pick a region close to your Vercel region.
2. **Database → Connection string → URI** — copy the *pooled* connection string.
   It looks like:
   ```
   postgresql://postgres.xxxxx:PASSWORD@aws-0-region.pooler.supabase.com:6543/postgres
   ```
   This is your `DATABASE_URL`. Append `?pgbouncer=true&connection_limit=1`.
3. **Database → Connection string → URI (Direct)** — copy the *direct* connection
   string (port 5432). This is `DIRECT_URL`. Used by Prisma for migrations.
4. **Project Settings → API** — copy the **service_role** key. This is
   `SUPABASE_SERVICE_ROLE_KEY`.  Copy the **Project URL** as `SUPABASE_URL`.
5. **Storage → New bucket** — name it `imageupscalar` and tick "Public bucket"
   so processed images are downloadable via signed-public URLs.

Run the schema + seed (locally, against the new DB):
```bash
cd web
DATABASE_URL=... DIRECT_URL=... npx prisma db push
DATABASE_URL=... DIRECT_URL=... npx prisma db seed
```

### 2. Vercel

1. Connect this repo as a project in https://vercel.com (root directory: `web`).
2. **Project Settings → Environment Variables** — add:
   ```
   DATABASE_URL=postgresql://...?pgbouncer=true&connection_limit=1
   DIRECT_URL=postgresql://...
   SUPABASE_URL=https://xxxx.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
   SUPABASE_BUCKET=imageupscalar
   NEXTAUTH_SECRET=$(openssl rand -base64 32)
   NEXTAUTH_URL=https://your-vercel-domain.vercel.app
   INTERNAL_API_TOKEN=$(openssl rand -hex 32)
   ADMIN_EMAILS=you@example.com
   # leave API_BASE_URL UNSET to use the in-Vercel sharp pipeline
   ```
3. (Optional) Add `GOOGLE_CLIENT_ID/SECRET` and `RESEND_API_KEY/EMAIL_FROM` to
   enable login. Without them, the app stays in guest mode (still fully usable).
4. Deploy. The build runs `prisma generate` automatically.

### 3. Verify

```bash
curl -X POST -F "pipeline=UPSCALE_2X" -F "file=@photo.jpg" \
  https://your-domain.vercel.app/api/jobs
# → 200 OK with { id, status: "COMPLETED", outputUrl, outputDataUrl, ... }
```

### Caveats of shape A

* The `BG_REMOVE` pipeline is **disabled by default** — it needs a real
  segmentation model. Stay on shape A or switch to shape B once you self-host.
* Vercel Hobby has a 60s function timeout and 1024MB memory. 4× upscale of a
  ~5MP image fits comfortably; 4× upscale of a 25MP image will time out. If you
  expect very large inputs, lower `limits.maxFileSizeMb` in `/admin/pipelines`.
* All processing is CPU-only; quality is `sharp`'s Lanczos3 + unsharp mask. For
  Real-ESRGAN-grade results, switch to shape B.

---

## Shape B — Self-hosted FastAPI + Celery + GPU/CPU worker

Use this if you want the genuine Real-ESRGAN, GFPGAN, rembg, and DeOldify
pipelines.

### Stack

* **Frontend** — Vercel
* **Backend (FastAPI + worker)** — Fly.io, Railway, Render, or your own box
* **Database** — Supabase Postgres
* **Object storage** — Cloudflare R2 (S3-compatible)
* **Redis** — Upstash REST or self-hosted

### Steps

1. Repeat shape A steps 1 & 2.
2. Cloudflare R2: create a bucket, generate an API token, set
   `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`,
   `R2_PUBLIC_URL` in both Vercel **and** the API host.
3. Upstash: create a Redis instance, copy the connection URL into `REDIS_URL`
   on the API host.
4. Deploy `api/` to your chosen backend host. Build command:
   ```bash
   pip install -e .[ai]   # ~2GB, includes torch + realesrgan + gfpgan + rembg
   ```
   Run two processes:
   * Web: `uvicorn app.main:app --host 0.0.0.0 --port 8000`
   * Worker: `celery -A app.celery_app worker -l info -Q upscale`
5. Set `API_BASE_URL=https://your-api-host` and a matching `INTERNAL_API_TOKEN`
   on Vercel. The Next.js upload route detects `API_BASE_URL` and forwards to
   FastAPI instead of running sharp locally.
6. Toggle `BG_REMOVE: true` in `/admin/pipelines`.

### Worker image size note

The full `[ai]` extra pulls ~2GB of model weights on first run. Render's free
tier has 1GB RAM and will OOM on the bigger models. Either:

* Use Fly.io's pay-as-you-go tier (cheap; ~$3/mo for a 1GB-RAM VM).
* Restrict the worker to `UPSCALE_2X` and `SHARPEN` only by editing
  `api/app/pipelines/__init__.py` to skip the heavyweight imports.
* Run the worker on a Hugging Face Space with ZeroGPU (free, GPU-backed).
