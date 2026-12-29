import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  Receipt,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatRupiah } from "@/lib/finance/money";
import { toJakartaDate } from "@/lib/finance/date";
import { cn } from "@/lib/utils";
import type { DashboardTransactionRow } from "@/lib/dashboard/queries";
import type { RadarStatus } from "@/lib/budget/radar";

interface RecentTransactionsProps {
  transactions: DashboardTransactionRow[];
}

const TYPE_META = {
  expense: {
    icon: ArrowDownLeft,
    label: "Pengeluaran",
    color: "text-[#D96B43]",
    bg: "bg-[#D96B43]/10",
  },
  income: {
    icon: ArrowUpRight,
    label: "Pemasukan",
    color: "text-[#1E6F5C]",
    bg: "bg-[#1E6F5C]/10",
  },
  transfer: {
    icon: ArrowLeftRight,
    label: "Transfer",
    color: "text-[#5C6B65]",
    bg: "bg-[#EAE2D6]/60",
  },
};

function getStatusBadgeClass(status: RadarStatus) {
  if (status === "Boros") {
    return "border-[#C84B31]/30 bg-[#C84B31]/10 text-[#C84B31]";
  }
  if (status === "Waspada") {
    return "border-[#D96B43]/30 bg-[#D96B43]/10 text-[#D96B43]";
  }
  return "border-[#1E6F5C]/25 bg-[#1E6F5C]/10 text-[#1E6F5C]";
}

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  return (
    <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#1F2D28]">
            Transaksi Periode Ini
          </h2>
          <p className="text-xs text-[#5C6B65]">
            Status Radar dihitung otomatis dari limit kategori &amp; rata-rata
            90 hari
          </p>
        </div>
        <Link
          href="/transactions"
          className="flex shrink-0 items-center gap-0.5 text-xs font-medium text-[#1E6F5C] hover:underline"
        >
          Lihat semua <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#E2DDD3] py-10 text-center">
          <Receipt className="h-7 w-7 text-[#5C6B65]" />
          <p className="text-sm font-medium text-[#1F2D28]">
            Belum ada transaksi pada periode ini
          </p>
          <p className="text-xs text-[#5C6B65]">
            Catat transaksi manual, lewat Chat AI, atau Scan Struk.
          </p>
        </div>
      ) : (
        <>
          {/* Tabel untuk Desktop (>= md) */}
          <div className="hidden md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2DDD3] text-xs font-medium text-[#5C6B65]">
                  <th className="pb-3 pr-3">Kategori</th>
                  <th className="pb-3 pr-3">Deskripsi</th>
                  <th className="pb-3 pr-3">Tanggal</th>
                  <th className="pb-3 pr-3 text-right">Nominal (Rp)</th>
                  <th className="pb-3 text-right">Status Radar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD3]/60">
                {transactions.map((tx) => {
                  const meta = TYPE_META[tx.type];
                  const Icon = meta.icon;
                  const status: RadarStatus = tx.radarStatus;
                  const categoryLabel =
                    tx.categoryName ??
                    (tx.type === "transfer" ? "Transfer" : "Tanpa kategori");

                  return (
                    <tr key={tx.id} className="hover:bg-[#FAFAF7]">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                              meta.bg
                            )}
                          >
                            <Icon className={cn("h-4 w-4", meta.color)} />
                          </span>
                          <span className="truncate text-xs font-medium text-[#1F2D28]">
                            {categoryLabel}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <p className="truncate font-medium text-[#1F2D28]">
                          {tx.merchant ?? meta.label}
                        </p>
                        <p className="text-xs text-[#5C6B65]">
                          {tx.type === "transfer" && tx.toWalletName
                            ? `${tx.walletName} → ${tx.toWalletName}`
                            : tx.walletName}
                        </p>
                      </td>
                      <td className="py-3 pr-3 text-xs tabular-nums text-[#5C6B65]">
                        {toJakartaDate(tx.occurredAt)}
                      </td>
                      <td
                        className={cn(
                          "py-3 pr-3 text-right font-semibold tabular-nums",
                          meta.color
                        )}
                      >
                        {tx.type === "expense"
                          ? "−"
                          : tx.type === "income"
                            ? "+"
                            : ""}
                        {formatRupiah(tx.amount)}
                      </td>
                      <td className="py-3 text-right">
                        <Badge
                          variant="outline"
                          className={cn(
                            "rounded-full text-[11px] font-medium",
                            getStatusBadgeClass(status)
                          )}
                        >
                          {status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Daftar Kartu untuk HP 360px (< md) — tanpa scroll ke samping */}
          <div className="space-y-2.5 md:hidden">
            {transactions.map((tx) => {
              const meta = TYPE_META[tx.type];
              const Icon = meta.icon;
              const status: RadarStatus = tx.radarStatus;
              const categoryLabel =
                tx.categoryName ??
                (tx.type === "transfer" ? "Transfer" : "Tanpa kategori");

              return (
                <div
                  key={tx.id}
                  className="flex items-center gap-3 rounded-xl border border-[#E2DDD3] bg-[#FAFAF7] p-3"
                >
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      meta.bg
                    )}
                  >
                    <Icon className={cn("h-4 w-4", meta.color)} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1F2D28]">
                      {tx.merchant ?? meta.label}
                    </p>
                    <p className="truncate text-xs text-[#5C6B65]">
                      {categoryLabel} · {toJakartaDate(tx.occurredAt)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={cn(
                        "text-sm font-semibold tabular-nums",
                        meta.color
                      )}
                    >
                      {tx.type === "expense"
                        ? "−"
                        : tx.type === "income"
                          ? "+"
                          : ""}
                      {formatRupiah(tx.amount)}
                    </p>
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-0.5 rounded-full text-[10px]",
                        getStatusBadgeClass(status)
                      )}
                    >
                      {status}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
