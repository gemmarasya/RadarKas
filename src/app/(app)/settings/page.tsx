import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { PasswordSettingsForm } from "@/components/settings/password-settings-form";

export const metadata: Metadata = { title: "Pengaturan — RadarKas" };

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const providers = new Set(
    (user.identities ?? []).map((identity) => identity.provider)
  );
  const hasGoogle = providers.has("google");
  const hasEmailPassword = providers.has("email");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
          Pengaturan
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Kelola metode masuk akun RadarKas kamu
        </p>
      </div>

      {/* Ringkasan akun */}
      <section className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1E6F5C]/10 text-[#1E6F5C]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="text-xs text-[#5C6B65]">Email akun</p>
              <p className="truncate text-sm font-semibold text-[#1F2D28]">
                {user.email ?? "—"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {hasGoogle && (
                <Badge
                  variant="outline"
                  className="rounded-full border-[#1E6F5C]/25 bg-[#1E6F5C]/10 text-[11px] text-[#1E6F5C]"
                >
                  Google terhubung
                </Badge>
              )}
              {hasEmailPassword && (
                <Badge
                  variant="outline"
                  className="rounded-full border-[#E2DDD3] bg-[#FAFAF7] text-[11px] text-[#1F2D28]"
                >
                  <Mail className="mr-1 h-3 w-3" />
                  Email &amp; Password aktif
                </Badge>
              )}
              {!hasGoogle && !hasEmailPassword && (
                <Badge variant="outline" className="rounded-full text-[11px]">
                  Akun aktif
                </Badge>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Buat / ubah password */}
      <section className="space-y-4 rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAE2D6] text-[#1F2D28]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#1F2D28]">
              Buat / ubah password
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#5C6B65]">
              {hasEmailPassword
                ? "Ubah password untuk login manual dengan email dan password."
                : "Jika akun ini dibuat lewat Google, buat password di sini agar kamu juga bisa masuk secara manual dengan email dan password."}
            </p>
          </div>
        </div>

        <PasswordSettingsForm hasEmailPassword={hasEmailPassword} />
      </section>
    </div>
  );
}
