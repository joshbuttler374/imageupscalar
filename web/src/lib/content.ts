import { prisma } from "@/lib/prisma";

export async function getContent<T = unknown>(
  key: string,
  fallback: T,
): Promise<T> {
  const row = await prisma.contentBlock.findUnique({ where: { key } });
  return ((row?.data as T) ?? fallback) as T;
}

export async function getFeatures() {
  return prisma.feature.findMany({
    where: { enabled: true },
    orderBy: { order: "asc" },
  });
}

export async function getActiveBanner() {
  return prisma.banner.findFirst({ where: { enabled: true } });
}

export async function getEnabledPipelines() {
  const row = await prisma.setting.findUnique({
    where: { key: "pipelines.enabled" },
  });
  return (row?.value as Record<string, boolean>) ?? {};
}

export async function getLimits() {
  const row = await prisma.setting.findUnique({ where: { key: "limits" } });
  return (
    (row?.value as {
      guestPerHour: number;
      userPerHour: number;
      apiPerHour: number;
      maxBatchGuest: number;
      maxBatchUser: number;
      maxFileSizeMb: number;
    }) ?? {
      guestPerHour: 20,
      userPerHour: 200,
      apiPerHour: 1000,
      maxBatchGuest: 10,
      maxBatchUser: 20,
      maxFileSizeMb: 25,
    }
  );
}

export async function getExamples() {
  return prisma.examplePair.findMany({
    where: { visible: true },
    orderBy: { order: "asc" },
  });
}
