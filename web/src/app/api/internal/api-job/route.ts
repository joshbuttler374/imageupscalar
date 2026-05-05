import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Pipeline } from "@prisma/client";
import { getEnabledPipelinesForApi } from "@/lib/content";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (
    req.headers.get("x-internal-token") !==
    (process.env.INTERNAL_API_TOKEN ?? "change-me")
  ) {
    return new NextResponse("unauthorized", { status: 401 });
  }
  const body = (await req.json()) as {
    apiKeyId: string;
    userId: string;
    pipeline: Pipeline;
    inputKey: string;
    inputHash: string;
    fileSize: number;
  };
  // Enforce admin-disabled pipelines. Falls back to the safe defaults only
  // when the DB is fully unreachable (Prisma P1001), so an admin override of
  // a default-enabled pipeline can't silently leak through a transient query
  // error.
  const enabled = await getEnabledPipelinesForApi();
  if (enabled[body.pipeline] === false) {
    return new NextResponse("pipeline disabled", { status: 403 });
  }
  const job = await prisma.job.create({
    data: {
      apiKeyId: body.apiKeyId,
      userId: body.userId,
      pipeline: body.pipeline,
      inputKey: body.inputKey,
      inputHash: body.inputHash,
      fileSize: body.fileSize,
      status: "PENDING",
    },
  });
  return NextResponse.json({ id: job.id });
}
