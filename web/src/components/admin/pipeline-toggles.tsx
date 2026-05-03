"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";

type Pipelines = Record<string, boolean>;
type Limits = {
  guestPerHour: number;
  userPerHour: number;
  apiPerHour: number;
  maxBatchGuest: number;
  maxBatchUser: number;
  maxFileSizeMb: number;
};

const ORDER = [
  "UPSCALE_2X",
  "UPSCALE_4X",
  "FACE_ENHANCE",
  "BG_REMOVE",
  "RESTORE",
  "SHARPEN",
];

export function PipelineToggles({
  initialPipelines,
  initialLimits,
}: {
  initialPipelines: Pipelines;
  initialLimits: Limits;
}) {
  const [p, setP] = useState<Pipelines>(initialPipelines);
  const [l, setL] = useState<Limits>(initialLimits);
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Pipelines</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {ORDER.map((k) => (
            <div
              key={k}
              className="flex items-center justify-between border border-border rounded-md p-3"
            >
              <span>{k}</span>
              <Switch
                checked={p[k] !== false}
                onCheckedChange={(v) => setP({ ...p, [k]: v })}
              />
            </div>
          ))}
          <Button
            onClick={async () => {
              await fetch("/api/admin/setting", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({
                  key: "pipelines.enabled",
                  value: p,
                }),
              });
              setSaved("pipelines");
              setTimeout(() => setSaved(null), 1500);
            }}
          >
            Save pipelines
          </Button>
          {saved === "pipelines" ? (
            <span className="ml-3 text-xs text-emerald-300">Saved.</span>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Limits</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["guestPerHour", "Guest / hour"],
              ["userPerHour", "User / hour"],
              ["apiPerHour", "API key / hour"],
              ["maxBatchGuest", "Max batch (guest)"],
              ["maxBatchUser", "Max batch (user)"],
              ["maxFileSizeMb", "Max file size (MB)"],
            ] as const
          ).map(([k, label]) => (
            <div key={k}>
              <label className="text-xs uppercase text-muted-fg">{label}</label>
              <Input
                type="number"
                value={l[k]}
                onChange={(e) =>
                  setL({ ...l, [k]: Number(e.target.value) })
                }
              />
            </div>
          ))}
          <div className="sm:col-span-2">
            <Button
              onClick={async () => {
                await fetch("/api/admin/setting", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ key: "limits", value: l }),
                });
                setSaved("limits");
                setTimeout(() => setSaved(null), 1500);
              }}
            >
              Save limits
            </Button>
            {saved === "limits" ? (
              <span className="ml-3 text-xs text-emerald-300">Saved.</span>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
