// Webhook endpoint the FastAPI worker calls when a job changes state.
// Auth: shared INTERNAL_API_TOKEN.

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { JobStatus } from "@prisma/client";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const token = req.headers.get("x-internal-token");
  if (token !== (process.env.INTERNAL_API_TOKEN ?? "change-me")) {
    return new NextResponse("unauthorized", { status: 401 });
  }

  const body = (await req.json()) as {
    jobId: string;
    status: JobStatus;
    outputKey?: string;
    outputWidth?: number;
    outputHeight?: number;
    error?: string;
    durationMs?: number;
  };

  const data: Record<string, unknown> = { status: body.status };
  if (body.status === "PROCESSING") data.startedAt = new Date();
  if (body.status === "COMPLETED" || body.status === "FAILED")
    data.completedAt = new Date();
  if (body.outputKey) data.outputKey = body.outputKey;
  if (body.outputWidth) data.outputWidth = body.outputWidth;
  if (body.outputHeight) data.outputHeight = body.outputHeight;
  if (body.error) data.errorMessage = body.error;

  const job = await prisma.job.update({
    where: { id: body.jobId },
    data,
  });

  // Record usage event for stats dashboards.
  if (body.status === "COMPLETED" || body.status === "FAILED") {
    await prisma.usageEvent.create({
      data: {
        userId: job.userId,
        guestId: job.guestId,
        apiKeyId: job.apiKeyId,
        pipeline: job.pipeline,
        success: body.status === "COMPLETED",
        durationMs: body.durationMs ?? null,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
