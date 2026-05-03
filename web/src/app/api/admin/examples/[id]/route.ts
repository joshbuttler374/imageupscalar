import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Role } from "@prisma/client";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } },
) {
  const u = await getCurrentUser();
  if (!u || u.role !== Role.ADMIN)
    return new NextResponse("forbidden", { status: 403 });
  await prisma.examplePair.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
