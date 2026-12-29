import { formatRupiah } from "@/lib/finance/money";
import { TrendingUp } from "lucide-react";

interface BalanceCardProps {
  totalBalance: number;
  walletCount: number;
}

export function BalanceCard({ totalBalance, walletCount }: BalanceCardProps) {
  return (
    <div className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm opacity-80">Total Saldo</p>
          <p className="mt-1 text-3xl font-bold tabular-nums tracking-tight">
            {formatRupiah(totalBalance)}
          </p>
          <p className="mt-1 text-xs opacity-70">
            dari {walletCount} dompet
          </p>
        </div>
        <div className="rounded-full bg-white/20 p-2">
          <TrendingUp className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
