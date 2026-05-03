# Admin CMS

The admin panel lives at `/admin` and is gated by the `ADMIN` role. To
bootstrap the first admin, set `ADMIN_EMAILS` in `.env` to a comma-separated
list of email addresses. Anyone in that list will be promoted to `ADMIN` the
first time they sign in.

## Sections

| Path | Purpose |
|------|---------|
| `/admin` | Live stats — total jobs, completed/failed, users, last 7 days, pipeline mix |
| `/admin/content` | Edit any text content block (hero, SEO meta, footer CTA) as JSON |
| `/admin/features` | Manage the homepage feature grid (icon, title, description, order, enabled) |
| `/admin/banners` | One global announcement strip, toggleable |
| `/admin/examples` | Before/after example pairs shown on the landing page |
| `/admin/pipelines` | Toggle each AI pipeline on/off and tune rate limits |
| `/admin/users` | List users, promote/demote ADMIN role |
| `/admin/jobs` | Recent jobs across the platform with status |

## Editing copy without code

The hero and SEO blocks are JSON — for example, `hero` looks like:

```json
{
  "eyebrow": "100% free, no credits, no paywalls",
  "title": "Upscale images with AI — without the bullshit.",
  "subtitle": "Drag, drop, done…",
  "ctaPrimary": { "label": "Upload an image", "href": "/upload" },
  "ctaSecondary": { "label": "Read the API docs", "href": "/api-docs" }
}
```

Edit the JSON, hit Save, and the change is live immediately (no redeploy
required — pages read from Postgres on each request).

## Adding a new content block

1. Visit `/admin/content`.
2. Scroll to the **Create new block** card.
3. Pick a key (e.g. `legal.privacy`) and provide JSON.
4. Reference it in your code via `getContent("legal.privacy", fallback)`.

## Pipeline toggles

The toggles on `/admin/pipelines` write to the `pipelines.enabled` setting
key. The Upload Studio reads it on every request, so disabled pipelines
disappear from the dropdown immediately.

## Limits

The same page lets you tune:
- guest / user / API key per-hour rate limits
- max batch size for guests and users
- max file size in MB

Changes apply to new requests immediately; in-flight jobs are unaffected.
