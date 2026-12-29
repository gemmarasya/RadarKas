"use client";

import { useState } from "react";
import { Archive, Info, Wallet } from "lucide-react";
import { WalletCard } from "@/components/wallets/wallet-card";
import { WalletForm } from "@/components/wallets/wallet-form";
import { formatRupiah } from "@/lib/finance/money";
import { cn } from "@/lib/utils";
import {
  WALLET_PURPOSES,
  getPurposeLabel,
  type WalletPurpose,
  type WalletType,
} from "@/lib/wallet/catalog";

interface WalletListItem {
  id: string;
  name: string;
  type: WalletType;
  purpose: WalletPurpose | null;
  initial_balance: number;
  balance: number;
  archived: boolean;
}

interface WalletListProps {
  wallets: WalletListItem[];
}

export function WalletList({ wallets }: WalletListProps) {
  const [tab, setTab] = useState<"active" | "archived">("active");

  const activeWallets = wallets.filter((w) => !w.archived);
  const archivedWallets = wallets.filter((w) => w.archived);
  const activeTotal = activeWallets.reduce((sum, w) => sum + w.balance, 0);
  const archivedTotal = archivedWallets.reduce((sum, w) => sum + w.balance, 0);

  // Kelompokkan dompet aktif berdasarkan tujuan
  const purposeOrder: Array<WalletPurpose | null> = [
    ...WALLET_PURPOSES.map((p) => p.value),
    null,
  ];
  const activeGroups = purposeOrder
    .map((purpose) => {
      const items = activeWallets.filter((w) => w.purpose === purpose);
      const subtotal = items.reduce((s, w) => s + w.balance, 0);
      return {
        key: purpose ?? "lainnya",
        label: getPurposeLabel(purpose),
        items,
        subtotal,
      };
    })
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      {/* Ringkasan & catatan pencatatan */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl bg-[#1E6F5C] p-4 text-white shadow-sm">
          <p className="text-xs text-white/80">Total Saldo Dompet Aktif</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {formatRupiah(activeTotal)}
          </p>
          <p className="mt-1 text-[11px] text-white/75">
            {activeWallets.length} dompet aktif · Saldo dompet yang diarsipkan
            tidak ikut dihitung
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-[#E2DDD3] bg-white p-4 text-xs text-[#5C6B65] shadow-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6F5C]" />
          <div className="space-y-1">
            <p className="font-semibold text-[#1F2D28]">
              Pencatatan Dompet &amp; E-Wallet
            </p>
            <p>
              Halaman ini hanya untuk pencatatan manual dan tidak terhubung ke
              akun bank atau e-wallet asli. Arsip menyembunyikan dompet yang
              tidak dipakai tanpa menghapus riwayat transaksinya.
            </p>
          </div>
        </div>
      </div>

      {/* Tab Aktif / Diarsipkan */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("active")}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
            tab === "active"
              ? "border-[#1E6F5C] bg-[#1E6F5C] text-white"
              : "border-[#E2DDD3] bg-white text-[#5C6B65] hover:bg-[#EAE2D6]/40"
          )}
        >
          Aktif ({activeWallets.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("archived")}
          className={cn(
            "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
            tab === "archived"
              ? "border-[#1E6F5C] bg-[#1E6F5C] text-white"
              : "border-[#E2DDD3] bg-white text-[#5C6B65] hover:bg-[#EAE2D6]/40"
          )}
        >
          Diarsipkan ({archivedWallets.length})
        </button>
      </div>

      {tab === "active" ? (
        activeWallets.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#E2DDD3] bg-white py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EAE2D6]/60">
              <Wallet className="h-6 w-6 text-[#1E6F5C]" />
            </div>
            <div>
              <p className="font-medium text-[#1F2D28]">Belum ada dompet aktif</p>
              <p className="mt-0.5 text-sm text-[#5C6B65]">
                Tambahkan Tunai, Bank, atau E-Wallet untuk mulai mencatat.
              </p>
            </div>
            <WalletForm />
          </div>
        ) : (
          <div className="space-y-5">
            {activeGroups.map((group) => (
              <section key={group.key} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-[#5C6B65]">
                    Tujuan: {group.label}
                  </h2>
                  <span className="text-xs font-semibold tabular-nums text-[#1F2D28]">
                    {formatRupiah(group.subtotal)}
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {group.items.map((w) => (
                    <WalletCard
                      key={w.id}
                      id={w.id}
                      name={w.name}
                      type={w.type}
                      purpose={w.purpose}
                      initial_balance={w.initial_balance}
                      balance={w.balance}
                      archived={w.archived}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )
      ) : archivedWallets.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E2DDD3] bg-white py-12 text-center">
          <Archive className="h-7 w-7 text-[#5C6B65]" />
          <p className="text-sm font-medium text-[#1F2D28]">
            Belum ada dompet yang diarsipkan
          </p>
          <p className="max-w-xs text-xs text-[#5C6B65]">
            Dompet yang diarsipkan dapat dipulihkan kapan saja tanpa kehilangan
            riwayat transaksi.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-[#5C6B65]">
            Total saldo dompet diarsipkan (tidak dihitung ke saldo total):{" "}
            <span className="font-semibold tabular-nums text-[#1F2D28]">
              {formatRupiah(archivedTotal)}
            </span>
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {archivedWallets.map((w) => (
              <WalletCard
                key={w.id}
                id={w.id}
                name={w.name}
                type={w.type}
                purpose={w.purpose}
                initial_balance={w.initial_balance}
                balance={w.balance}
                archived={w.archived}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
