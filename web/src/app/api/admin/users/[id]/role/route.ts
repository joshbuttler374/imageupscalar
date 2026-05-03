import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Role } from "@prisma/client";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } },
) {
  const u = await getCurrentUser();
  if (!u || u.role !== Role.ADMIN)
    return new NextResponse("forbidden", { status: 403 });
  const body = (await req.json()) as { role: Role };
  if (![Role.USER, Role.ADMIN].includes(body.role))
    return new NextResponse("invalid role", { status: 400 });
  await prisma.user.update({
    where: { id: params.id },
    data: { role: body.role },
  });
  return NextResponse.json({ ok: true });
}
