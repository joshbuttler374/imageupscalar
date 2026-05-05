import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getOrCreateGuestId } from "@/lib/guest";
import { check, clientIp } from "@/lib/rate-limit";
import { Pipeline } from "@prisma/client";
import { getEnabledPipelinesForApi, getLimitsForApi } from "@/lib/content";
import { runPipeline, readMeta, type PipelineName } from "@/lib/pipelines";
import { hashBuffer, store, isStorageConfigured } from "@/lib/blob-storage";

export const runtime = "nodejs";
// 4× upscaling of large images can take a few seconds. Bump beyond Vercel's
// 10s default for Hobby — they allow up to 60s on Hobby with this directive.
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const file = fd.get("file");
  const pipelineRaw = String(fd.get("pipeline") ?? "UPSCALE_2X");
  if (!(file instanceof Blob))
    return new NextResponse("missing file", { status: 400 });
  if (!Object.values(Pipeline).includes(pipelineRaw as Pipeline))
    return new NextResponse("invalid pipeline", { status: 400 });

  const enabled = await getEnabledPipelinesForApi();
  if (enabled[pipelineRaw] === false) {
    return new NextResponse("pipeline disabled", { status: 403 });
  }

  const user = await getCurrentUser();
  const guestId = user ? null : getOrCreateGuestId();
  const ip = clientIp(req.headers);
  const rl = await check(
    user ? "user" : "guest",
    user ? user.id : `${guestId}:${ip}`,
  );
  if (!rl.success) {
    return new NextResponse("Rate limit exceeded", { status: 429 });
  }

  const limits = await getLimitsForApi();
  const filename = (file as File).name ?? "upload.png";
  const sizeMb = file.size / 1024 / 1024;
  if (sizeMb > limits.maxFileSizeMb) {
    return new NextResponse(
      `File too large (max ${limits.maxFileSizeMb}MB)`,
      { status: 413 },
    );
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());
  const inputMeta = await readMeta(inputBuffer);
  const inputHash = hashBuffer(inputBuffer);

  // Best-effort persist input + create PROCESSING row. Tolerate DB outages so
  // the synchronous response path still works for stateless usage.
  let jobId: string | null = null;
  try {
    const stored = await store({
      buffer: inputBuffer,
      contentType: file.type || "image/png",
      prefix: "inputs",
    });
    const job = await prisma.job.create({
      data: {
        userId: user?.id ?? null,
        guestId: guestId ?? null,
        pipeline: pipelineRaw as Pipeline,
        inputKey: stored?.key ?? `inline:${inputHash}`,
        inputHash,
        fileSize: inputBuffer.byteLength,
        inputWidth: inputMeta.width,
        inputHeight: inputMeta.height,
        status: "PROCESSING",
        startedAt: new Date(),
      },
    });
    jobId = job.id;
  } catch {
    // DB or storage unavailable — continue without a persisted job.
  }

  const startedAt = Date.now();
  let outputBuffer: Buffer;
  let outputW = 0;
  let outputH = 0;
  let provider: "replicate" | "hf-space" | "sharp" = "sharp";
  try {
    const result = await runPipeline(pipelineRaw as PipelineName, inputBuffer);
    outputBuffer = result.buffer;
    outputW = result.width;
    outputH = result.height;
    provider = result.provider;
  } catch (e) {
    if (jobId) {
      await prisma.job
        .update({
          where: { id: jobId },
          data: {
            status: "FAILED",
            errorMessage: (e as Error).message,
            completedAt: new Date(),
          },
        })
        .catch(() => {});
    }
    return NextResponse.json(
      { error: (e as Error).message },
      { status: 500 },
    );
  }
  const durationMs = Date.now() - startedAt;

  const stored = await store({
    buffer: outputBuffer,
    contentType: "image/png",
    prefix: "outputs",
  }).catch(() => null);

  if (jobId) {
    await prisma.job
      .update({
        where: { id: jobId },
        data: {
          status: "COMPLETED",
          outputKey: stored?.key ?? `inline:${hashBuffer(outputBuffer)}`,
          outputWidth: outputW,
          outputHeight: outputH,
          completedAt: new Date(),
        },
      })
      .catch(() => {});

    await prisma.usageEvent
      .create({
        data: {
          userId: user?.id ?? null,
          guestId: guestId ?? null,
          pipeline: pipelineRaw as Pipeline,
          success: true,
          durationMs,
        },
      })
      .catch(() => {});
  }

  // Always return the result inline so the browser can render it immediately
  // even if persistent storage isn't configured. The data URL adds ~33% size
  // overhead but that's fine for typical sub-25MB outputs.
  const dataUrl = `data:image/png;base64,${outputBuffer.toString("base64")}`;
  return NextResponse.json({
    id: jobId,
    status: "COMPLETED",
    pipeline: pipelineRaw,
    fileName: filename,
    fileSize: inputBuffer.byteLength,
    inputWidth: inputMeta.width,
    inputHeight: inputMeta.height,
    outputWidth: outputW,
    outputHeight: outputH,
    durationMs,
    provider,
    outputUrl: stored?.url ?? null,
    outputDataUrl: dataUrl,
    storageMode: isStorageConfigured(),
    createdAt: new Date().toISOString(),
  });
}
