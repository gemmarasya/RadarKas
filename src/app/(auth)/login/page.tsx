import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Masuk — RadarKas" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const oauthError =
    sp.error === "oauth_failed" || sp.error === "oauth_missing_code"
      ? "Login Google gagal atau dibatalkan. Silakan coba lagi."
      : undefined;

  return (
    <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-6 shadow-sm">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Masuk ke RadarKas</h1>
        <p className="text-sm text-muted-foreground">
          Catat keuangan dengan cepat.
        </p>
      </div>
      <LoginForm initialError={oauthError} />
    </div>
  );
}
