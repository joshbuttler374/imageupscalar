import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("unauthorized", { status: 401 });
  await prisma.apiKey.updateMany({
    where: { id: params.id, userId: user.id },
    data: { revokedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
