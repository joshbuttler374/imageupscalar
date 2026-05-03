import { prisma } from "@/lib/prisma";
import { PipelineToggles } from "@/components/admin/pipeline-toggles";

export const dynamic = "force-dynamic";

export default async function AdminPipelines() {
  const setting = await prisma.setting.findUnique({
    where: { key: "pipelines.enabled" },
  });
  const limits = await prisma.setting.findUnique({ where: { key: "limits" } });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Pipelines & limits</h1>
      <p className="text-muted-fg">
        Toggle which AI pipelines are exposed in the upload UI. Changes take
        effect immediately.
      </p>
      <PipelineToggles
        initialPipelines={
          (setting?.value as Record<string, boolean>) ?? {
            UPSCALE_2X: true,
            UPSCALE_4X: true,
            FACE_ENHANCE: true,
            BG_REMOVE: true,
            RESTORE: true,
            SHARPEN: true,
          }
        }
        initialLimits={
          (limits?.value as {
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
        }
      />
    </div>
  );
}
