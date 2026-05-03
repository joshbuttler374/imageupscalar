import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  if (
    req.headers.get("x-internal-token") !==
    (process.env.INTERNAL_API_TOKEN ?? "change-me")
  ) {
    return new NextResponse("unauthorized", { status: 401 });
  }
  const apiKeyId = req.nextUrl.searchParams.get("apiKeyId");
  const job = await prisma.job.findFirst({
    where: { id: params.id, ...(apiKeyId ? { apiKeyId } : {}) },
  });
  if (!job) return new NextResponse("not found", { status: 404 });
  return NextResponse.json({
    id: job.id,
    status: job.status,
    pipeline: job.pipeline,
    outputKey: job.outputKey,
    error: job.errorMessage,
    createdAt: job.createdAt,
    completedAt: job.completedAt,
  });
}
