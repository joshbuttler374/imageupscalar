import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { Role } from "@prisma/client";
import {
  LayoutDashboard,
  Type,
  Sparkles,
  Megaphone,
  Image as ImageIcon,
  Users,
  ToggleRight,
  ScanLine,
} from "lucide-react";

export const metadata = { title: "Admin" };

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/content", label: "Content", icon: Type },
  { href: "/admin/features", label: "Features", icon: Sparkles },
  { href: "/admin/banners", label: "Banner", icon: Megaphone },
  { href: "/admin/examples", label: "Examples", icon: ImageIcon },
  { href: "/admin/pipelines", label: "Pipelines", icon: ToggleRight },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/jobs", label: "Jobs", icon: ScanLine },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=/admin");
  if (user.role !== Role.ADMIN)
    redirect("/?error=admin-only");
  return (
    <div className="container py-8 grid gap-8 lg:grid-cols-[220px,1fr]">
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="text-xs uppercase tracking-wide text-muted-fg mb-3">
          Admin
        </div>
        <nav className="grid gap-1 text-sm">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-white/80 hover:bg-white/5 hover:text-white"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
