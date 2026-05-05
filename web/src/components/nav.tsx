"use client";

import Link from "next/link";
import { LogOut, LayoutDashboard, ImageUp, Sparkles } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";

export function Nav() {
  const { data: session, status } = useSession();
  const isAdmin =
    // @ts-expect-error - we add role to session
    (session?.user?.role as string | undefined) === "ADMIN";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg-elevated/85 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-accent-gradient shadow-soft">
            <ImageUp className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold text-base tracking-tight text-fg">
            imageupscalar
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm text-fg/70">
          <Link
            className="px-3 py-1.5 hover:text-fg transition-colors"
            href="/upload"
          >
            Upload
          </Link>
          <Link
            className="px-3 py-1.5 hover:text-fg transition-colors"
            href="/history"
          >
            History
          </Link>
          <Link
            className="px-3 py-1.5 hover:text-fg transition-colors"
            href="/api-docs"
          >
            API
          </Link>
          {isAdmin ? (
            <Link
              className="px-3 py-1.5 hover:text-fg transition-colors"
              href="/admin"
            >
              Admin
            </Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-2">
          <span
            className="hidden lg:inline-flex items-center gap-1 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-xs font-medium text-accent"
            title="No credits, no paywalls, no signup required"
          >
            <Sparkles className="h-3 w-3" />
            100% free
          </span>
          <ThemeToggle />
          {status === "authenticated" ? (
            <>
              <Button
                asChild
                size="sm"
                variant="secondary"
                className="hidden sm:inline-flex"
              >
                <Link href="/history">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => signOut({ callbackUrl: "/" })}
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link href="/login">Sign in</Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
