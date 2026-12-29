import Link from "next/link";
import { formatRupiah } from "@/lib/finance/money";
import { cn } from "@/lib/utils";
import { ArrowDownLeft, ArrowUpRight, ShieldAlert } from "lucide-react";

export function ExpenseSummaryCard({
  income,
  expense,
  monthLabel,
  hasBudgets,
  totalBudgetLimit,
  totalBudgetSpent,
}: {
  income: number;
  expense: number;
  monthLabel: string;
  hasBudgets: boolean;
  totalBudgetLimit: number;
  totalBudgetSpent: number;
}) {
  const pct =
    hasBudgets && totalBudgetLimit > 0
      ? Math.round((totalBudgetSpent / totalBudgetLimit) * 100)
      : 0;
  const barWidth = Math.min(100, Math.max(0, pct));
  const barColor =
    pct > 100 ? "bg-[#C84B31]" : pct >= 80 ? "bg-[#D96B43]" : "bg-[#1E6F5C]";

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#5C6B65]">
            Total Pengeluaran · {monthLabel}
          </p>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#D96B43]/10 text-[#D96B43]">
            <ArrowDownLeft className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 truncate text-2xl font-bold tabular-nums text-[#1F2D28]">
          {formatRupiah(expense)}
        </p>

        {/* Progress anggaran */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#5C6B65]">
            <span>Progress Anggaran</span>
            <span className="font-medium tabular-nums text-[#1F2D28]">
              {hasBudgets
                ? `${pct}% dari ${formatRupiah(totalBudgetLimit)}`
                : "Belum diatur"}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE2D6]">
            <div
              className={cn("h-full rounded-full transition-all", barColor)}
              style={{ width: `${hasBudgets ? barWidth : 0}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E2DDD3]/70 pt-3 text-xs">
        <span className="flex items-center gap-1 text-[#5C6B65]">
          <ArrowUpRight className="h-3.5 w-3.5 text-[#1E6F5C]" />
          Pemasukan
        </span>
        <span className="font-semibold tabular-nums text-[#1E6F5C]">
          {formatRupiah(income)}
        </span>
      </div>
    </div>
  );
}

export function RadarAlertCard({
  txCount,
  hasBudgets,
  warningCount,
  borosCount,
  anomalyCount,
}: {
  txCount: number;
  hasBudgets: boolean;
  warningCount: number;
  borosCount: number;
  anomalyCount: number;
}) {
  let headline = "Aman";
  let description =
    "Semua kategori dan transaksi berada dalam batas wajar periode ini.";

  if (!hasBudgets && anomalyCount === 0) {
    headline = "Belum diatur";
    description =
      "Atur limit kategori di menu Anggaran & Limit. Deteksi 2x rata-rata 90 hari aktif otomatis setelah ≥5 transaksi.";
  } else if (borosCount > 0 || anomalyCount > 0) {
    headline = `${anomalyCount} Peringatan Boros`;
    description = `${borosCount} indikator Boros dan ${warningCount} kategori Waspada terdeteksi.`;
  } else if (warningCount > 0) {
    headline = `${warningCount} Kategori Waspada`;
    description = "Pemakaian sudah mencapai 80–100% dari limit bulanan.";
  }

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#5C6B65]">Peringatan Radar</p>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#EAE2D6] text-[#1F2D28]">
            <ShieldAlert className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-lg font-bold text-[#1F2D28]">{headline}</p>
        <p className="mt-1 text-xs leading-relaxed text-[#5C6B65]">
          {description}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E2DDD3]/70 pt-3 text-xs">
        <span className="tabular-nums text-[#5C6B65]">
          {txCount} transaksi periode ini
        </span>
        <Link
          href="/anomaly"
          className="font-semibold text-[#1E6F5C] hover:underline"
        >
          Lihat Radar →
        </Link>
      </div>
    </div>
  );
}
