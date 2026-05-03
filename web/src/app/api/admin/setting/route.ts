import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Role } from "@prisma/client";

export async function POST(req: NextRequest) {
  const u = await getCurrentUser();
  if (!u || u.role !== Role.ADMIN)
    return new NextResponse("forbidden", { status: 403 });
  const body = (await req.json()) as { key: string; value: unknown };
  await prisma.setting.upsert({
    where: { key: body.key },
    update: { value: body.value as object },
    create: { key: body.key, value: body.value as object },
  });
  return NextResponse.json({ ok: true });
}
