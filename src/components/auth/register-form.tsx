"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerAction } from "@/lib/supabase/actions";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, null);

  return (
    <form action={action} className="space-y-4">
      {/* Error global */}
      {state && !state.success && !state.fields && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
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
          aria-describedby={
            state && !state.success && state.fields?.["email"]
              ? "email-error"
              : undefined
          }
        />
        {state && !state.success && state.fields?.["email"] && (
          <p id="email-error" className="text-xs text-destructive">
            {state.fields["email"]}
          </p>
        )}
      </div>

      {/* Password */}
      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          required
          aria-describedby={
            state && !state.success && state.fields?.["password"]
              ? "password-error"
              : undefined
          }
        />
        {state && !state.success && state.fields?.["password"] && (
          <p id="password-error" className="text-xs text-destructive">
            {state.fields["password"]}
          </p>
        )}
      </div>

      {/* Konfirmasi password */}
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Ulangi password"
          required
          aria-describedby={
            state && !state.success && state.fields?.["confirmPassword"]
              ? "confirm-error"
              : undefined
          }
        />
        {state && !state.success && state.fields?.["confirmPassword"] && (
          <p id="confirm-error" className="text-xs text-destructive">
            {state.fields["confirmPassword"]}
          </p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Mendaftarkan..." : "Daftar"}
      </Button>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-[#E2DDD3]" />
        <span className="mx-3 shrink text-xs text-muted-foreground">atau</span>
        <div className="flex-grow border-t border-[#E2DDD3]" />
      </div>

      <GoogleSignInButton label="Daftar dengan Google" />

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        Pernah masuk dengan Google? Masuk dengan Google, lalu buat password di
        Pengaturan.
      </p>

      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/login" className="text-primary underline underline-offset-4">
          Masuk
        </Link>
      </p>
    </form>
  );
}
