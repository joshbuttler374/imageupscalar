import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatBytes, formatRelative } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminJobs() {
  const jobs = await prisma.job.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { user: { select: { email: true } } },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Recent jobs</h1>
      <div className="grid gap-2">
        {jobs.map((j) => (
          <Card key={j.id}>
            <CardContent className="flex items-center justify-between flex-wrap gap-3 py-3 text-sm">
              <div className="min-w-0">
                <div className="font-mono text-xs text-muted-fg truncate">
                  {j.id}
                </div>
                <div>
                  {j.pipeline} · {formatRelative(j.createdAt)} ·{" "}
                  {j.fileSize ? formatBytes(j.fileSize) : "–"}
                </div>
                <div className="text-xs text-muted-fg">
                  {j.user?.email ?? `guest ${j.guestId?.slice(0, 8) ?? "—"}`}
                </div>
              </div>
              <Badge
                variant={
                  j.status === "COMPLETED"
                    ? "success"
                    : j.status === "FAILED"
                      ? "warn"
                      : j.status === "PROCESSING"
                        ? "info"
                        : "outline"
                }
              >
                {j.status}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
