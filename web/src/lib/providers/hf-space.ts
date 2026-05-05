// Hugging Face Space provider — calls a user-hosted HF Space's gradio API.
// Activates only when `HF_SPACE_URL` (or per-pipeline overrides) is set.
//
// Each Space is expected to expose a single `/api/predict` (gradio v3) or
// `/run/predict` (gradio v4) endpoint that takes a base64 PNG and returns an
// upscaled / restored / mask base64 PNG. We provide a reference Space in
// `infra/hf-space-realesrgan/` that you can fork into your own free HF account.
//
// HF Spaces are completely free (no card required). Cold-start can be 10-30s
// for ZeroGPU spaces; once warm, inference is GPU-fast.

import type { PipelineName, PipelineResult } from "../pipelines";
import sharp from "sharp";

type Spaces = Partial<Record<PipelineName, string>>;

function readSpaces(): Spaces {
  // Per-pipeline overrides; fall back to a single HF_SPACE_URL for any.
  const fallback = process.env.HF_SPACE_URL;
  return {
    UPSCALE_2X: process.env.HF_SPACE_URL_UPSCALE ?? fallback,
    UPSCALE_4X: process.env.HF_SPACE_URL_UPSCALE ?? fallback,
    FACE_ENHANCE: process.env.HF_SPACE_URL_FACE ?? fallback,
    RESTORE: process.env.HF_SPACE_URL_RESTORE ?? fallback,
    BG_REMOVE: process.env.HF_SPACE_URL_BG ?? fallback,
  };
}

const TIMEOUT_MS = Number(process.env.HF_SPACE_TIMEOUT_MS ?? 55_000);

export async function tryHfSpace(
  name: PipelineName,
  input: Buffer,
  scale: number,
): Promise<PipelineResult | null> {
  if (name === "SHARPEN") return null;
  const spaces = readSpaces();
  const url = spaces[name];
  if (!url) return null;

  const base = url.replace(/\/$/, "");
  const dataUrl = `data:image/png;base64,${input.toString("base64")}`;

  // Build args based on pipeline. The reference Space accepts:
  //   [image_data_url, mode, scale]   where mode ∈ {"upscale","face","restore","bg"}
  const mode = pipelineMode(name);
  const args = [dataUrl, mode, scale];

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), TIMEOUT_MS);
  try {
    // gradio v3 path — most public Spaces still expose this.
    const res = await fetch(`${base}/api/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.HF_TOKEN ? { Authorization: `Bearer ${process.env.HF_TOKEN}` } : {}),
      },
      body: JSON.stringify({ data: args }),
      signal: ac.signal,
    });
    if (!res.ok) {
      throw new Error(`hf-space ${res.status}: ${await res.text().catch(() => "")}`);
    }
    const json = (await res.json()) as { data?: unknown[] };
    const out = json.data?.[0];
    if (typeof out !== "string") {
      throw new Error("hf-space returned no image data");
    }
    const b64 = out.startsWith("data:") ? out.split(",", 2)[1] : out;
    const buffer = Buffer.from(b64, "base64");
    const meta = await sharp(buffer).metadata();
    return {
      buffer,
      width: meta.width ?? 0,
      height: meta.height ?? 0,
      format: (meta.format === "jpeg" ? "jpeg" : "png") as "png" | "jpeg",
      provider: "hf-space",
    };
  } finally {
    clearTimeout(timer);
  }
}

function pipelineMode(name: PipelineName): string {
  switch (name) {
    case "UPSCALE_2X":
    case "UPSCALE_4X":
      return "upscale";
    case "FACE_ENHANCE":
      return "face";
    case "RESTORE":
      return "restore";
    case "BG_REMOVE":
      return "bg";
    default:
      return "upscale";
  }
}
