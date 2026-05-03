import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getOrCreateGuestId } from "@/lib/guest";
import { check, clientIp } from "@/lib/rate-limit";
import { enqueueJob, uploadToApi, publicFileUrl } from "@/lib/api-client";
import { Pipeline } from "@prisma/client";
import { getEnabledPipelines, getLimits } from "@/lib/content";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const fd = await req.formData();
  const file = fd.get("file");
  const pipelineRaw = String(fd.get("pipeline") ?? "UPSCALE_2X");
  if (!(file instanceof Blob))
    return new NextResponse("missing file", { status: 400 });
  if (!Object.values(Pipeline).includes(pipelineRaw as Pipeline))
    return new NextResponse("invalid pipeline", { status: 400 });

  const enabled = await getEnabledPipelines();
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

  const limits = await getLimits();
  const filename = (file as File).name ?? "upload.png";
  const sizeMb = file.size / 1024 / 1024;
  if (sizeMb > limits.maxFileSizeMb) {
    return new NextResponse(
      `File too large (max ${limits.maxFileSizeMb}MB)`,
      { status: 413 },
    );
  }

  // 1. upload to api/storage
  const uploaded = await uploadToApi(file, filename);

  // 2. create DB row
  const job = await prisma.job.create({
    data: {
      userId: user?.id ?? null,
      guestId: guestId ?? null,
      pipeline: pipelineRaw as Pipeline,
      inputKey: uploaded.key,
      inputHash: uploaded.hash,
      fileSize: uploaded.size,
      inputWidth: uploaded.width,
      inputHeight: uploaded.height,
      status: "PENDING",
    },
  });

  // 3. enqueue
  await enqueueJob({
    jobId: job.id,
    pipeline: job.pipeline,
    inputKey: job.inputKey,
  });

  return NextResponse.json({
    id: job.id,
    status: job.status,
    pipeline: job.pipeline,
    inputUrl: publicFileUrl(job.inputKey),
    fileName: filename,
    fileSize: uploaded.size,
    createdAt: job.createdAt.toISOString(),
  });
}
