"use client";

import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function LoginInner() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/";

  return (
    <section className="container py-20 max-w-md">
      <Card>
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <p className="text-sm text-muted-fg mt-1">
            Optional. Guests can use the upscaler without an account.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => signIn("google", { callbackUrl })}
          >
            Continue with Google
          </Button>
          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-bg-elevated px-2 text-muted-fg">or</span>
            </div>
          </div>
          {sent ? (
            <div className="rounded-lg border border-border p-4 text-sm">
              Magic link sent to <strong>{email}</strong>. Check your inbox.
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await signIn("email", { email, callbackUrl, redirect: false });
                setSent(true);
              }}
              className="space-y-3"
            >
              <Input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button type="submit" className="w-full">
                Send magic link
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

export default function Login() {
  return (
    <Suspense>
      <LoginInner />
    </Suspense>
  );
}
