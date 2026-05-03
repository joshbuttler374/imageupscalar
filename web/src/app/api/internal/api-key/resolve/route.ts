import { NextRequest, NextResponse } from "next/server";
import { lookupApiKey } from "@/lib/api-keys";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (
    req.headers.get("x-internal-token") !==
    (process.env.INTERNAL_API_TOKEN ?? "change-me")
  ) {
    return new NextResponse("unauthorized", { status: 401 });
  }
  const body = (await req.json()) as { authorization?: string };
  const apiKey = await lookupApiKey(body.authorization ?? null);
  if (!apiKey) return new NextResponse("invalid", { status: 401 });
  return NextResponse.json({
    id: apiKey.id,
    userId: apiKey.userId,
    name: apiKey.name,
    rateLimit: apiKey.rateLimit,
  });
}
