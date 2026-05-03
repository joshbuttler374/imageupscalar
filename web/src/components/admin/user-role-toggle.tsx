"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function UserRoleToggle({ id, role }: { id: string; role: string }) {
  const router = useRouter();
  const next = role === "ADMIN" ? "USER" : "ADMIN";
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={async () => {
        await fetch(`/api/admin/users/${id}/role`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: next }),
        });
        router.refresh();
      }}
    >
      Make {next}
    </Button>
  );
}
