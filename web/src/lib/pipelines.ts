// Vercel-native image pipelines using `sharp`.
//
// These run synchronously inside the Node.js Vercel Function (or any Next.js
// server). They were ported from the Python PIL fallbacks in api/app/pipelines/
// to keep the code path 100% free-tier compatible: no separate FastAPI worker,
// no Celery, no Redis.
//
// For Real-ESRGAN / GFPGAN / rembg quality, self-host the api/ FastAPI service
// with the [ai] extras and set API_BASE_URL — the upload route will detect it
// and forward there instead.

import sharp, { type Sharp } from "sharp";

export type PipelineName =
  | "UPSCALE_2X"
  | "UPSCALE_4X"
  | "FACE_ENHANCE"
  | "BG_REMOVE"
  | "RESTORE"
  | "SHARPEN";

export type PipelineResult = {
  buffer: Buffer;
  width: number;
  height: number;
  format: "png" | "jpeg" | "webp";
};

export async function readMeta(input: Buffer) {
  const meta = await sharp(input).metadata();
  return {
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: meta.format ?? "unknown",
    size: input.byteLength,
  };
}

export async function runPipeline(
  name: PipelineName,
  input: Buffer,
): Promise<PipelineResult> {
  switch (name) {
    case "UPSCALE_2X":
      return upscale(input, 2);
    case "UPSCALE_4X":
      return upscale(input, 4);
    case "SHARPEN":
      return sharpenOnly(input);
    case "RESTORE":
      return restore(input);
    case "FACE_ENHANCE":
      // No real face-detection model on free tier; do an aggressive sharpen +
      // contrast bump on top of a 2× upscale, which is what the FastAPI PIL
      // stub also does.
      return faceEnhance(input);
    case "BG_REMOVE":
      // Without a segmentation model we can't remove backgrounds reliably.
      // Surface a clear error rather than silently returning the input.
      throw new Error(
        "BG_REMOVE requires the self-hosted FastAPI backend with the [ai] extras (rembg). Disable it from /admin/pipelines on free deployments.",
      );
  }
}

async function upscale(input: Buffer, scale: 2 | 4): Promise<PipelineResult> {
  const meta = await sharp(input).metadata();
  const w = (meta.width ?? 0) * scale;
  const h = (meta.height ?? 0) * scale;
  const pipe: Sharp = sharp(input)
    .resize(w, h, { kernel: "lanczos3", withoutEnlargement: false })
    .sharpen({ sigma: 1.0, m1: 0.5, m2: 1.5 });
  const buf = await pipe.png({ compressionLevel: 9 }).toBuffer();
  return { buffer: buf, width: w, height: h, format: "png" };
}

async function sharpenOnly(input: Buffer): Promise<PipelineResult> {
  const meta = await sharp(input).metadata();
  const buf = await sharp(input)
    .sharpen({ sigma: 1.5, m1: 0.5, m2: 2.0 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  return {
    buffer: buf,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: "png",
  };
}

async function restore(input: Buffer): Promise<PipelineResult> {
  // Old-photo restoration stub: denoise (median) + slight saturation +
  // brightness lift + sharpen. Cheap but yields a noticeable improvement on
  // faded scans.
  const meta = await sharp(input).metadata();
  const buf = await sharp(input)
    .median(3)
    .modulate({ saturation: 1.15, brightness: 1.05 })
    .sharpen({ sigma: 1.2 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  return {
    buffer: buf,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: "png",
  };
}

async function faceEnhance(input: Buffer): Promise<PipelineResult> {
  // 2× upscale + heavy sharpen + contrast — matches the PIL fallback in
  // api/app/pipelines/face.py.
  const meta = await sharp(input).metadata();
  const w = (meta.width ?? 0) * 2;
  const h = (meta.height ?? 0) * 2;
  const buf = await sharp(input)
    .resize(w, h, { kernel: "lanczos3" })
    .sharpen({ sigma: 1.5, m1: 0.7, m2: 2.0 })
    .modulate({ saturation: 1.05 })
    .linear(1.05, -5)
    .png({ compressionLevel: 9 })
    .toBuffer();
  return { buffer: buf, width: w, height: h, format: "png" };
}
