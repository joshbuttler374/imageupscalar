import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Role } from "@prisma/client";

export async function POST(req: NextRequest) {
  const u = await getCurrentUser();
  if (!u || u.role !== Role.ADMIN)
    return new NextResponse("forbidden", { status: 403 });
  const body = (await req.json()) as {
    id: string;
    message: string;
    href?: string | null;
    variant: string;
    enabled: boolean;
  };
  await prisma.banner.upsert({
    where: { id: body.id },
    update: {
      message: body.message,
      href: body.href || null,
      variant: body.variant,
      enabled: body.enabled,
    },
    create: {
      id: body.id,
      message: body.message,
      href: body.href || null,
      variant: body.variant,
      enabled: body.enabled,
    },
  });
  return NextResponse.json({ ok: true });
}
