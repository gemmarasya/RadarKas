"use client";

import { useState } from "react";
import { Archive, Building2, Smartphone, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRupiah } from "@/lib/finance/money";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { WalletForm } from "@/components/wallets/wallet-form";
import { archiveWalletAction } from "@/lib/wallet/actions";

interface WalletCardProps {
  id: string;
  name: string;
  type: "bank" | "ewallet" | "cash";
  initial_balance: number;
  balance: number;
  archived?: boolean;
}

const TYPE_META = {
  bank:    { label: "Bank",     icon: Building2,  class: "bg-blue-50 text-blue-700 border-blue-200" },
  ewallet: { label: "E-Wallet", icon: Smartphone, class: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  cash:    { label: "Tunai",    icon: Wallet,     class: "bg-slate-50 text-slate-700 border-slate-200" },
};

export function WalletCard({
  id,
  name,
  type,
  initial_balance,
  balance,
  archived = false,
}: WalletCardProps) {
  const [archiving, setArchiving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = TYPE_META[type];
  const Icon = meta.icon;

  async function handleArchive() {
    if (!confirm(`Arsipkan dompet "${name}"?`)) return;
    setError(null);
    setArchiving(true);
    try {
      const res = await archiveWalletAction(id);
      if (!res.success) {
        setError(res.error);
      }
    } catch {
      setError("Gagal mengarsipkan dompet. Coba lagi.");
    } finally {
      setArchiving(false);
    }
  }

  return (
    <div
      className={cn(
        "space-y-2 rounded-xl border bg-card p-3.5 shadow-sm transition-opacity",
        archived && "opacity-60"
      )}
    >
      <div className="flex items-center gap-3">
        {/* Ikon */}
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border",
            meta.class
          )}
        >
          <Icon className="h-5 w-5" />
        </div>

        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate font-medium">{name}</p>
            {archived && (
              <Badge variant="outline" className="shrink-0 text-[10px]">
                Arsip
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{meta.label}</p>
        </div>

        {/* Saldo */}
        <div className="shrink-0 text-right">
          <p
            className={cn(
              "font-semibold tabular-nums",
              balance < 0 ? "text-destructive" : "text-foreground"
            )}
          >
            {formatRupiah(balance)}
          </p>
        </div>
      </div>

      {/* Aksi */}
      <div className="flex items-center justify-end gap-1 border-t pt-2">
        <WalletForm
          mode="edit"
          defaultValues={{ id, name, type, initial_balance }}
        />
        {!archived && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-destructive"
            onClick={handleArchive}
            disabled={archiving}
            aria-label={`Arsipkan dompet ${name}`}
          >
            <Archive className="h-3.5 w-3.5" />
            {archiving ? "Mengarsipkan…" : "Arsipkan"}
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
