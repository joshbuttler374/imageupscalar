import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getGuestId } from "@/lib/guest";
import { publicFileUrl } from "@/lib/api-client";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  const guestId = getGuestId();
  const job = await prisma.job.findFirst({
    where: {
      id: params.id,
      OR: user ? [{ userId: user.id }] : [{ guestId: guestId ?? "" }],
    },
  });
  if (!job) return new NextResponse("not found", { status: 404 });
  return NextResponse.json({
    id: job.id,
    status: job.status,
    pipeline: job.pipeline,
    inputUrl: publicFileUrl(job.inputKey),
    outputUrl: job.outputKey ? publicFileUrl(job.outputKey) : undefined,
    errorMessage: job.errorMessage ?? undefined,
    createdAt: job.createdAt.toISOString(),
    fileName: job.inputKey.split("/").pop() ?? job.inputKey,
    fileSize: job.fileSize ?? 0,
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  const guestId = getGuestId();
  const job = await prisma.job.findFirst({
    where: {
      id: params.id,
      OR: user ? [{ userId: user.id }] : [{ guestId: guestId ?? "" }],
    },
  });
  if (!job) return new NextResponse("not found", { status: 404 });

  // Hard-delete from storage via FastAPI internal endpoint.
  await fetch(
    `${process.env.API_BASE_URL ?? "http://localhost:8000"}/internal/delete`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-internal-token": process.env.INTERNAL_API_TOKEN ?? "change-me",
      },
      body: JSON.stringify({
        keys: [job.inputKey, job.outputKey].filter(Boolean),
      }),
    },
  ).catch(() => {});

  await prisma.job.update({
    where: { id: job.id },
    data: {
      status: "DELETED",
      outputKey: null,
      deletedAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}
