"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRupiah } from "@/lib/finance/money";
import { resolveWalletIdByName } from "@/lib/ai/chat-helpers";
import { Check, Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TransactionDraft } from "@/lib/ai/schemas";

interface WalletOption {
  id: string;
  name: string;
}

interface DraftCardProps {
  draftId: string;
  draft: TransactionDraft;
  wallets: WalletOption[];
  onConfirm: (draftId: string, updated: TransactionDraft) => Promise<string | null>;
  onReject: (draftId: string) => void;
}

const TYPE_LABEL = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  transfer: "Transfer",
};

const TYPE_COLOR = {
  expense: "destructive" as const,
  income: "success" as const,
  transfer: "secondary" as const,
};

export function DraftCard({
  draftId,
  draft,
  wallets,
  onConfirm,
  onReject,
}: DraftCardProps) {
  const [editing, setEditing] = useState(false);
  const [amount, setAmount] = useState(String(draft.amount));
  const [description, setDescription] = useState(draft.description);
  const [walletId, setWalletId] = useState(() =>
    resolveWalletIdByName(draft.wallet, wallets)
  );
  const [toWalletId, setToWalletId] = useState(() =>
    resolveWalletIdByName(draft.to_wallet, wallets)
  );
  const [date, setDate] = useState(draft.date);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isTransfer = draft.type === "transfer";
  const parsedAmount = Number.parseInt(amount, 10);
  const validAmount = Number.isInteger(parsedAmount) && parsedAmount > 0;
  const walletReady =
    Boolean(walletId) &&
    (!isTransfer || (Boolean(toWalletId) && toWalletId !== walletId));
  const canSave = validAmount && description.trim().length > 0 && walletReady && !saving;

  async function handleConfirm() {
    if (!canSave) return;
    setError(null);
    setSaving(true);
    try {
      const errMsg = await onConfirm(draftId, {
        ...draft,
        description: description.trim(),
        amount: parsedAmount,
        wallet: walletId,
        to_wallet: isTransfer ? toWalletId : null,
        date,
      });
      if (errMsg) {
        setError(errMsg);
      }
    } catch {
      setError("Gagal menyimpan transaksi. Coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  const walletLabel = walletId
    ? wallets.find((w) => w.id === walletId)?.name ?? "Dompet"
    : null;
  const toWalletLabel = toWalletId
    ? wallets.find((w) => w.id === toWalletId)?.name ?? "Dompet"
    : null;

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-sm font-medium">{description}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={TYPE_COLOR[draft.type]}>{TYPE_LABEL[draft.type]}</Badge>
            {draft.category && (
              <Badge variant="outline" className="text-[10px]">
                {draft.category}
              </Badge>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
          aria-label="Edit draf"
          disabled={saving}
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      {/* Detail / Edit */}
      {editing ? (
        <div className="space-y-3 border-t pt-3">
          <div className="space-y-1">
            <Label className="text-xs">Keterangan</Label>
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={100}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Nominal (Rp)</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min={1}
              step={1}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Tanggal</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 border-t pt-3">
          <div className="min-w-0 space-y-0.5 text-xs text-muted-foreground">
            <p className="truncate">
              {isTransfer ? "Dari" : "Dompet"}:{" "}
              {walletLabel ?? (
                <span className="text-destructive">Pilih dompet</span>
              )}
            </p>
            {isTransfer && (
              <p className="truncate">
                Ke:{" "}
                {toWalletLabel ?? (
                  <span className="text-destructive">Pilih tujuan</span>
                )}
              </p>
            )}
            <p>Tanggal: {date}</p>
          </div>
          <p
            className={cn(
              "shrink-0 text-lg font-bold tabular-nums",
              draft.type === "expense"
                ? "text-destructive"
                : draft.type === "income"
                  ? "text-emerald-600"
                  : "text-foreground"
            )}
          >
            {formatRupiah(validAmount ? parsedAmount : draft.amount)}
          </p>
        </div>
      )}

      {/* Pemilihan dompet selalu terlihat jika belum terisi atau saat edit */}
      {(editing || !walletReady) && (
        <div className="space-y-2 border-t pt-2">
          {wallets.length === 0 ? (
            <p className="text-xs text-destructive">
              Belum ada dompet aktif. Tambahkan dompet terlebih dahulu.
            </p>
          ) : (
            <>
              <div className="space-y-1">
                <Label className="text-xs">
                  {isTransfer ? "Dari dompet" : "Dompet"}
                </Label>
                <Select value={walletId} onValueChange={setWalletId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih dompet" />
                  </SelectTrigger>
                  <SelectContent>
                    {wallets.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        {w.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {isTransfer && (
                <div className="space-y-1">
                  <Label className="text-xs">Ke dompet</Label>
                  <Select value={toWalletId} onValueChange={setToWalletId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Pilih dompet tujuan" />
                    </SelectTrigger>
                    <SelectContent>
                      {wallets
                        .filter((w) => w.id !== walletId)
                        .map((w) => (
                          <SelectItem key={w.id} value={w.id}>
                            {w.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="py-2">
          <AlertDescription className="text-xs">{error}</AlertDescription>
        </Alert>
      )}

      {/* Aksi */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10"
          onClick={() => onReject(draftId)}
          disabled={saving}
        >
          <X className="h-4 w-4" /> Tolak
        </Button>
        <Button
          type="button"
          size="sm"
          className="flex-1 gap-1.5"
          onClick={handleConfirm}
          disabled={!canSave}
        >
          <Check className="h-4 w-4" /> {saving ? "Menyimpan…" : "Simpan"}
        </Button>
      </div>
    </div>
  );
}
