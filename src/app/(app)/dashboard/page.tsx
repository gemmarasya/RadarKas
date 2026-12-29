import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { BalanceCard } from "@/components/dashboard/balance-card";
import {
  ExpenseSummaryCard,
  RadarAlertCard,
} from "@/components/dashboard/summary-cards";
import { CategoryChart } from "@/components/dashboard/category-chart";
import { IncomeExpenseChart } from "@/components/dashboard/income-expense-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { currentYearMonth, TZ } from "@/lib/finance/date";
import { getDashboardData } from "@/lib/dashboard/queries";

function parsePeriod(rawYear?: string, rawMonth?: string) {
  const now = currentYearMonth();
  const y = Number(rawYear);
  const m = Number(rawMonth);
  const year = Number.isInteger(y) && y >= 2000 && y <= 2100 ? y : now.year;
  const month = Number.isInteger(m) && m >= 1 && m <= 12 ? m : now.month;
  return { year, month };
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-2xl" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <Skeleton className="h-64 w-full rounded-2xl lg:col-span-4" />
        <Skeleton className="h-64 w-full rounded-2xl lg:col-span-8" />
      </div>
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}

async function DashboardContent({
  year,
  month,
}: {
  year: number;
  month: number;
}) {
  const monthName = new Date(
    Date.UTC(year, month - 1, 15, 12, 0, 0)
  ).toLocaleString("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: TZ,
  });

  let data: Awaited<ReturnType<typeof getDashboardData>>;
  try {
    data = await getDashboardData(year, month);
  } catch {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Gagal memuat ringkasan dashboard. Coba muat ulang halaman.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-5">
      {/* Baris 1: Sisa Saldo Aman (Jade), Total Pengeluaran + Progress, Peringatan Radar */}
      <div className="grid gap-4 md:grid-cols-3">
        <BalanceCard
          totalBalance={data.totalBalance}
          safeBalance={data.safeBalance}
          hasBudgets={data.hasBudgets}
          walletCount={data.walletCount}
          expense={data.expense}
          prevExpense={data.prevExpense}
        />
        <ExpenseSummaryCard
          income={data.income}
          expense={data.expense}
          monthLabel={monthName}
          hasBudgets={data.hasBudgets}
          totalBudgetLimit={data.totalBudgetLimit}
          totalBudgetSpent={data.totalBudgetSpent}
        />
        <RadarAlertCard
          txCount={data.txCount}
          hasBudgets={data.hasBudgets}
          warningCount={data.warningCount}
          borosCount={data.borosCount}
          anomalyCount={data.anomalyCount}
        />
      </div>

      {/* Baris 2: Donut Kategori (35%) + Grouped Bar Pemasukan vs Pengeluaran (65%) */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm lg:col-span-4">
          <CategoryChart data={data.categoryBreakdown} />
        </div>
        <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm lg:col-span-8">
          <IncomeExpenseChart data={data.incomeExpenseGroups} />
        </div>
      </div>

      {/* Baris 3: Tabel (desktop) / Kartu (HP) */}
      <RecentTransactions transactions={data.recentTransactions} />
    </div>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; month?: string }>;
}) {
  const sp = await searchParams;
  const { year, month } = parsePeriod(sp.year, sp.month);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
          Dashboard
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Ringkasan saldo, pengeluaran, dan radar keuangan pribadi
        </p>
      </div>
      <Suspense key={`${year}-${month}`} fallback={<DashboardSkeleton />}>
        <DashboardContent year={year} month={month} />
      </Suspense>
    </div>
  );
}
