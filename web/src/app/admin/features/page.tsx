import { prisma } from "@/lib/prisma";
import { FeatureManager } from "@/components/admin/feature-manager";

export const dynamic = "force-dynamic";

export default async function AdminFeatures() {
  const features = await prisma.feature.findMany({
    orderBy: { order: "asc" },
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Features</h1>
        <p className="text-muted-fg">
          What appears in the homepage feature grid. Order, icon (lucide name),
          enable/disable.
        </p>
      </div>
      <FeatureManager initial={features} />
    </div>
  );
}
