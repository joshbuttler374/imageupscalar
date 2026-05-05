import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getGuestId } from "@/lib/guest";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatBytes, formatRelative } from "@/lib/utils";
import { publicUrlForKey } from "@/lib/blob-storage";
import { Download } from "lucide-react";
import { DeleteJobButton } from "@/components/delete-job-button";

export const metadata = { title: "History" };
export const dynamic = "force-dynamic";

export default async function History() {
  const user = await getCurrentUser();
  const guestId = getGuestId();

  const jobs = await prisma.job.findMany({
    where: user
      ? { userId: user.id, status: { not: "DELETED" } }
      : guestId
        ? { guestId, status: { not: "DELETED" } }
        : { id: "_no-match" },
    orderBy: { createdAt: "desc" },
    take: 60,
  });

  return (
    <section className="container py-10">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-semibold">History</h1>
          <p className="text-muted-fg">
            {user
              ? `Signed in as ${user.email}.`
              : "Guest mode — sign in to keep your history forever."}
          </p>
        </div>
        <Button asChild>
          <Link href="/upload">New upload</Link>
        </Button>
      </div>

      {jobs.length === 0 ? (
        <Card>
          <CardContent className="text-center py-16 text-muted-fg">
            No jobs yet — head to{" "}
            <Link className="underline text-white" href="/upload">
              /upload
            </Link>{" "}
            to get started.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {jobs.map((j) => (
            <Card key={j.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-4 min-w-0">
                  {(() => {
                    const inputUrl = publicUrlForKey(j.inputKey);
                    return (
                      <div className="h-12 w-12 rounded-md overflow-hidden bg-bg/60 border border-border flex items-center justify-center text-[10px] text-muted-fg">
                        {inputUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={inputUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>inline</span>
                        )}
                      </div>
                    );
                  })()}
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      {j.pipeline.replace("_", " ")}
                    </div>
                    <div className="text-xs text-muted-fg">
                      {formatRelative(j.createdAt)} ·{" "}
                      {j.fileSize ? formatBytes(j.fileSize) : "–"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={j.status} />
                  {(() => {
                    const outputUrl = publicUrlForKey(j.outputKey);
                    return outputUrl && j.status === "COMPLETED" ? (
                      <Button asChild size="sm" variant="secondary">
                        <a href={outputUrl} download>
                          <Download className="h-4 w-4" />
                          Download
                        </a>
                      </Button>
                    ) : null;
                  })()}
                  <DeleteJobButton id={j.id} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "COMPLETED") return <Badge variant="success">Done</Badge>;
  if (status === "FAILED") return <Badge variant="warn">Failed</Badge>;
  if (status === "PROCESSING") return <Badge variant="info">Processing</Badge>;
  return <Badge variant="outline">Queued</Badge>;
}
