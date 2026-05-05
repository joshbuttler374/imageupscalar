// Vercel-native image pipelines using `sharp`.
//
// These are the algorithmic *fallback* — the real Real-ESRGAN / GFPGAN / rembg
// pipelines live in `web/src/lib/providers/` and are tried first when their
// credentials are configured. See `runPipeline` for the dispatch order.
//
// The fallback uses a multi-stage approach (pre-denoise → stepped upscale with
// intermediate sharpen → final unsharp) to noticeably outperform a naïve
// single-pass Lanczos resize on real photos. It still won't match a true
// neural-net super-resolver on heavily-compressed or low-detail inputs.

import sharp, { type Sharp } from "sharp";
import { tryReplicate } from "./providers/replicate";
import { tryHfSpace } from "./providers/hf-space";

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
  /** Identifier of the backend that produced the result. */
  provider: "replicate" | "hf-space" | "sharp";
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

/**
 * Dispatch order for upscale / face-enhance pipelines:
 *   1. Replicate (Real-ESRGAN / GFPGAN — `REPLICATE_API_TOKEN`)
 *   2. Hugging Face Space (gradio API — `HF_SPACE_URL[_FACE]`)
 *   3. Multi-stage `sharp` fallback
 *
 * `BG_REMOVE` requires a segmentation model (rembg / RMBG); without a provider
 * we surface a clear error rather than silently returning the input.
 */
export async function runPipeline(
  name: PipelineName,
  input: Buffer,
): Promise<PipelineResult> {
  switch (name) {
    case "UPSCALE_2X":
      return await tryAi(name, input, 2) ?? sharpUpscale(input, 2);
    case "UPSCALE_4X":
      return await tryAi(name, input, 4) ?? sharpUpscale(input, 4);
    case "FACE_ENHANCE":
      return await tryAi(name, input, 2) ?? sharpFaceEnhance(input);
    case "RESTORE":
      return await tryAi(name, input, 2) ?? sharpRestore(input);
    case "SHARPEN":
      return sharpSharpenOnly(input);
    case "BG_REMOVE": {
      const ai = await tryAi(name, input, 1);
      if (ai) return ai;
      throw new Error(
        "BG_REMOVE needs an AI provider. Set REPLICATE_API_TOKEN or HF_SPACE_URL_BG, or disable BG_REMOVE in /admin/pipelines.",
      );
    }
  }
}

async function tryAi(
  name: PipelineName,
  input: Buffer,
  scale: number,
): Promise<PipelineResult | null> {
  // Providers are deliberately fire-and-fall-back: any throw / non-200 just
  // returns null so we degrade to the sharp fallback rather than 500-ing.
  try {
    const r = await tryReplicate(name, input, scale);
    if (r) return r;
  } catch (e) {
    console.warn(`[pipelines] replicate failed for ${name}:`, (e as Error).message);
  }
  try {
    const r = await tryHfSpace(name, input, scale);
    if (r) return r;
  } catch (e) {
    console.warn(`[pipelines] hf-space failed for ${name}:`, (e as Error).message);
  }
  return null;
}

// ---- sharp fallbacks ----------------------------------------------------

/**
 * Multi-stage upscale designed to noticeably outperform a single Lanczos pass
 * on real photos:
 *   1. Light pre-denoise + auto-orient (preserves EXIF rotation)
 *   2. Subtle pre-sharpen so the upscale has crisper edges to interpolate
 *   3. Stepped upscale: 4× = 2× → 2× with sharpen between; 2× = single pass
 *      with a larger Lanczos radius
 *   4. Final unsharp mask + slight saturation lift to compensate for resize
 *      softening
 */
async function sharpUpscale(
  input: Buffer,
  scale: 2 | 4,
): Promise<PipelineResult> {
  const meta = await sharp(input).rotate().metadata();
  const w0 = meta.width ?? 0;
  const h0 = meta.height ?? 0;
  const targetW = w0 * scale;
  const targetH = h0 * scale;

  // Stage 1: pre-process — auto-orient, mild denoise, small pre-sharpen
  let stage: Sharp = sharp(input)
    .rotate()
    .median(1)
    .sharpen({ sigma: 0.4, m1: 0.3, m2: 0.8 });

  if (scale === 4) {
    // Stepped upscale: 2× then 2× with sharpening in the middle so the second
    // pass has well-defined edges to work with.
    const intW = w0 * 2;
    const intH = h0 * 2;
    const intermediate = await stage
      .resize(intW, intH, { kernel: "lanczos3", withoutEnlargement: false })
      .sharpen({ sigma: 0.7, m1: 0.4, m2: 1.2 })
      .toBuffer();
    stage = sharp(intermediate);
  }

  const buf = await stage
    .resize(targetW, targetH, {
      kernel: "lanczos3",
      withoutEnlargement: false,
    })
    .sharpen({ sigma: 1.1, m1: 0.5, m2: 2.5 })
    .modulate({ saturation: 1.04 })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();

  return {
    buffer: buf,
    width: targetW,
    height: targetH,
    format: "png",
    provider: "sharp",
  };
}

async function sharpSharpenOnly(input: Buffer): Promise<PipelineResult> {
  const meta = await sharp(input).rotate().metadata();
  const buf = await sharp(input)
    .rotate()
    .sharpen({ sigma: 1.4, m1: 0.6, m2: 2.5 })
    .modulate({ saturation: 1.03 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  return {
    buffer: buf,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: "png",
    provider: "sharp",
  };
}

async function sharpRestore(input: Buffer): Promise<PipelineResult> {
  // Old-photo restoration: heavier denoise + colour rebalance + sharpen.
  // Two-pass median for stronger noise removal without over-blurring edges.
  const meta = await sharp(input).rotate().metadata();
  const denoised = await sharp(input)
    .rotate()
    .median(3)
    .normalise()
    .toBuffer();
  const buf = await sharp(denoised)
    .median(2)
    .modulate({ saturation: 1.18, brightness: 1.04 })
    .linear(1.06, -3)
    .sharpen({ sigma: 1.0, m1: 0.5, m2: 2.0 })
    .png({ compressionLevel: 9 })
    .toBuffer();
  return {
    buffer: buf,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
    format: "png",
    provider: "sharp",
  };
}

async function sharpFaceEnhance(input: Buffer): Promise<PipelineResult> {
  // Face enhancement without face detection: do an aggressive 2× super-res
  // (multi-stage) followed by a light skin-friendly contrast / saturation
  // adjustment. Designed to look better on portraits without artefacting on
  // landscapes.
  const meta = await sharp(input).rotate().metadata();
  const w0 = meta.width ?? 0;
  const h0 = meta.height ?? 0;
  const targetW = w0 * 2;
  const targetH = h0 * 2;
  const buf = await sharp(input)
    .rotate()
    .median(1)
    .sharpen({ sigma: 0.5, m1: 0.4, m2: 1.0 })
    .resize(targetW, targetH, { kernel: "lanczos3" })
    .sharpen({ sigma: 1.2, m1: 0.6, m2: 2.5 })
    .modulate({ saturation: 1.06, brightness: 1.02 })
    .linear(1.04, -2)
    .png({ compressionLevel: 9 })
    .toBuffer();
  return {
    buffer: buf,
    width: targetW,
    height: targetH,
    format: "png",
    provider: "sharp",
  };
}
