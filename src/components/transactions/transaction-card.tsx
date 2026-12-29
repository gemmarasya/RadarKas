"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatRupiah } from "@/lib/finance/money";
import { toJakartaDate } from "@/lib/finance/date";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { deleteTransactionAction } from "@/lib/transaction/actions";
import type { TransactionType } from "@/lib/transaction/validation";

interface WalletOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
  kind: "expense" | "income";
}

interface TransactionCardProps {
  id?: string;
  type: TransactionType;
  amount: number;
  merchant: string | null;
  walletId?: string;
  walletName: string;
  toWalletId?: string | null;
  toWalletName?: string | null;
  occurredAt: string;
  categoryId?: string | null;
  categoryName?: string | null;
  itemCount?: number;
  wallets?: WalletOption[];
  categories?: CategoryOption[];
  showActions?: boolean;
}

const TYPE_META = {
  expense:  { icon: ArrowDownLeft,  label: "Pengeluaran", color: "text-destructive",     bg: "bg-red-50" },
  income:   { icon: ArrowUpRight,   label: "Pemasukan",   color: "text-emerald-600",     bg: "bg-emerald-50" },
  transfer: { icon: ArrowLeftRight, label: "Transfer",    color: "text-muted-foreground", bg: "bg-slate-50" },
};

export function TransactionCard({
  id,
  type,
  amount,
  merchant,
  walletId,
  walletName,
  toWalletId,
  toWalletName,
  occurredAt,
  categoryId,
  categoryName,
  itemCount,
  wallets,
  categories,
  showActions = false,
}: TransactionCardProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const meta = TYPE_META[type];
  const Icon = meta.icon;
  const dateStr = toJakartaDate(occurredAt);

  const description = merchant ?? meta.label;
  const walletLabel =
    type === "transfer" && toWalletName
      ? `${walletName} → ${toWalletName}`
      : walletName;

  async function handleDelete() {
    if (!id) return;
    if (!confirm(`Hapus transaksi "${description}" (${formatRupiah(amount)})?`)) {
      return;
    }
    setError(null);
    setDeleting(true);
    try {
      const res = await deleteTransactionAction(id);
      if (!res.success) {
        setError(res.error);
      }
    } catch {
      setError("Gagal menghapus transaksi. Coba lagi.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-2 rounded-xl border bg-card p-3.5">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
            meta.bg
          )}
        >
          <Icon className={cn("h-4 w-4", meta.color)} />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{description}</p>
          <p className="truncate text-xs text-muted-foreground">
            {walletLabel}
            {categoryName && ` · ${categoryName}`}
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className={cn("text-sm font-semibold tabular-nums", meta.color)}>
            {type === "expense" ? "−" : type === "income" ? "+" : ""}
            {formatRupiah(amount)}
          </p>
          <p className="text-[10px] text-muted-foreground">{dateStr}</p>
        </div>
      </div>

      {showActions && id && walletId && (
        <div className="flex items-center justify-end gap-1 border-t pt-2">
          <TransactionForm
            mode="edit"
            wallets={wallets ?? []}
            categories={categories ?? []}
            defaultValues={{
              id,
              type,
              amount,
              walletId,
              toWalletId: toWalletId ?? null,
              categoryId: categoryId ?? null,
              merchant,
              occurredAt,
              itemCount: itemCount ?? 1,
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-destructive"
            onClick={handleDelete}
            disabled={deleting}
            aria-label="Hapus transaksi"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {deleting ? "Menghapus…" : "Hapus"}
          </Button>
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="py-2">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
