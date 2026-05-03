"use client";

import Link from "next/link";
import { Sparkles, LogOut, LayoutDashboard, ImageUp } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function Nav() {
  const { data: session, status } = useSession();
  const isAdmin =
    // @ts-expect-error - we add role to session
    (session?.user?.role as string | undefined) === "ADMIN";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-bg/70 backdrop-blur-md">
      <div className="container flex h-14 items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="grid h-7 w-7 place-items-center rounded-md bg-accent-gradient shadow-glow">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold tracking-tight">imageupscalar</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1 text-sm text-white/80">
          <Link className="px-3 py-1.5 hover:text-white" href="/upload">
            Upload
          </Link>
          <Link className="px-3 py-1.5 hover:text-white" href="/history">
            History
          </Link>
          <Link className="px-3 py-1.5 hover:text-white" href="/api-docs">
            API
          </Link>
          {isAdmin ? (
            <Link className="px-3 py-1.5 hover:text-white" href="/admin">
              Admin
            </Link>
          ) : null}
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild size="sm" variant="ghost" className="hidden sm:inline-flex">
            <Link href="/upload">
              <ImageUp className="h-4 w-4" />
              Upload
            </Link>
          </Button>
          {status === "authenticated" ? (
            <>
              <Button asChild size="sm" variant="secondary">
                <Link href="/history">
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => signOut({ callbackUrl: "/" })}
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
