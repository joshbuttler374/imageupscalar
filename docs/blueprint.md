# Blueprint summary

This document captures the requirements that drove the build, sourced from
the user-attached `imgupscaler_analysis_report.docx` and the user's overrides
in the original task brief.

## Hard requirements

* **Free for users.** No credits, payments, or subscriptions.
* **Open feature set.** All AI tools (upscale, face, bg, restore, sharpen)
  available to every user, including guests.
* **Editable.** A WordPress-like admin panel must let non-developers edit the
  hero, features, banners, examples, pipeline toggles, and rate limits.
* **Dark theme.** `#0B0F19` background, `#111827` cards, purple/blue accent.
* **Public API.** API keys + per-key rate limit + an `/api-docs` page.
* **Production-ready.** Vercel + Railway/Render + R2 + Supabase + Upstash —
  all on free or low-cost tiers.

## Critical pain points to fix (from the report)

| Pain point | Fix |
|-----------|-----|
| Batch limit at 5 | 10 (guest) / 20 (user) configurable from `/admin/pipelines` |
| Misleading free tier | All features free, no credits, no ads |
| Bias on minority faces | GFPGAN runs after upscale; pipeline order is correct |
| No API access | Public `/api/v1/*` with API keys |
| Slow under load | Async Celery queue + cache by input hash + worker concurrency |
| No manual delete | One-click delete on history & upload pages, hard-deletes from R2 |

## Non-goals

* Mobile app (out of scope for the initial build).
* CodeFormer / Triton / SwinIR (room left in the pipeline registry — easy to
  add later).
