import Link from "next/link";
import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { TransactionList } from "@/components/transactions/transaction-list";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { getTransactions } from "@/lib/transaction/queries";
import { getWallets } from "@/lib/wallet/queries";
import { getCategories } from "@/lib/category/queries";
import type { TransactionType } from "@/lib/transaction/validation";

const FILTER_TABS: Array<{ label: string; value?: TransactionType; href: string }> = [
  { label: "Semua", href: "/transactions" },
  { label: "Pengeluaran", value: "expense", href: "/transactions?type=expense" },
  { label: "Pemasukan", value: "income", href: "/transactions?type=income" },
  { label: "Transfer", value: "transfer", href: "/transactions?type=transfer" },
];

function parseFilterType(raw?: string): TransactionType | undefined {
  if (raw === "expense" || raw === "income" || raw === "transfer") return raw;
  return undefined;
}

function TransactionsSkeleton() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-[88px] w-full rounded-xl" />
      ))}
    </div>
  );
}

async function TransactionsContent({ filterType }: { filterType?: TransactionType }) {
  try {
    const [transactions, wallets, categories] = await Promise.all([
      getTransactions({ limit: 50, type: filterType }),
      getWallets(),
      getCategories(),
    ]);

    const walletOptions = wallets.map((w) => ({ id: w.id, name: w.name }));
    const categoryOptions = categories.map((c) => ({
      id: c.id,
      name: c.name,
      kind: c.kind,
    }));

    return (
      <>
        <TransactionList
          transactions={transactions}
          emptyMessage={
            filterType
              ? "Belum ada transaksi untuk filter ini."
              : "Tambah transaksi pertama kamu."
          }
          wallets={walletOptions}
          categories={categoryOptions}
          showActions
        />

        {/* FAB — form tambah transaksi */}
        <TransactionForm
          wallets={walletOptions}
          categories={categoryOptions}
          defaultType={filterType ?? "expense"}
        />
      </>
    );
  } catch {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Gagal memuat daftar transaksi. Coba muat ulang halaman.
        </AlertDescription>
      </Alert>
    );
  }
}

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const sp = await searchParams;
  const filterType = parseFilterType(sp.type);

  return (
    <div className="space-y-4 p-4">
      <h1 className="text-lg font-semibold">Transaksi</h1>

      {/* Filter tab berbasis URL query */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {FILTER_TABS.map((tab) => {
          const active = tab.value === filterType;
          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "hover:bg-muted"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <Suspense key={filterType ?? "all"} fallback={<TransactionsSkeleton />}>
        <TransactionsContent filterType={filterType} />
      </Suspense>
    </div>
  );
}
