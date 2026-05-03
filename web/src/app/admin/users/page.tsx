import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserRoleToggle } from "@/components/admin/user-role-toggle";
import { formatRelative } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminUsers() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      _count: { select: { jobs: true, apiKeys: true } },
    },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Users</h1>
      <div className="grid gap-3">
        {users.map((u) => (
          <Card key={u.id}>
            <CardContent className="flex items-center justify-between flex-wrap gap-4 py-4">
              <div className="min-w-0">
                <div className="font-medium truncate">
                  {u.name ?? u.email ?? u.id}
                </div>
                <div className="text-xs text-muted-fg">
                  {u.email ?? "no email"} · joined {formatRelative(u.createdAt)}
                </div>
                <div className="text-xs text-muted-fg">
                  {u._count.jobs} jobs · {u._count.apiKeys} API keys
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={u.role === "ADMIN" ? "info" : "outline"}>
                  {u.role}
                </Badge>
                <UserRoleToggle id={u.id} role={u.role} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
