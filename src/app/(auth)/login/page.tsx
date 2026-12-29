import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Masuk — RadarKas" };

export default function LoginPage() {
  return (
    <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-6 shadow-sm">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Masuk ke RadarKas</h1>
        <p className="text-sm text-muted-foreground">
          Catat keuangan dengan cepat.
        </p>
      </div>
      <LoginForm />
    </div>
  );
}
