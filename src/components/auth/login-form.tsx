"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { loginAction } from "@/lib/supabase/actions";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function LoginForm({ initialError }: { initialError?: string }) {
  const [hydrated, setHydrated] = useState(false);
  const [state, action, pending] = useActionState(loginAction, null);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (state?.success) {
      window.location.assign("/dashboard");
    }
  }, [state]);

  const busy = pending || Boolean(state?.success);
  const errorMessage =
    state && !state.success ? state.error : initialError;

  return (
    <form action={action} className="space-y-4">
      {/* Error — sengaja tidak membocorkan apakah email terdaftar / metode daftar */}
      {errorMessage && (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      )}

      {/* Email */}
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="kamu@email.com"
          required
        />
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
        </div>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          placeholder="Password kamu"
          required
        />
      </div>

      <Button type="submit" className="w-full" disabled={!hydrated || busy}>
        {state?.success ? "Mengalihkan..." : pending ? "Masuk..." : "Masuk"}
      </Button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#E2DDD3]" />
        <span className="mx-3 shrink text-xs text-muted-foreground">atau</span>
        <div className="flex-grow border-t border-[#E2DDD3]" />
      </div>

      <GoogleSignInButton label="Masuk dengan Google" />

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Pernah masuk dengan Google? Masuk dengan Google, lalu buat password di
        Pengaturan.
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/register" className="text-primary underline underline-offset-4">
          Daftar
        </Link>
      </p>
    </form>
  );
}
