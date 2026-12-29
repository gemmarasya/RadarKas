import Link from "next/link";
import { TransactionCard } from "@/components/transactions/transaction-card";
import { ChevronRight } from "lucide-react";

interface TxRow {
  id: string;
  type: "expense" | "income" | "transfer";
  amount: number;
  merchant: string | null;
  walletName: string;
  toWalletName?: string | null;
  occurredAt: string;
  categoryName?: string | null;
}

interface RecentTransactionsProps {
  transactions: TxRow[];
}

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
          Transaksi terbaru
        </p>
        <Link
          href="/transactions"
          className="flex items-center gap-0.5 text-xs text-primary"
        >
          Lihat semua <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      {transactions.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">
          Belum ada transaksi bulan ini.
        </p>
      ) : (
        <div className="space-y-2">
          {transactions.map((tx) => (
            <TransactionCard key={tx.id} {...tx} />
          ))}
        </div>
      )}
    </div>
  );
}
