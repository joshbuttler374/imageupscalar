import crypto from "crypto";
import { prisma } from "@/lib/prisma";

const PREFIX = "iuk_";

export function generateApiKey() {
  const raw = crypto.randomBytes(24).toString("base64url");
  const full = `${PREFIX}${raw}`;
  const hash = crypto.createHash("sha256").update(full).digest("hex");
  return { full, hash, prefix: full.slice(0, 8) };
}

export function hashKey(key: string) {
  return crypto.createHash("sha256").update(key).digest("hex");
}

export async function lookupApiKey(authHeader: string | null) {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1] : authHeader;
  if (!token.startsWith(PREFIX)) return null;
  const hash = hashKey(token);
  const apiKey = await prisma.apiKey.findUnique({
    where: { hash },
    include: { user: true },
  });
  if (!apiKey || apiKey.revokedAt) return null;
  // Touch lastUsedAt opportunistically (don't block).
  prisma.apiKey
    .update({ where: { id: apiKey.id }, data: { lastUsedAt: new Date() } })
    .catch(() => {});
  return apiKey;
}
