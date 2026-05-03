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
  const body = (await req.json()) as {
    id?: string;
    slug: string;
    title: string;
    description: string;
    icon: string;
    order: number;
    enabled: boolean;
  };
  if (body.id) {
    const f = await prisma.feature.update({
      where: { id: body.id },
      data: {
        slug: body.slug,
        title: body.title,
        description: body.description,
        icon: body.icon,
        order: body.order,
        enabled: body.enabled,
      },
    });
    return NextResponse.json(f);
  }
  const f = await prisma.feature.create({
    data: {
      slug: body.slug,
      title: body.title,
      description: body.description,
      icon: body.icon,
      order: body.order,
      enabled: body.enabled,
    },
  });
  return NextResponse.json(f);
}
