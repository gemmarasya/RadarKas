import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { BudgetManager } from "@/components/budgets/budget-manager";
import { getBudgetAndRadarOverview } from "@/lib/budget/queries";
import { getCategories } from "@/lib/category/queries";
import { currentYearMonth, TZ } from "@/lib/finance/date";

function BudgetsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
    </div>
  );
}

async function BudgetsContent({ year, month }: { year: number; month: number }) {
  const monthLabel = new Date(
    Date.UTC(year, month - 1, 15, 12, 0, 0)
  ).toLocaleString("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: TZ,
  });

  try {
    const [overview, categories] = await Promise.all([
      getBudgetAndRadarOverview(year, month),
      getCategories(),
    ]);

    const expenseCategories = categories
      .filter((c) => c.kind === "expense")
      .map((c) => ({ id: c.id, name: c.name }));

    return (
      <BudgetManager
        overview={overview}
        expenseCategories={expenseCategories}
        monthLabel={monthLabel}
      />
    );
  } catch {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Gagal memuat data anggaran. Coba muat ulang halaman.
        </AlertDescription>
      </Alert>
    );
  }
}

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const sp = await searchParams;
  const now = currentYearMonth();
  const y = Number(sp.year);
  const m = Number(sp.month);
  const year = Number.isInteger(y) && y >= 2000 && y <= 2100 ? y : now.year;
  const month = Number.isInteger(m) && m >= 1 && m <= 12 ? m : now.month;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
          Anggaran &amp; Limit
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Tetapkan batas pengeluaran bulanan per kategori untuk menghitung Sisa
          Saldo Aman
        </p>
      </div>

      <Suspense key={`${year}-${month}`} fallback={<BudgetsSkeleton />}>
        <BudgetsContent year={year} month={month} />
      </Suspense>
    </div>
  );
}
