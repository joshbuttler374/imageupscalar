import Link from "next/link";

const COLORS = {
  info: "bg-sky-500/15 border-sky-500/30 text-sky-200",
  warn: "bg-amber-500/15 border-amber-500/30 text-amber-200",
  success: "bg-emerald-500/15 border-emerald-500/30 text-emerald-200",
} as const;

export function Banner({
  message,
  href,
  variant = "info",
}: {
  message: string;
  href?: string;
  variant?: keyof typeof COLORS;
}) {
  const className = `block border-b text-sm ${COLORS[variant]}`;
  if (href) {
    return (
      <Link href={href} className={className}>
        <div className="container py-2">{message}</div>
      </Link>
    );
  }
  return (
    <div className={className}>
      <div className="container py-2">{message}</div>
    </div>
  );
}
