import { prisma } from "@/lib/prisma";

// Two flavours of every reader:
//
// * Strict — propagates DB errors. API routes that enforce security policy
//   (e.g. pipeline toggles, rate / size limits) MUST use these so a transient
//   DB outage produces a 5xx instead of silently fail-open with permissive
//   defaults.
//
// * Safe — wraps the call in try/catch and returns a fallback. Used by server
//   components rendering pages so the UI always has *something* to show even
//   when the DB is down (e.g. during Vercel build before envs are wired in).

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

// ---- Page-rendering helpers (always safe) ----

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

// ---- Security-relevant helpers (strict by default, safe variants for pages) ----

const DEFAULT_PIPELINES: Record<string, boolean> = {
  UPSCALE_2X: true,
  UPSCALE_4X: true,
  FACE_ENHANCE: true,
  // BG_REMOVE requires the self-hosted FastAPI backend with [ai] extras (rembg)
  // — disabled by default so the free Vercel-only deploy doesn't surface a
  // pipeline that will throw at processing time.
  BG_REMOVE: false,
  RESTORE: true,
  SHARPEN: true,
};

export async function getEnabledPipelines(): Promise<Record<string, boolean>> {
  const row = await prisma.setting.findUnique({
    where: { key: "pipelines.enabled" },
  });
  return (row?.value as Record<string, boolean>) ?? DEFAULT_PIPELINES;
}

export async function getEnabledPipelinesSafe(): Promise<
  Record<string, boolean>
> {
  return safe(getEnabledPipelines, DEFAULT_PIPELINES);
}

const DEFAULT_LIMITS = {
  guestPerHour: 20,
  userPerHour: 200,
  apiPerHour: 1000,
  maxBatchGuest: 10,
  maxBatchUser: 20,
  maxFileSizeMb: 25,
};

export type Limits = typeof DEFAULT_LIMITS;

export async function getLimits(): Promise<Limits> {
  const row = await prisma.setting.findUnique({ where: { key: "limits" } });
  return (row?.value as Limits) ?? DEFAULT_LIMITS;
}

export async function getLimitsSafe(): Promise<Limits> {
  return safe(getLimits, DEFAULT_LIMITS);
}
