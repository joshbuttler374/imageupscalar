"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select } from "@/components/ui/select";

type B = {
  id: string;
  message: string;
  href?: string | null;
  variant: string;
  enabled: boolean;
};

export function BannerEditor({ initial }: { initial: B }) {
  const [b, setB] = useState<B>(initial);
  const [saved, setSaved] = useState(false);
  return (
    <Card>
      <CardContent className="grid gap-3 py-5">
        <div>
          <label className="text-xs uppercase text-muted-fg">Message</label>
          <Input
            value={b.message}
            onChange={(e) => setB({ ...b, message: e.target.value })}
          />
        </div>
        <div>
          <label className="text-xs uppercase text-muted-fg">Link (optional)</label>
          <Input
            placeholder="/upload"
            value={b.href ?? ""}
            onChange={(e) => setB({ ...b, href: e.target.value })}
          />
        </div>
        <div>
          <label className="text-xs uppercase text-muted-fg">Variant</label>
          <Select
            value={b.variant}
            onChange={(e) => setB({ ...b, variant: e.target.value })}
          >
            <option value="info">Info (blue)</option>
            <option value="warn">Warn (amber)</option>
            <option value="success">Success (green)</option>
          </Select>
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={b.enabled}
            onCheckedChange={(v) => setB({ ...b, enabled: v })}
          />
          <span className="text-sm">Enabled</span>
        </div>
        <div className="flex items-center gap-3">
          <Button
            onClick={async () => {
              await fetch("/api/admin/banner", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(b),
              });
              setSaved(true);
              setTimeout(() => setSaved(false), 1500);
            }}
          >
            Save
          </Button>
          {saved ? (
            <span className="text-xs text-emerald-300">Saved.</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
