// Replicate provider — calls Real-ESRGAN / GFPGAN / RMBG via the Replicate
// HTTP API. Activates only when `REPLICATE_API_TOKEN` is set.
//
// Models used:
//   - `nightmareai/real-esrgan` — upscale + face_enhance
//   - `tencentarc/gfpgan`       — face restoration (preferred for FACE_ENHANCE)
//   - `cjwbw/rembg`             — background removal
//
// Replicate has a free trial credit (~$0.30/mo); after that it's pay-as-you-go
// at ~$0.0023/run for Real-ESRGAN. We let the user opt in by setting the token
// — without it, we don't make any external calls.

import type { PipelineName, PipelineResult } from "../pipelines";
import sharp from "sharp";

const TOKEN_ENV = "REPLICATE_API_TOKEN";
// Allow operators to override the model versions via env without redeploying
// code. Defaults pinned to known-working versions as of late 2024.
const MODEL_REAL_ESRGAN =
  process.env.REPLICATE_REAL_ESRGAN ??
  "nightmareai/real-esrgan:f121d640bd286e1fdc67f9799164c1d5be36ff74576ee11c803ae5b665dd46aa";
const MODEL_GFPGAN =
  process.env.REPLICATE_GFPGAN ??
  "tencentarc/gfpgan:0fbacf7afc6c144e5be9767cff80f25aff23e52b0708f17e20f9879b2f21516c";
const MODEL_REMBG =
  process.env.REPLICATE_REMBG ??
  "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003";

const POLL_TIMEOUT_MS = Number(process.env.REPLICATE_TIMEOUT_MS ?? 55_000);
const POLL_INTERVAL_MS = 1_500;

export async function tryReplicate(
  name: PipelineName,
  input: Buffer,
  scale: number,
): Promise<PipelineResult | null> {
  const token = process.env[TOKEN_ENV];
  if (!token) return null;

  const dataUrl = `data:image/png;base64,${input.toString("base64")}`;

  let modelVersion: string;
  let modelInput: Record<string, unknown>;

  switch (name) {
    case "UPSCALE_2X":
    case "UPSCALE_4X":
      modelVersion = MODEL_REAL_ESRGAN;
      modelInput = {
        image: dataUrl,
        scale,
        face_enhance: false,
      };
      break;
    case "FACE_ENHANCE":
      modelVersion = MODEL_GFPGAN;
      modelInput = {
        img: dataUrl,
        version: "v1.4",
        scale: scale,
      };
      break;
    case "BG_REMOVE":
      modelVersion = MODEL_REMBG;
      modelInput = { image: dataUrl };
      break;
    case "RESTORE":
      // Replicate doesn't have a single "restore" model — combine GFPGAN
      // (denoise + face-aware) with the upscale step inside its `scale` arg.
      modelVersion = MODEL_GFPGAN;
      modelInput = {
        img: dataUrl,
        version: "v1.4",
        scale: 2,
      };
      break;
    case "SHARPEN":
      // Sharpen is local-only; no need to spend Replicate credits on it.
      return null;
  }

  const version = modelVersion.includes(":")
    ? modelVersion.split(":")[1]
    : modelVersion;

  // Create prediction
  const createRes = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ version, input: modelInput }),
  });
  if (!createRes.ok) {
    throw new Error(`replicate create failed: ${createRes.status} ${await createRes.text()}`);
  }
  const created = (await createRes.json()) as {
    id: string;
    urls: { get: string };
  };

  // Poll until done or timeout
  const deadline = Date.now() + POLL_TIMEOUT_MS;
  let prediction: {
    status: string;
    output?: string | string[];
    error?: string;
  } | null = null;
  while (Date.now() < deadline) {
    await sleep(POLL_INTERVAL_MS);
    const pollRes = await fetch(created.urls.get, {
      headers: { Authorization: `Token ${token}` },
    });
    if (!pollRes.ok) {
      throw new Error(`replicate poll failed: ${pollRes.status}`);
    }
    prediction = (await pollRes.json()) as {
      status: string;
      output?: string | string[];
      error?: string;
    };
    if (prediction.status === "succeeded") break;
    if (prediction.status === "failed" || prediction.status === "canceled") {
      throw new Error(`replicate ${prediction.status}: ${prediction.error ?? "unknown"}`);
    }
  }

  if (!prediction || prediction.status !== "succeeded") {
    throw new Error("replicate timed out");
  }

  const outputUrl = Array.isArray(prediction.output)
    ? prediction.output[0]
    : prediction.output;
  if (!outputUrl) throw new Error("replicate returned no output");

  // Download result
  const imgRes = await fetch(outputUrl);
  if (!imgRes.ok) throw new Error(`replicate output fetch failed: ${imgRes.status}`);
  const arrayBuf = await imgRes.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);

  // Get dimensions back from sharp; treat the model output as the source of
  // truth for size since some models add an alpha channel etc.
  const meta = await sharp(buffer).metadata();
  return {
    buffer,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: (meta.format === "jpeg" ? "jpeg" : "png") as "png" | "jpeg",
    provider: "replicate",
  };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
