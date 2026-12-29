import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Daftar — RadarKas" };

export default function RegisterPage() {
  return (
    <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-6 shadow-sm">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold">Buat akun</h1>
        <p className="text-sm text-muted-foreground">
          Gratis selamanya untuk penggunaan pribadi.
        </p>
      </div>
      <RegisterForm />
    </div>
  );
}
