import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { BalanceCard } from "@/components/dashboard/balance-card";
import { SummaryCards } from "@/components/dashboard/summary-cards";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { CategoryChart } from "@/components/dashboard/category-chart";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { currentYearMonth, TZ } from "@/lib/finance/date";
import { getDashboardData } from "@/lib/dashboard/queries";

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

async function DashboardContent() {
  const { year, month } = currentYearMonth();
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
      <BalanceCard
        totalBalance={data.totalBalance}
        walletCount={data.walletCount}
      />

      <SummaryCards
        income={data.income}
        expense={data.expense}
        month={monthName}
      />

      <div className="rounded-xl border bg-card p-4">
        <SpendingChart data={data.dailyTrend} />
      </div>

      <div className="rounded-xl border bg-card p-4">
        <CategoryChart data={data.categoryBreakdown} />
      </div>

      <RecentTransactions transactions={data.recentTransactions} />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-1 p-4">
      <h1 className="text-lg font-semibold">Beranda</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}
