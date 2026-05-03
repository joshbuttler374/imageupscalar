import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

// In-memory fallback so rate limiting still works for local dev / CI without
// Upstash credentials. NOT suitable for multi-process production.
const memoryStore = new Map<string, { count: number; reset: number }>();

function memoryLimiter(limit: number, windowMs: number) {
  return async (key: string) => {
    const now = Date.now();
    const entry = memoryStore.get(key);
    if (!entry || entry.reset < now) {
      memoryStore.set(key, { count: 1, reset: now + windowMs });
      return { success: true, remaining: limit - 1, reset: now + windowMs };
    }
    entry.count += 1;
    if (entry.count > limit) {
      return { success: false, remaining: 0, reset: entry.reset };
    }
    return {
      success: true,
      remaining: limit - entry.count,
      reset: entry.reset,
    };
  };
}

let upstash: Redis | null = null;
if (
  process.env.UPSTASH_REDIS_REST_URL &&
  process.env.UPSTASH_REDIS_REST_TOKEN
) {
  upstash = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
}

export type LimitKind = "guest" | "user" | "api";

const config = {
  guest: Number(process.env.RATE_LIMIT_GUEST_PER_HOUR ?? 20),
  user: Number(process.env.RATE_LIMIT_USER_PER_HOUR ?? 200),
  api: Number(process.env.RATE_LIMIT_API_PER_HOUR ?? 1000),
};

const upstashLimiters: Record<LimitKind, Ratelimit | null> = {
  guest: upstash
    ? new Ratelimit({
        redis: upstash,
        prefix: "rl:guest",
        limiter: Ratelimit.slidingWindow(config.guest, "1 h"),
      })
    : null,
  user: upstash
    ? new Ratelimit({
        redis: upstash,
        prefix: "rl:user",
        limiter: Ratelimit.slidingWindow(config.user, "1 h"),
      })
    : null,
  api: upstash
    ? new Ratelimit({
        redis: upstash,
        prefix: "rl:api",
        limiter: Ratelimit.slidingWindow(config.api, "1 h"),
      })
    : null,
};

const memoryLimiters: Record<LimitKind, (k: string) => Promise<{ success: boolean; remaining: number; reset: number }>> = {
  guest: memoryLimiter(config.guest, 3600_000),
  user: memoryLimiter(config.user, 3600_000),
  api: memoryLimiter(config.api, 3600_000),
};

export async function check(kind: LimitKind, identifier: string) {
  const ul = upstashLimiters[kind];
  if (ul) {
    const r = await ul.limit(identifier);
    return { success: r.success, remaining: r.remaining, reset: r.reset };
  }
  return memoryLimiters[kind](identifier);
}

export function clientIp(headers: Headers) {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "anonymous"
  );
}

export function limitsConfig() {
  return {
    ...config,
    maxBatchGuest: Number(process.env.MAX_BATCH_GUEST ?? 10),
    maxBatchUser: Number(process.env.MAX_BATCH_USER ?? 20),
  };
}
