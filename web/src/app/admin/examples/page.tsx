import { prisma } from "@/lib/prisma";
import { ExamplesManager } from "@/components/admin/examples-manager";

export const dynamic = "force-dynamic";

export default async function AdminExamples() {
  const examples = await prisma.examplePair.findMany({
    orderBy: { order: "asc" },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Example before/after pairs</h1>
      <p className="text-muted-fg">
        Public examples shown on the landing page. Add image URLs (paste any
        externally hosted URL — we don't re-host).
      </p>
      <ExamplesManager initial={examples} />
    </div>
  );
}
