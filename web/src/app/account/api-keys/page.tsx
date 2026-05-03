import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateKeyForm, RevokeButton } from "@/components/api-key-controls";
import { Badge } from "@/components/ui/badge";
import { formatRelative } from "@/lib/utils";

export const metadata = { title: "API keys" };
export const dynamic = "force-dynamic";

export default async function ApiKeysPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/account/api-keys");

  const keys = await prisma.apiKey.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="container py-10 max-w-3xl">
      <h1 className="text-3xl font-semibold">API keys</h1>
      <p className="text-muted-fg mt-2">
        Create one key per integration. Keys are shown once at creation — store
        them somewhere safe.
      </p>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>New key</CardTitle>
        </CardHeader>
        <CardContent>
          <CreateKeyForm />
        </CardContent>
      </Card>

      <h2 className="text-xl font-semibold mt-10 mb-3">Existing keys</h2>
      <div className="grid gap-3">
        {keys.length === 0 ? (
          <Card>
            <CardContent className="py-6 text-muted-fg">
              No keys yet.
            </CardContent>
          </Card>
        ) : null}
        {keys.map((k) => (
          <Card key={k.id}>
            <CardContent className="flex items-center justify-between flex-wrap gap-3 py-4">
              <div>
                <div className="font-medium">{k.name}</div>
                <div className="text-xs text-muted-fg font-mono">
                  {k.prefix}…
                </div>
                <div className="text-xs text-muted-fg mt-1">
                  Created {formatRelative(k.createdAt)} · {k.rateLimit}/hr
                </div>
              </div>
              <div className="flex items-center gap-3">
                {k.revokedAt ? (
                  <Badge variant="warn">Revoked</Badge>
                ) : (
                  <Badge variant="success">Active</Badge>
                )}
                {!k.revokedAt && <RevokeButton id={k.id} />}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
