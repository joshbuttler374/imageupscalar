---
title: imageupscalar
emoji: 🖼️
colorFrom: purple
colorTo: blue
sdk: gradio
sdk_version: 4.44.0
app_file: app.py
pinned: false
license: mit
short_description: Real-ESRGAN + GFPGAN + RMBG for the imageupscalar Vercel app
---

# imageupscalar — reference Hugging Face Space

This Space gives your free Vercel imageupscalar deploy a real Real-ESRGAN +
GFPGAN + RMBG backend at $0/mo.

## Deploy

1. Sign up at https://huggingface.co (no credit card required).
2. Click **New Space** → name it `imageupscalar` → SDK **Gradio** → Hardware
   **CPU basic** (free) or **ZeroGPU** (free, GPU-backed, requires HF Pro
   trial which is free for 1 month) → **Public**.
3. Copy `app.py`, `requirements.txt`, and this `README.md` into the Space's
   repo (drag-drop in the web UI works fine).
4. Wait for the Space to build (~2–5 min) and confirm the Gradio UI loads at
   `https://<user>-imageupscalar.hf.space`.

## Wire it into Vercel

In your Vercel project's Environment Variables:

```
HF_SPACE_URL=https://<user>-imageupscalar.hf.space
```

Optional — different Spaces per pipeline (e.g. dedicate a smaller Space to
`bg` to save GPU minutes):

```
HF_SPACE_URL_UPSCALE=https://<user>-imageupscalar.hf.space
HF_SPACE_URL_FACE=https://<user>-imageupscalar.hf.space
HF_SPACE_URL_BG=https://<user>-rembg.hf.space
```

If your Space is private, also set `HF_TOKEN`.

The Vercel function will detect the env var and route uploads through the
Space; on cold-start (Space sleeping) it falls back to the local sharp
pipeline so users never see a 5xx.

## Caveats

* **Cold start**: free Spaces sleep after ~30 min idle. First request after
  sleep can take 30s–60s. Subsequent requests are GPU-fast. ZeroGPU has
  longer cold-starts (~60s) but free unlimited GPU time once warm.
* **Free CPU tier**: 16GB RAM, 2 vCPU. Real-ESRGAN x2 on a 1024×1024 image
  takes ~10s. x4 on the same image takes ~30s. ZeroGPU does both in <2s.
* **Concurrency**: free Spaces serialise requests. For multi-user traffic,
  upgrade to a persistent GPU Space (~$0.40/h on demand) or duplicate the
  Space.
