"use client";

import { useActionState, useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Mail } from "lucide-react";
import {
  requestReauthAction,
  updatePasswordAction,
} from "@/lib/supabase/actions";
import { PasswordInput } from "@/components/ui/password-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

export function PasswordSettingsForm({
  hasEmailPassword,
}: {
  hasEmailPassword: boolean;
}) {
  const [formKey, setFormKey] = useState(0);
  const [showReauth, setShowReauth] = useState(false);
  const [reauthBusy, setReauthBusy] = useState(false);
  const [reauthNotice, setReauthNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [state, action, pending] = useActionState(updatePasswordAction, null);

  useEffect(() => {
    if (state?.success) {
      setShowReauth(false);
      setReauthNotice(null);
      setFormKey((k) => k + 1);
    } else if (state && !state.success && state.needsReauth) {
      setShowReauth(true);
    }
  }, [state]);

  async function handleSendReauth() {
    setReauthBusy(true);
    setReauthNotice(null);
    try {
      const res = await requestReauthAction();
      if (res.success) {
        setReauthNotice({ kind: "success", text: res.message });
      } else {
        setReauthNotice({ kind: "error", text: res.error });
      }
    } catch {
      setReauthNotice({
        kind: "error",
        text: "Gagal mengirim kode verifikasi. Coba keluar lalu masuk kembali.",
      });
    } finally {
      setReauthBusy(false);
    }
  }

  return (
    <form key={formKey} action={action} className="space-y-4">
      {state?.success && (
        <Alert className="border-[#1E6F5C]/30 bg-[#1E6F5C]/10 text-[#1F2D28]">
          <CheckCircle2 className="h-4 w-4 text-[#1E6F5C]" />
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      {state && !state.success && !state.fields && (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

      {reauthNotice && (
        <Alert
          variant={reauthNotice.kind === "error" ? "destructive" : "default"}
          className={
            reauthNotice.kind === "success"
              ? "border-[#1E6F5C]/30 bg-[#1E6F5C]/10 text-[#1F2D28]"
              : undefined
          }
        >
          <AlertDescription>{reauthNotice.text}</AlertDescription>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="settings-password">
          {hasEmailPassword ? "Password Baru" : "Buat Password"}
        </Label>
        <PasswordInput
          id="settings-password"
          name="password"
          autoComplete="new-password"
          placeholder="Minimal 8 karakter"
          required
          aria-describedby={
            state && !state.success && state.fields?.["password"]
              ? "settings-password-error"
              : undefined
          }
        />
        {state && !state.success && state.fields?.["password"] && (
          <p id="settings-password-error" className="text-xs text-destructive">
            {state.fields["password"]}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="settings-confirm-password">Konfirmasi Password</Label>
        <PasswordInput
          id="settings-confirm-password"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Ulangi password"
          required
          aria-describedby={
            state && !state.success && state.fields?.["confirmPassword"]
              ? "settings-confirm-error"
              : undefined
          }
        />
        {state && !state.success && state.fields?.["confirmPassword"] && (
          <p id="settings-confirm-error" className="text-xs text-destructive">
            {state.fields["confirmPassword"]}
          </p>
        )}
      </div>

      {showReauth && (
        <div className="space-y-3 rounded-xl border border-[#E2DDD3] bg-[#FAFAF7] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#5C6B65]">
              Verifikasi ulang diperlukan oleh pengaturan keamanan akun.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSendReauth}
              disabled={reauthBusy || pending}
              className="gap-1.5 rounded-lg"
            >
              <Mail className="h-3.5 w-3.5" />
              {reauthBusy ? "Mengirim..." : "Kirim kode verifikasi"}
            </Button>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-nonce" className="text-xs">
              Kode verifikasi (dari email)
            </Label>
            <Input
              id="settings-nonce"
              name="nonce"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Masukkan kode verifikasi"
              maxLength={16}
            />
          </div>
        </div>
      )}

      <Button
        type="submit"
        disabled={pending}
        className="w-full gap-2 rounded-xl bg-[#1E6F5C] text-white hover:bg-[#175848] sm:w-auto"
      >
        <KeyRound className="h-4 w-4" />
        {pending ? "Menyimpan..." : "Simpan Password"}
      </Button>
    </form>
  );
}
