import { formatRupiah } from "@/lib/finance/money";
import { ArrowDownLeft, ArrowUpRight, ShieldAlert } from "lucide-react";

interface DashboardRow1CardsProps {
  income: number;
  expense: number;
  monthLabel: string;
  txCount: number;
}

export function ExpenseSummaryCard({
  income,
  expense,
  monthLabel,
}: Pick<DashboardRow1CardsProps, "income" | "expense" | "monthLabel">) {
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

        {/* Progress anggaran (belum diatur sebelum Tahap 5) */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#5C6B65]">
            <span>Progress Anggaran</span>
            <span className="font-medium text-[#5C6B65]">Belum diatur</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE2D6]">
            <div className="h-full w-0 rounded-full bg-[#1E6F5C]" />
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

export function RadarAlertCard({ txCount }: { txCount: number }) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-[#5C6B65]">Peringatan Radar</p>
          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#EAE2D6] text-[#1F2D28]">
            <ShieldAlert className="h-4 w-4" />
          </span>
        </div>
        <p className="mt-2 text-lg font-bold text-[#1F2D28]">Belum diatur</p>
        <p className="mt-1 text-xs leading-relaxed text-[#5C6B65]">
          Batas kategori & deteksi anomali akan aktif setelah fitur Anggaran &
          Limit dibuat.
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#E2DDD3]/70 pt-3 text-xs">
        <span className="text-[#5C6B65]">Aktivitas periode ini</span>
        <span className="font-semibold tabular-nums text-[#1F2D28]">
          {txCount} transaksi
        </span>
      </div>
    </div>
  );
}
