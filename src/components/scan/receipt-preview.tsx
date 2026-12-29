"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ItemEditor,
  type ReceiptItemEditable,
} from "@/components/scan/item-editor";
import { formatRupiah } from "@/lib/finance/money";
import { toJakartaDate } from "@/lib/finance/date";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface WalletOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
}

export interface ReceiptData {
  receiptId: string;
  merchant: string | null;
  date: string | null;
  total: number;
  items: ReceiptItemEditable[];
}

interface ReceiptPreviewProps {
  data: ReceiptData;
  wallets: WalletOption[];
  categories: CategoryOption[];
  onConfirm: (data: ReceiptData, walletId: string) => Promise<string | null>;
  onReset: () => void;
  saving?: boolean;
}

export function ReceiptPreview({
  data: initial,
  wallets,
  categories,
  onConfirm,
  onReset,
  saving = false,
}: ReceiptPreviewProps) {
  const [items, setItems] = useState<ReceiptItemEditable[]>(initial.items);
  const [merchant, setMerchant] = useState(initial.merchant ?? "");
  const [date, setDate] = useState(initial.date ?? toJakartaDate(new Date()));
  const [walletId, setWalletId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const itemsTotal = items.reduce((sum, it) => sum + it.line_total, 0);
  const diff = itemsTotal - initial.total;
  const balanced = diff === 0 && items.length > 0;

  async function handleConfirm() {
    if (!walletId || !balanced) return;
    setError(null);
    const errMsg = await onConfirm(
      { ...initial, merchant: merchant.trim() || null, date: date || null, items },
      walletId
    );
    if (errMsg) {
      setError(errMsg);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header hasil ekstraksi */}
      <div className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="font-semibold">Hasil Scan (Draf)</p>
          <Badge variant="secondary">{items.length} item</Badge>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Toko</Label>
            <Input
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="Nama toko"
              className="text-sm"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Tanggal</Label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <p className="text-sm text-muted-foreground">Total struk:</p>
          <p className="font-bold tabular-nums">{formatRupiah(initial.total)}</p>
        </div>
      </div>

      {/* Indikator selisih */}
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl border p-3 text-sm",
          balanced
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-amber-200 bg-amber-50 text-amber-700"
        )}
      >
        {balanced ? (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        ) : (
          <AlertTriangle className="h-4 w-4 shrink-0" />
        )}
        <span>
          {items.length === 0
            ? "Minimal satu item wajib ada sebelum menyimpan."
            : balanced
              ? "Total item sesuai dengan total struk."
              : `Selisih ${diff > 0 ? "+" : ""}${formatRupiah(diff)} — selesaikan sebelum menyimpan.`}
        </span>
      </div>

      {/* Editor item */}
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Item ({items.length})
        </p>
        <ItemEditor items={items} categories={categories} onChange={setItems} />
      </div>

      {/* Pilih dompet */}
      <div className="space-y-1.5">
        <Label htmlFor="wallet">Bayar dari dompet</Label>
        {wallets.length === 0 ? (
          <p className="rounded-md border border-dashed px-3 py-2 text-xs text-destructive">
            Belum ada dompet aktif. Tambahkan dompet terlebih dahulu.
          </p>
        ) : (
          <Select value={walletId} onValueChange={setWalletId}>
            <SelectTrigger id="wallet">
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
      </div>

      {!balanced && items.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            Jumlah item ({formatRupiah(itemsTotal)}) tidak sama dengan total
            struk ({formatRupiah(initial.total)}). Edit item di atas agar
            sesuai.
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Aksi */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          onClick={onReset}
          disabled={saving}
        >
          Scan Ulang
        </Button>
        <Button
          className="flex-1"
          disabled={!balanced || !walletId || saving || wallets.length === 0}
          onClick={handleConfirm}
        >
          {saving ? "Menyimpan…" : "Simpan Transaksi"}
        </Button>
      </div>
    </div>
  );
}
