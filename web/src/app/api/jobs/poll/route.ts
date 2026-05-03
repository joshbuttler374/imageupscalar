import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publicFileUrl } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/auth";
import { getGuestId } from "@/lib/guest";

export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") ?? "")
    .split(",")
    .filter(Boolean);
  if (ids.length === 0) return NextResponse.json([]);
  if (ids.length > 50)
    return new NextResponse("too many", { status: 400 });

  const user = await getCurrentUser();
  const guestId = getGuestId();
  const jobs = await prisma.job.findMany({
    where: {
      id: { in: ids },
      OR: user ? [{ userId: user.id }] : [{ guestId: guestId ?? "" }],
    },
  });

  return NextResponse.json(
    jobs.map((j) => ({
      id: j.id,
      status: j.status,
      pipeline: j.pipeline,
      inputUrl: publicFileUrl(j.inputKey),
      outputUrl: j.outputKey ? publicFileUrl(j.outputKey) : undefined,
      errorMessage: j.errorMessage ?? undefined,
      createdAt: j.createdAt.toISOString(),
      fileName: j.inputKey.split("/").pop() ?? j.inputKey,
      fileSize: j.fileSize ?? 0,
    })),
  );
}
