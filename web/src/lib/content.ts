import { prisma } from "@/lib/prisma";

// Wrap each call in a safe fallback. If the DB is unreachable (Vercel build,
// CI without seed, local dev without docker-compose), pages render with their
// fallback content rather than crashing.

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

export async function getContent<T = unknown>(
  key: string,
  fallback: T,
): Promise<T> {
  return safe(async () => {
    const row = await prisma.contentBlock.findUnique({ where: { key } });
    return ((row?.data as T) ?? fallback) as T;
  }, fallback);
}

export async function getFeatures() {
  return safe(
    () =>
      prisma.feature.findMany({
        where: { enabled: true },
        orderBy: { order: "asc" },
      }),
    [] as Awaited<ReturnType<typeof prisma.feature.findMany>>,
  );
}

export async function getActiveBanner() {
  return safe(
    () => prisma.banner.findFirst({ where: { enabled: true } }),
    null as Awaited<ReturnType<typeof prisma.banner.findFirst>>,
  );
}

const DEFAULT_PIPELINES: Record<string, boolean> = {
  UPSCALE_2X: true,
  UPSCALE_4X: true,
  FACE_ENHANCE: true,
  BG_REMOVE: true,
  RESTORE: true,
  SHARPEN: true,
};

export async function getEnabledPipelines() {
  return safe(async () => {
    const row = await prisma.setting.findUnique({
      where: { key: "pipelines.enabled" },
    });
    return (row?.value as Record<string, boolean>) ?? DEFAULT_PIPELINES;
  }, DEFAULT_PIPELINES);
}

const DEFAULT_LIMITS = {
  guestPerHour: 20,
  userPerHour: 200,
  apiPerHour: 1000,
  maxBatchGuest: 10,
  maxBatchUser: 20,
  maxFileSizeMb: 25,
};

export async function getLimits() {
  return safe(async () => {
    const row = await prisma.setting.findUnique({ where: { key: "limits" } });
    return (row?.value as typeof DEFAULT_LIMITS) ?? DEFAULT_LIMITS;
  }, DEFAULT_LIMITS);
}

export async function getExamples() {
  return safe(
    () =>
      prisma.examplePair.findMany({
        where: { visible: true },
        orderBy: { order: "asc" },
      }),
    [] as Awaited<ReturnType<typeof prisma.examplePair.findMany>>,
  );
}
