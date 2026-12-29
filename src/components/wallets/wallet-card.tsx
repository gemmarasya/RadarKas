"use client";

import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  Building2,
  Smartphone,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRupiah } from "@/lib/finance/money";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WalletForm } from "@/components/wallets/wallet-form";
import {
  archiveWalletAction,
  restoreWalletAction,
} from "@/lib/wallet/actions";
import {
  getPurposeLabel,
  type WalletPurpose,
  type WalletType,
} from "@/lib/wallet/catalog";

interface WalletCardProps {
  id: string;
  name: string;
  type: WalletType;
  purpose: WalletPurpose | null;
  initial_balance: number;
  balance: number;
  archived?: boolean;
}

const TYPE_META = {
  bank: {
    label: "Bank",
    icon: Building2,
    class: "bg-[#1E6F5C]/10 text-[#1E6F5C] border-[#1E6F5C]/20",
  },
  ewallet: {
    label: "E-Wallet",
    icon: Smartphone,
    class: "bg-[#D96B43]/10 text-[#D96B43] border-[#D96B43]/20",
  },
  cash: {
    label: "Tunai",
    icon: Wallet,
    class: "bg-[#EAE2D6] text-[#1F2D28] border-[#E2DDD3]",
  },
};

export function WalletCard({
  id,
  name,
  type,
  purpose,
  initial_balance,
  balance,
  archived = false,
}: WalletCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = TYPE_META[type];
  const Icon = meta.icon;

  async function handleArchive() {
    if (
      !confirm(
        `Arsipkan dompet "${name}"? Dompet akan disembunyikan tanpa menghapus riwayat transaksi.`
      )
    ) {
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const res = await archiveWalletAction(id);
      if (!res.success) setError(res.error);
    } catch {
      setError("Gagal mengarsipkan dompet. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRestore() {
    setError(null);
    setBusy(true);
    try {
      const res = await restoreWalletAction(id);
      if (!res.success) setError(res.error);
    } catch {
      setError("Gagal memulihkan dompet. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className={cn(
        "space-y-2.5 rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm transition-opacity",
        archived && "opacity-75"
      )}
    >
      <div className="flex items-center gap-3">
        {/* Ikon */}
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
            meta.class
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate font-semibold text-[#1F2D28]">{name}</p>
            {purpose && (
              <Badge
                variant="secondary"
                className="rounded-full bg-[#EAE2D6]/70 text-[10px] font-medium text-[#1F2D28]"
              >
                {getPurposeLabel(purpose)}
              </Badge>
            )}
            {archived && (
              <Badge
                variant="outline"
                className="shrink-0 rounded-full text-[10px]"
              >
                Diarsipkan
              </Badge>
            )}
          </div>
          <p className="text-xs text-[#5C6B65]">{meta.label}</p>
        </div>

        {/* Saldo */}
        <div className="shrink-0 text-right">
          <p
            className={cn(
              "font-bold tabular-nums",
              balance < 0 ? "text-[#C84B31]" : "text-[#1F2D28]"
            )}
          >
            {formatRupiah(balance)}
          </p>
        </div>
      </div>

      {/* Aksi */}
      <div className="flex items-center justify-end gap-1 border-t border-[#E2DDD3]/70 pt-2">
        <WalletForm
          mode="edit"
          defaultValues={{ id, name, type, purpose, initial_balance }}
        />
        {archived ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-[#1E6F5C] hover:bg-[#1E6F5C]/10"
            onClick={handleRestore}
            disabled={busy}
            aria-label={`Pulihkan dompet ${name}`}
          >
            <ArchiveRestore className="h-3.5 w-3.5" />
            {busy ? "Memulihkan…" : "Pulihkan"}
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-[#5C6B65] hover:text-[#C84B31]"
            onClick={handleArchive}
            disabled={busy}
            aria-label={`Arsipkan dompet ${name}`}
          >
            <Archive className="h-3.5 w-3.5" />
            {busy ? "Mengarsipkan…" : "Arsipkan"}
          </Button>
        )}
      </div>

      {error && (
        <Alert variant="destructive" className="py-2">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
