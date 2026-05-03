import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  const since = new Date(Date.now() - 7 * 86400_000);
  const [totalJobs, completedJobs, failedJobs, users, recent, byPipeline] =
    await Promise.all([
      prisma.job.count(),
      prisma.job.count({ where: { status: "COMPLETED" } }),
      prisma.job.count({ where: { status: "FAILED" } }),
      prisma.user.count(),
      prisma.usageEvent.count({ where: { createdAt: { gte: since } } }),
      prisma.usageEvent.groupBy({
        by: ["pipeline"],
        _count: { _all: true },
        where: { createdAt: { gte: since } },
      }),
    ]);

  const cards = [
    { label: "Jobs (all time)", value: totalJobs },
    { label: "Completed", value: completedJobs },
    { label: "Failed", value: failedJobs },
    { label: "Users", value: users },
    { label: "Last 7 days", value: recent },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="text-muted-fg">
          Live stats from the database. Pipelines and rate limits are managed
          on their respective pages.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="py-5">
              <div className="text-xs uppercase text-muted-fg tracking-wide">
                {c.label}
              </div>
              <div className="mt-2 text-2xl font-semibold">{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Pipeline usage (last 7 days)</CardTitle>
        </CardHeader>
        <CardContent>
          {byPipeline.length === 0 ? (
            <p className="text-muted-fg text-sm">No usage yet.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {byPipeline.map((row) => (
                <li
                  key={row.pipeline}
                  className="flex items-center justify-between rounded-md border border-border p-3"
                >
                  <span className="text-sm">{row.pipeline}</span>
                  <span className="text-sm font-mono">
                    {row._count._all}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
