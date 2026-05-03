"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

type F = {
  id: string;
  slug: string;
  title: string;
  description: string;
  icon: string;
  order: number;
  enabled: boolean;
};

export function FeatureManager({ initial }: { initial: F[] }) {
  const [features, setFeatures] = useState<F[]>(initial);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<F, "id">>({
    slug: "",
    title: "",
    description: "",
    icon: "Sparkles",
    order: features.length,
    enabled: true,
  });

  async function save(f: F) {
    await fetch("/api/admin/features", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(f),
    });
  }
  async function remove(id: string) {
    if (!confirm("Delete this feature?")) return;
    await fetch(`/api/admin/features/${id}`, { method: "DELETE" });
    setFeatures((prev) => prev.filter((x) => x.id !== id));
  }

  return (
    <div className="space-y-4">
      {features.map((f, i) => (
        <Card key={f.id}>
          <CardContent className="grid gap-3 md:grid-cols-2 py-5">
            <div>
              <Label>Slug</Label>
              <Input
                value={f.slug}
                onChange={(e) => {
                  const next = [...features];
                  next[i] = { ...f, slug: e.target.value };
                  setFeatures(next);
                }}
              />
            </div>
            <div>
              <Label>Icon (lucide)</Label>
              <Input
                value={f.icon}
                onChange={(e) => {
                  const next = [...features];
                  next[i] = { ...f, icon: e.target.value };
                  setFeatures(next);
                }}
              />
            </div>
            <div className="md:col-span-2">
              <Label>Title</Label>
              <Input
                value={f.title}
                onChange={(e) => {
                  const next = [...features];
                  next[i] = { ...f, title: e.target.value };
                  setFeatures(next);
                }}
              />
            </div>
            <div className="md:col-span-2">
              <Label>Description</Label>
              <Input
                value={f.description}
                onChange={(e) => {
                  const next = [...features];
                  next[i] = { ...f, description: e.target.value };
                  setFeatures(next);
                }}
              />
            </div>
            <div>
              <Label>Order</Label>
              <Input
                type="number"
                value={f.order}
                onChange={(e) => {
                  const next = [...features];
                  next[i] = { ...f, order: Number(e.target.value) };
                  setFeatures(next);
                }}
              />
            </div>
            <div>
              <Label>Enabled</Label>
              <div className="mt-2">
                <Switch
                  checked={f.enabled}
                  onCheckedChange={(v) => {
                    const next = [...features];
                    next[i] = { ...f, enabled: v };
                    setFeatures(next);
                  }}
                />
              </div>
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <Button onClick={() => save(features[i])}>Save</Button>
              <Button variant="destructive" onClick={() => remove(f.id)}>
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>{adding ? "New feature" : "Add feature"}</CardTitle>
        </CardHeader>
        <CardContent>
          {!adding ? (
            <Button onClick={() => setAdding(true)}>Add new</Button>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <Label>Slug</Label>
                <Input
                  value={draft.slug}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, slug: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label>Icon</Label>
                <Input
                  value={draft.icon}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, icon: e.target.value }))
                  }
                />
              </div>
              <div className="md:col-span-2">
                <Label>Title</Label>
                <Input
                  value={draft.title}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, title: e.target.value }))
                  }
                />
              </div>
              <div className="md:col-span-2">
                <Label>Description</Label>
                <Input
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, description: e.target.value }))
                  }
                />
              </div>
              <div className="md:col-span-2 flex items-center gap-2">
                <Button
                  onClick={async () => {
                    const res = await fetch("/api/admin/features", {
                      method: "POST",
                      headers: { "content-type": "application/json" },
                      body: JSON.stringify(draft),
                    });
                    if (res.ok) {
                      const created = await res.json();
                      setFeatures((prev) => [...prev, created]);
                      setAdding(false);
                      setDraft({
                        slug: "",
                        title: "",
                        description: "",
                        icon: "Sparkles",
                        order: features.length + 1,
                        enabled: true,
                      });
                    }
                  }}
                >
                  Create
                </Button>
                <Button variant="ghost" onClick={() => setAdding(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="text-xs uppercase tracking-wide text-muted-fg">
      {children}
    </label>
  );
}
