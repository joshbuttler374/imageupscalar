import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Role } from "@prisma/client";

async function guard() {
  const u = await getCurrentUser();
  if (!u || u.role !== Role.ADMIN) return null;
  return u;
}

export async function POST(req: NextRequest) {
  if (!(await guard())) return new NextResponse("forbidden", { status: 403 });
  const body = (await req.json()) as { key: string; data: unknown };
  if (!body.key) return new NextResponse("missing key", { status: 400 });
  await prisma.contentBlock.upsert({
    where: { key: body.key },
    update: { data: body.data as object },
    create: { key: body.key, data: body.data as object },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!(await guard())) return new NextResponse("forbidden", { status: 403 });
  const key = req.nextUrl.searchParams.get("key");
  if (!key) return new NextResponse("missing key", { status: 400 });
  await prisma.contentBlock.delete({ where: { key } }).catch(() => {});
  return NextResponse.json({ ok: true });
}
