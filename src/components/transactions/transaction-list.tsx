import { TransactionCard } from "@/components/transactions/transaction-card";
import { ArrowLeftRight } from "lucide-react";
import type { TransactionType } from "@/lib/transaction/validation";

interface WalletOption {
  id: string;
  name: string;
}

interface CategoryOption {
  id: string;
  name: string;
  kind: "expense" | "income";
}

interface TxRow {
  id: string;
  type: TransactionType;
  amount: number;
  merchant: string | null;
  walletId?: string;
  walletName: string;
  toWalletId?: string | null;
  toWalletName?: string | null;
  occurredAt: string;
  categoryName?: string | null;
  items?: Array<{ categoryId: string | null }>;
}

interface TransactionListProps {
  transactions: TxRow[];
  emptyMessage?: string;
  wallets?: WalletOption[];
  categories?: CategoryOption[];
  showActions?: boolean;
}

export function TransactionList({
  transactions,
  emptyMessage = "Belum ada transaksi.",
  wallets,
  categories,
  showActions = false,
}: TransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <ArrowLeftRight className="h-6 w-6 text-muted-foreground" />
        </div>
        <div>
          <p className="font-medium">Belum ada transaksi</p>
          <p className="mt-0.5 text-sm text-muted-foreground">{emptyMessage}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {transactions.map((tx) => (
        <TransactionCard
          key={tx.id}
          id={tx.id}
          type={tx.type}
          amount={tx.amount}
          merchant={tx.merchant}
          walletId={tx.walletId}
          walletName={tx.walletName}
          toWalletId={tx.toWalletId}
          toWalletName={tx.toWalletName}
          occurredAt={tx.occurredAt}
          categoryId={tx.items?.length === 1 ? tx.items[0]?.categoryId ?? null : null}
          categoryName={tx.categoryName}
          itemCount={tx.items?.length ?? 1}
          wallets={wallets}
          categories={categories}
          showActions={showActions}
        />
      ))}
    </div>
  );
}
