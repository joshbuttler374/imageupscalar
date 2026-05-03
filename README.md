# imageupscalar

A free, fast, and self-hostable AI image-upscaling SaaS.
Upload an image (or a batch of up to 20), pick an enhancement
pipeline, and download a higher-resolution result. No paywalls, no
credits, no ads — fair-use rate limiting only.

> Built from the spec in [`docs/blueprint.md`](docs/blueprint.md). Inspired by imgupscaler.ai
> but redesigned to be 100% free, transparent, batch-friendly, GFPGAN-correct,
> and fully editable by non-technical admins.

## Features

| Capability | Notes |
|------------|-------|
| **2× / 4× upscaling** | Real-ESRGAN x2plus / x4plus with a PIL Lanczos fallback for CI/dev |
| **Batch processing** | 10 images for guests, 20 for signed-in users |
| **Before/after slider** | Interactive comparison on every result |
| **Background remover** | `rembg` (U²-Net) |
| **Face enhancement** | GFPGAN v1.4 — applied *after* upscale for proper sharpness |
| **Old-photo restoration** | DeOldify + denoise + upscale pipeline |
| **Sharpening** | Standalone unsharp-mask pass |
| **Manual delete** | One-click hard-delete from history & R2 |
| **Public API** | `/api/v1/upscale`, `/status/{id}`, `/download/{id}` with API keys |
| **Rate limiting** | Per-IP for guests, per-user for accounts, per-key for API |
| **Admin CMS** | WordPress-like editor for hero, features, banners, examples, toggles |
| **Auth (optional)** | Google OAuth + email magic-link via Resend; guest mode supported |
| **Dark theme** | `#0B0F19` background, glassmorphism, purple/blue accent gradient |

## Architecture

There are two supported deployment shapes, both 100% free.

### A. Vercel-only (recommended for free tier — zero servers)

```
┌──────────────────────┐         ┌──────────────────────┐
│  Vercel Function     │  Prisma │  Supabase            │
│  (Next.js + sharp)   │────────▶│  Postgres + Storage  │
└──────────────────────┘         └──────────────────────┘
```

* Image processing runs **synchronously inside the Next.js API route** using
  `sharp` (Lanczos upscale, sharpen, restore, face-enhance stub). No separate
  worker, no queue, no Redis.
* Storage is **Supabase Storage** (1GB free) for input/output blobs and
  **Supabase Postgres** (500MB free) for everything else.
* Suitable for the upscale / sharpen / restore / face-enhance pipelines. The
  background-removal pipeline is gated behind shape B because it needs a real
  segmentation model.

### B. Self-hosted with Real-ESRGAN / GFPGAN / rembg (advanced)

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ Next.js  │───▶│ FastAPI  │───▶│  Redis   │───▶│  Celery  │
│  (web)   │    │  (api)   │    │  Queue   │    │ Workers  │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
     │                │                                │
     │                ▼                                ▼
     │          ┌──────────┐                    ┌──────────┐
     └─────────▶│ Postgres │                    │   R2 /   │
        Prisma  │ Supabase │                    │  local   │
                └──────────┘                    └──────────┘
```

* **`web/`** — Next.js 14 App Router. Public site, auth, dashboard, **admin CMS**,
  Prisma ORM, NextAuth. With `API_BASE_URL` unset (the default), the upload
  route processes images locally via `sharp`. With `API_BASE_URL` pointing at a
  FastAPI deploy, it forwards to the queue instead.
* **`api/`** — FastAPI service. Exposes the public developer API
  (`/api/v1/upscale|status|download`), accepts uploads, enqueues Celery tasks.
* **`worker/`** — Celery worker entrypoint. Loads the AI pipelines (Real-ESRGAN,
  GFPGAN, rembg, DeOldify) when the `[ai]` extra is installed and processes
  jobs off the Redis queue.

## Quickstart (local)

```bash
git clone https://github.com/joshbuttler374/imageupscalar.git
cd imageupscalar
cp .env.example .env
# fill in DATABASE_URL, NEXTAUTH_SECRET, INTERNAL_API_TOKEN at minimum

# 1. start redis (or use Upstash URL in .env)
docker compose up -d redis

# 2. web
cd web
npm install
npx prisma generate
npx prisma db push          # creates tables
npx prisma db seed          # seeds default CMS content
npm run dev                 # http://localhost:3000

# 3. api (separate shell)
cd ../api
python -m venv .venv && source .venv/bin/activate
pip install -e .
uvicorn app.main:app --reload --port 8000

# 4. worker (separate shell)
cd ../api
source .venv/bin/activate
celery -A app.celery_app worker -l info
```

The frontend talks to FastAPI via `API_BASE_URL`. Without Cloudflare R2 creds,
files are stored at `./storage/` and served from FastAPI directly.

## Deployment

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for step-by-step instructions
covering:

* **Vercel** — frontend (zero-config; reads `web/`)
* **Railway / Render** — `api` + `worker` containers
* **Supabase** — Postgres + Storage (or Cloudflare R2)
* **Upstash** — managed Redis

## Admin CMS

The platform is **WordPress-like** for non-technical admins. Sign in with
an email listed in `ADMIN_EMAILS`, then visit `/admin`. From there you can:

* Edit hero copy, CTAs, and SEO meta tags
* Manage the features grid (icon, title, description, enabled toggle)
* Add / remove example before/after pairs on the landing page
* Toggle individual AI pipelines on or off
* Publish a banner / announcement strip
* View usage stats (jobs/day, guest vs user, models, latency)
* Manage user accounts and API keys

See [`docs/ADMIN.md`](docs/ADMIN.md).

## Public API

```
POST /api/v1/upscale       # multipart upload, returns { job_id }
GET  /api/v1/status/{id}   # { status, output_url, error }
GET  /api/v1/download/{id} # 302 to signed URL
```

See [`docs/API.md`](docs/API.md) for full auth / rate-limit semantics and
client examples (curl, Python, JS).

## License

MIT.
