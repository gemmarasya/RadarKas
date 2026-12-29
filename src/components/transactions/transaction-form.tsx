"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Plus } from "lucide-react";
import { toJakartaDate } from "@/lib/finance/date";
import {
  createTransactionAction,
  updateTransactionAction,
} from "@/lib/transaction/actions";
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

interface TransactionFormDefaults {
  id: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  toWalletId?: string | null;
  categoryId?: string | null;
  merchant?: string | null;
  occurredAt: string; // ISO or YYYY-MM-DD
  itemCount?: number;
}

interface TransactionFormProps {
  mode?: "create" | "edit";
  wallets?: WalletOption[];
  categories?: CategoryOption[];
  defaultType?: TransactionType;
  defaultValues?: TransactionFormDefaults;
}

const NO_CATEGORY = "__none__";

export function TransactionForm({
  mode = "create",
  wallets = [],
  categories = [],
  defaultType = "expense",
  defaultValues,
}: TransactionFormProps) {
  const initialType: TransactionType = defaultValues?.type ?? defaultType;
  const [open, setOpen] = useState(false);
  const [txType, setTxType] = useState<TransactionType>(initialType);
  const [walletId, setWalletId] = useState(defaultValues?.walletId ?? "");
  const [toWalletId, setToWalletId] = useState(defaultValues?.toWalletId ?? "");
  const [categoryId, setCategoryId] = useState(
    defaultValues?.categoryId ?? NO_CATEGORY
  );
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [formKey, setFormKey] = useState(0);

  const serverAction =
    mode === "edit" ? updateTransactionAction : createTransactionAction;
  const [state, action, pending] = useActionState(serverAction, null);

  useEffect(() => {
    if (state?.success) {
      setOpen(false);
      if (mode === "create") {
        setIdempotencyKey(crypto.randomUUID());
        setTxType(defaultType);
        setWalletId("");
        setToWalletId("");
        setCategoryId(NO_CATEGORY);
      }
      setFormKey((k) => k + 1);
    }
  }, [state, mode, defaultType]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      if (mode === "create") {
        setIdempotencyKey(crypto.randomUUID());
      } else if (defaultValues) {
        setTxType(defaultValues.type);
        setWalletId(defaultValues.walletId);
        setToWalletId(defaultValues.toWalletId ?? "");
        setCategoryId(defaultValues.categoryId ?? NO_CATEGORY);
      }
      setFormKey((k) => k + 1);
    }
  }

  function handleTypeChange(value: string) {
    const nextType: TransactionType =
      value === "income" || value === "transfer" ? value : "expense";
    setTxType(nextType);
    if (nextType === "transfer") {
      setCategoryId(NO_CATEGORY);
    } else {
      setToWalletId("");
      setCategoryId(NO_CATEGORY);
    }
  }

  const isTransfer = txType === "transfer";
  const relevantCategories = categories.filter((c) =>
    txType === "income" ? c.kind === "income" : c.kind === "expense"
  );

  // Gunakan zona waktu Asia/Jakarta (WIB), bukan UTC (T-07).
  const defaultDate = defaultValues?.occurredAt
    ? toJakartaDate(defaultValues.occurredAt)
    : toJakartaDate(new Date());

  const idPrefix = `tx-${mode}-${defaultValues?.id ?? "new"}`;
  const isMultiItemEdit = mode === "edit" && (defaultValues?.itemCount ?? 0) > 1;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {mode === "create" ? (
          <Button
            className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-lg"
            size="icon"
            aria-label="Tambah transaksi"
          >
            <Plus className="h-6 w-6" />
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            aria-label="Edit transaksi"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Catat Transaksi" : "Edit Transaksi"}
          </DialogTitle>
        </DialogHeader>

        <form key={formKey} action={action} className="space-y-4">
          {mode === "edit" && defaultValues?.id && (
            <input type="hidden" name="id" value={defaultValues.id} />
          )}
          {mode === "create" && idempotencyKey && (
            <input type="hidden" name="idempotency_key" value={idempotencyKey} />
          )}
          <input type="hidden" name="type" value={txType} />
          <input type="hidden" name="wallet_id" value={walletId} />
          {isTransfer && (
            <input type="hidden" name="to_wallet_id" value={toWalletId} />
          )}
          {!isTransfer && (
            <input
              type="hidden"
              name="category_id"
              value={categoryId === NO_CATEGORY ? "" : categoryId}
            />
          )}

          {state && !state.success && !state.fields && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          {isMultiItemEdit && (
            <Alert>
              <AlertDescription className="text-xs">
                Transaksi ini memiliki {defaultValues?.itemCount} item. Jika
                disimpan dari form ini, seluruh item akan digabung menjadi 1
                item.
              </AlertDescription>
            </Alert>
          )}

          {/* Jenis */}
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-type`}>Jenis</Label>
            <Select value={txType} onValueChange={handleTypeChange}>
              <SelectTrigger id={`${idPrefix}-type`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">Pengeluaran</SelectItem>
                <SelectItem value="income">Pemasukan</SelectItem>
                <SelectItem value="transfer">Transfer</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Nominal */}
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-amount`}>Nominal (Rp)</Label>
            <Input
              id={`${idPrefix}-amount`}
              name="amount"
              type="number"
              min={1}
              step={1}
              placeholder="22000"
              defaultValue={defaultValues?.amount}
              required
            />
            {state && !state.success && state.fields?.["amount"] && (
              <p className="text-xs text-destructive">{state.fields["amount"]}</p>
            )}
          </div>

          {/* Dompet asal */}
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-wallet`}>
              {isTransfer ? "Dari dompet" : "Dompet"}
            </Label>
            {wallets.length === 0 ? (
              <p className="rounded-md border border-dashed px-3 py-2 text-xs text-muted-foreground">
                Belum ada dompet aktif. Tambahkan dompet terlebih dahulu.
              </p>
            ) : (
              <Select value={walletId} onValueChange={setWalletId}>
                <SelectTrigger id={`${idPrefix}-wallet`}>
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
            )}
            {state && !state.success && state.fields?.["wallet_id"] && (
              <p className="text-xs text-destructive">
                {state.fields["wallet_id"]}
              </p>
            )}
          </div>

          {/* Dompet tujuan (hanya transfer) */}
          {isTransfer && (
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-to-wallet`}>Ke dompet</Label>
              <Select value={toWalletId} onValueChange={setToWalletId}>
                <SelectTrigger id={`${idPrefix}-to-wallet`}>
                  <SelectValue placeholder="Pilih tujuan" />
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
              {state && !state.success && state.fields?.["to_wallet_id"] && (
                <p className="text-xs text-destructive">
                  {state.fields["to_wallet_id"]}
                </p>
              )}
            </div>
          )}

          {/* Kategori (bukan transfer) */}
          {!isTransfer && (
            <div className="space-y-1.5">
              <Label htmlFor={`${idPrefix}-category`}>Kategori</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger id={`${idPrefix}-category`}>
                  <SelectValue placeholder="Pilih kategori (opsional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_CATEGORY}>— Tanpa kategori —</SelectItem>
                  {relevantCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state && !state.success && state.fields?.["items"] && (
                <p className="text-xs text-destructive">
                  {state.fields["items"]}
                </p>
              )}
            </div>
          )}

          {/* Keterangan */}
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-merchant`}>Keterangan</Label>
            <Textarea
              id={`${idPrefix}-merchant`}
              name="merchant"
              placeholder="Makan siang, bayar listrik…"
              defaultValue={defaultValues?.merchant ?? ""}
              rows={2}
              maxLength={100}
            />
          </div>

          {/* Tanggal */}
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-date`}>Tanggal</Label>
            <Input
              id={`${idPrefix}-date`}
              name="occurred_at"
              type="date"
              defaultValue={defaultDate}
              required
            />
            {state && !state.success && state.fields?.["occurred_at"] && (
              <p className="text-xs text-destructive">
                {state.fields["occurred_at"]}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                pending ||
                wallets.length === 0 ||
                !walletId ||
                (isTransfer && !toWalletId)
              }
            >
              {pending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
