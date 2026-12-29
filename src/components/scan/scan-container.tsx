"use client";

import { useState } from "react";
import Link from "next/link";
import { ImageUpload } from "@/components/scan/image-upload";
import {
  ReceiptPreview,
  type ReceiptData,
} from "@/components/scan/receipt-preview";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { confirmReceiptAction } from "@/lib/ai/receipt-actions";
import { AlertCircle, CheckCircle2, ScanLine } from "lucide-react";

interface WalletOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
}

interface ScanContainerProps {
  wallets: WalletOption[];
  categories: CategoryOption[];
}

type ScanState =
  | { phase: "idle" }
  | { phase: "scanning" }
  | { phase: "result"; data: ReceiptData }
  | { phase: "saved" }
  | { phase: "not_receipt" }
  | { phase: "error"; message: string };

export function ScanContainer({ wallets, categories }: ScanContainerProps) {
  const [state, setState] = useState<ScanState>({ phase: "idle" });
  const [saving, setSaving] = useState(false);

  async function handleFile(file: File) {
    setState({ phase: "scanning" });

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/ai/receipt", { method: "POST", body: form });
      const json = (await res.json()) as {
        is_receipt?: boolean;
        merchant?: string | null;
        date?: string | null;
        total?: number;
        items?: Array<{
          name: string;
          qty: number;
          line_total: number;
          category?: string | null;
        }>;
        receiptId?: string;
        error?: string;
      };

      if (!res.ok) {
        setState({
          phase: "error",
          message: json.error ?? "Gagal memproses gambar.",
        });
        return;
      }

      if (!json.is_receipt) {
        setState({ phase: "not_receipt" });
        return;
      }

      setState({
        phase: "result",
        data: {
          receiptId: json.receiptId ?? "",
          merchant: json.merchant ?? null,
          date: json.date ?? null,
          total: json.total ?? 0,
          items: (json.items ?? []).map((it) => ({
            name: it.name,
            qty: it.qty,
            line_total: it.line_total,
            category: it.category ?? null,
          })),
        },
      });
    } catch {
      setState({
        phase: "error",
        message: "Terjadi kesalahan. Pastikan koneksi internet aktif.",
      });
    }
  }

  async function handleConfirm(
    data: ReceiptData,
    walletId: string
  ): Promise<string | null> {
    setSaving(true);
    try {
      const res = await confirmReceiptAction({
        receiptId: data.receiptId,
        walletId,
        merchant: data.merchant,
        date: data.date,
        total: data.total,
        items: data.items,
      });

      if (!res.success) {
        return res.error;
      }

      setState({ phase: "saved" });
      return null;
    } catch {
      return "Gagal menyimpan transaksi. Coba lagi.";
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 p-4">
      <div className="flex items-center gap-2">
        <ScanLine className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-semibold">Scan Struk</h1>
      </div>

      {/* Idle — upload */}
      {state.phase === "idle" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Foto struk belanja kamu, AI akan mengekstrak item dan nominalnya
            sebagai draf untuk kamu konfirmasi.
          </p>
          <ImageUpload onFile={handleFile} />
        </div>
      )}

      {/* Scanning */}
      {state.phase === "scanning" && (
        <div className="space-y-3">
          <p className="animate-pulse text-sm text-muted-foreground">
            Memproses gambar, mohon tunggu…
          </p>
          <div className="space-y-2">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        </div>
      )}

      {/* Tersimpan */}
      {state.phase === "saved" && (
        <div className="space-y-4">
          <Alert className="border-emerald-200 bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              Transaksi dari struk berhasil disimpan dan dikonfirmasi.
            </AlertDescription>
          </Alert>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setState({ phase: "idle" })}
            >
              Scan Struk Lain
            </Button>
            <Button asChild className="flex-1">
              <Link href="/transactions">Lihat Transaksi</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Bukan struk — T-09 */}
      {state.phase === "not_receipt" && (
        <div className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Gambar ini tidak terdeteksi sebagai struk belanja. Pastikan foto
              jelas dan berisi struk dengan nominal dan daftar item.
            </AlertDescription>
          </Alert>
          <button
            className="text-sm text-primary underline underline-offset-4"
            onClick={() => setState({ phase: "idle" })}
          >
            Coba dengan foto lain
          </button>
        </div>
      )}

      {/* Error */}
      {state.phase === "error" && (
        <div className="space-y-4">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
          <button
            className="text-sm text-primary underline underline-offset-4"
            onClick={() => setState({ phase: "idle" })}
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* Hasil ekstraksi (draf) */}
      {state.phase === "result" && (
        <ReceiptPreview
          data={state.data}
          wallets={wallets}
          categories={categories}
          onConfirm={handleConfirm}
          onReset={() => setState({ phase: "idle" })}
          saving={saving}
        />
      )}
    </div>
  );
}
