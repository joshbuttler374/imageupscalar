import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateApiKey } from "@/lib/api-keys";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new NextResponse("unauthorized", { status: 401 });
  const body = (await req.json()) as { name?: string };
  const name = (body.name ?? "default").slice(0, 64);
  const { full, hash, prefix } = generateApiKey();
  await prisma.apiKey.create({
    data: { userId: user.id, name, hash, prefix },
  });
  return NextResponse.json({ key: full });
}
