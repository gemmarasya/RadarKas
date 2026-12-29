import { formatRupiah } from "@/lib/finance/money";
import { ArrowDownLeft, ArrowUpRight, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface SummaryCardsProps {
  income: number;
  expense: number;
  month: string; // "Januari 2024"
}

export function SummaryCards({ income, expense, month }: SummaryCardsProps) {
  const net = income - expense;

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {month}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {/* Pemasukan */}
        <div className="rounded-xl border bg-emerald-50 p-3">
          <div className="flex items-center gap-1 mb-1">
            <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-[10px] text-emerald-700 font-medium">Masuk</span>
          </div>
          <p className="text-sm font-bold text-emerald-700 tabular-nums leading-tight">
            {formatRupiah(income)}
          </p>
        </div>

        {/* Pengeluaran */}
        <div className="rounded-xl border bg-red-50 p-3">
          <div className="flex items-center gap-1 mb-1">
            <ArrowDownLeft className="h-3.5 w-3.5 text-destructive" />
            <span className="text-[10px] text-red-700 font-medium">Keluar</span>
          </div>
          <p className="text-sm font-bold text-destructive tabular-nums leading-tight">
            {formatRupiah(expense)}
          </p>
        </div>

        {/* Net */}
        <div className={cn("rounded-xl border p-3", net >= 0 ? "bg-blue-50" : "bg-orange-50")}>
          <div className="flex items-center gap-1 mb-1">
            <Minus className={cn("h-3.5 w-3.5", net >= 0 ? "text-blue-600" : "text-orange-600")} />
            <span className={cn("text-[10px] font-medium", net >= 0 ? "text-blue-700" : "text-orange-700")}>
              Net
            </span>
          </div>
          <p className={cn("text-sm font-bold tabular-nums leading-tight", net >= 0 ? "text-blue-700" : "text-orange-700")}>
            {net >= 0 ? "+" : "−"}{formatRupiah(Math.abs(net))}
          </p>
        </div>
      </div>
    </div>
  );
}
