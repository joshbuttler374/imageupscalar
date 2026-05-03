"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function CreateKeyForm() {
  const [name, setName] = useState("");
  const [created, setCreated] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const res = await fetch("/api/account/api-keys", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ name }),
          });
          if (res.ok) {
            const j = await res.json();
            setCreated(j.key);
            setName("");
            router.refresh();
          }
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex-1 min-w-[200px]">
        <label className="text-xs uppercase tracking-wide text-muted-fg">
          Name
        </label>
        <Input
          className="mt-1"
          required
          placeholder="my-integration"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={busy}>
        Create key
      </Button>
      {created ? (
        <div className="basis-full mt-2 text-xs">
          <div className="text-muted-fg">Copy this now — it won't be shown again:</div>
          <code className="block bg-black/40 rounded p-2 mt-1 break-all">
            {created}
          </code>
        </div>
      ) : null}
    </form>
  );
}

export function RevokeButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <Button
      size="sm"
      variant="destructive"
      disabled={busy}
      onClick={async () => {
        if (!confirm("Revoke this key? It will stop working immediately.")) return;
        setBusy(true);
        try {
          await fetch(`/api/account/api-keys/${id}`, { method: "DELETE" });
          router.refresh();
        } finally {
          setBusy(false);
        }
      }}
    >
      Revoke
    </Button>
  );
}
