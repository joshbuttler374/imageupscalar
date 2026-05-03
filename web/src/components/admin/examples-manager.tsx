"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select } from "@/components/ui/select";

type E = {
  id: string;
  title: string;
  beforeUrl: string;
  afterUrl: string;
  pipeline: string;
  order: number;
  visible: boolean;
};

export function ExamplesManager({ initial }: { initial: E[] }) {
  const [items, setItems] = useState<E[]>(initial);
  const [draft, setDraft] = useState<Omit<E, "id">>({
    title: "",
    beforeUrl: "",
    afterUrl: "",
    pipeline: "UPSCALE_4X",
    order: items.length,
    visible: true,
  });

  return (
    <div className="space-y-4">
      {items.map((e, i) => (
        <Card key={e.id}>
          <CardContent className="grid gap-3 md:grid-cols-2 py-5">
            <div>
              <Label>Title</Label>
              <Input
                value={e.title}
                onChange={(ev) => {
                  const next = [...items];
                  next[i] = { ...e, title: ev.target.value };
                  setItems(next);
                }}
              />
            </div>
            <div>
              <Label>Pipeline</Label>
              <Select
                value={e.pipeline}
                onChange={(ev) => {
                  const next = [...items];
                  next[i] = { ...e, pipeline: ev.target.value };
                  setItems(next);
                }}
              >
                {[
                  "UPSCALE_2X",
                  "UPSCALE_4X",
                  "FACE_ENHANCE",
                  "BG_REMOVE",
                  "RESTORE",
                  "SHARPEN",
                ].map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </Select>
            </div>
            <div className="md:col-span-2">
              <Label>Before URL</Label>
              <Input
                value={e.beforeUrl}
                onChange={(ev) => {
                  const next = [...items];
                  next[i] = { ...e, beforeUrl: ev.target.value };
                  setItems(next);
                }}
              />
            </div>
            <div className="md:col-span-2">
              <Label>After URL</Label>
              <Input
                value={e.afterUrl}
                onChange={(ev) => {
                  const next = [...items];
                  next[i] = { ...e, afterUrl: ev.target.value };
                  setItems(next);
                }}
              />
            </div>
            <div>
              <Label>Order</Label>
              <Input
                type="number"
                value={e.order}
                onChange={(ev) => {
                  const next = [...items];
                  next[i] = { ...e, order: Number(ev.target.value) };
                  setItems(next);
                }}
              />
            </div>
            <div>
              <Label>Visible</Label>
              <div className="mt-2">
                <Switch
                  checked={e.visible}
                  onCheckedChange={(v) => {
                    const next = [...items];
                    next[i] = { ...e, visible: v };
                    setItems(next);
                  }}
                />
              </div>
            </div>
            <div className="md:col-span-2 flex items-center gap-2">
              <Button
                onClick={async () => {
                  await fetch("/api/admin/examples", {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify(items[i]),
                  });
                }}
              >
                Save
              </Button>
              <Button
                variant="destructive"
                onClick={async () => {
                  if (!confirm("Delete?")) return;
                  await fetch(`/api/admin/examples/${e.id}`, {
                    method: "DELETE",
                  });
                  setItems((prev) => prev.filter((x) => x.id !== e.id));
                }}
              >
                Delete
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>Add example</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          <Input
            placeholder="Title"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="md:col-span-2"
          />
          <Input
            placeholder="Before URL"
            value={draft.beforeUrl}
            onChange={(e) => setDraft({ ...draft, beforeUrl: e.target.value })}
            className="md:col-span-2"
          />
          <Input
            placeholder="After URL"
            value={draft.afterUrl}
            onChange={(e) => setDraft({ ...draft, afterUrl: e.target.value })}
            className="md:col-span-2"
          />
          <Select
            value={draft.pipeline}
            onChange={(e) => setDraft({ ...draft, pipeline: e.target.value })}
          >
            {[
              "UPSCALE_2X",
              "UPSCALE_4X",
              "FACE_ENHANCE",
              "BG_REMOVE",
              "RESTORE",
              "SHARPEN",
            ].map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
          <Input
            type="number"
            value={draft.order}
            onChange={(e) =>
              setDraft({ ...draft, order: Number(e.target.value) })
            }
          />
          <div className="md:col-span-2">
            <Button
              onClick={async () => {
                const res = await fetch("/api/admin/examples", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(draft),
                });
                if (res.ok) {
                  const created = await res.json();
                  setItems((prev) => [...prev, created]);
                }
              }}
            >
              Add
            </Button>
          </div>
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
