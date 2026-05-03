import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Pipeline, Role } from "@prisma/client";

async function guard() {
  const u = await getCurrentUser();
  if (!u || u.role !== Role.ADMIN) return null;
  return u;
}

export async function POST(req: NextRequest) {
  if (!(await guard())) return new NextResponse("forbidden", { status: 403 });
  const body = (await req.json()) as {
    id?: string;
    title: string;
    beforeUrl: string;
    afterUrl: string;
    pipeline: Pipeline;
    order: number;
    visible: boolean;
  };
  if (body.id) {
    const e = await prisma.examplePair.update({
      where: { id: body.id },
      data: {
        title: body.title,
        beforeUrl: body.beforeUrl,
        afterUrl: body.afterUrl,
        pipeline: body.pipeline,
        order: body.order,
        visible: body.visible,
      },
    });
    return NextResponse.json(e);
  }
  const e = await prisma.examplePair.create({
    data: {
      title: body.title,
      beforeUrl: body.beforeUrl,
      afterUrl: body.afterUrl,
      pipeline: body.pipeline,
      order: body.order,
      visible: body.visible,
    },
  });
  return NextResponse.json(e);
}
