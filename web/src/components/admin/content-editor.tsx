"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

export function ContentEditor({
  initialKey,
  initialData,
  isNew = false,
}: {
  initialKey: string;
  initialData: Record<string, unknown>;
  isNew?: boolean;
}) {
  const [key, setKey] = useState(initialKey);
  const [json, setJson] = useState(JSON.stringify(initialData, null, 2));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isNew ? "Create new block" : `Block: ${key}`}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {isNew ? (
          <Input
            placeholder="key (e.g. hero, seo.home, cta.footer)"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
        ) : null}
        <Textarea
          rows={Math.min(20, json.split("\n").length + 1)}
          className="font-mono text-xs"
          value={json}
          onChange={(e) => setJson(e.target.value)}
        />
        <div className="flex items-center gap-3">
          <Button
            disabled={busy || !key}
            onClick={async () => {
              setBusy(true);
              setMsg(null);
              try {
                JSON.parse(json);
              } catch {
                setMsg("Invalid JSON");
                setBusy(false);
                return;
              }
              const res = await fetch("/api/admin/content", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ key, data: JSON.parse(json) }),
              });
              setBusy(false);
              setMsg(res.ok ? "Saved." : "Error saving.");
            }}
          >
            Save
          </Button>
          {!isNew ? (
            <Button
              variant="destructive"
              disabled={busy}
              onClick={async () => {
                if (!confirm(`Delete content block "${key}"?`)) return;
                setBusy(true);
                await fetch(
                  `/api/admin/content?key=${encodeURIComponent(key)}`,
                  { method: "DELETE" },
                );
                setBusy(false);
                setMsg("Deleted (refresh to remove).");
              }}
            >
              Delete
            </Button>
          ) : null}
          {msg ? <span className="text-xs text-muted-fg">{msg}</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}
