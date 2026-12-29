import { formatRupiah } from "@/lib/finance/money";
import { ShieldCheck, TrendingDown, TrendingUp } from "lucide-react";

interface BalanceCardProps {
  totalBalance: number;
  safeBalance: number;
  hasBudgets: boolean;
  walletCount: number;
  expense: number;
  prevExpense: number;
}

export function BalanceCard({
  totalBalance,
  safeBalance,
  hasBudgets,
  walletCount,
  expense,
  prevExpense,
}: BalanceCardProps) {
  let trendLabel = "Belum ada pembanding bulan lalu";
  let trendUp = false;
  if (prevExpense > 0) {
    const pct = Math.round(((expense - prevExpense) / prevExpense) * 100);
    trendUp = pct > 0;
    trendLabel =
      pct === 0
        ? "Pengeluaran sama dengan bulan lalu"
        : `${pct > 0 ? "+" : ""}${pct}% pengeluaran vs bulan lalu`;
  } else if (expense > 0) {
    trendLabel = "Bulan lalu belum ada pengeluaran";
  }

  return (
    <div className="flex flex-col justify-between rounded-2xl bg-[#1E6F5C] p-5 text-white shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-white/80" />
            <p className="text-xs font-medium text-white/85">Sisa Saldo Aman</p>
          </div>
          <p className="mt-2 truncate text-2xl font-bold tabular-nums tracking-tight sm:text-3xl">
            {formatRupiah(hasBudgets ? safeBalance : totalBalance)}
          </p>
          <p className="mt-1 text-xs text-white/75">
            {hasBudgets
              ? `${walletCount} dompet aktif · Total saldo ${formatRupiah(totalBalance)}`
              : `${walletCount} dompet aktif · Anggaran belum diatur`}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5 border-t border-white/15 pt-3 text-xs text-white/85">
        {trendUp ? (
          <TrendingUp className="h-3.5 w-3.5 shrink-0 text-[#EAE2D6]" />
        ) : (
          <TrendingDown className="h-3.5 w-3.5 shrink-0 text-[#EAE2D6]" />
        )}
        <span className="truncate">{trendLabel}</span>
      </div>
    </div>
  );
}
