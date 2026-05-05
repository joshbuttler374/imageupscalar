import * as React from "react";
import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "outline" | "success" | "warn" | "info";
}) {
  const styles = {
    default: "bg-bg-subtle text-fg border-border",
    outline: "border-border-strong text-fg/80 bg-transparent",
    success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    warn: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30",
    info: "bg-accent/10 text-accent border-accent/20",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs",
        styles[variant],
        className,
      )}
      {...props}
    />
  );
}
