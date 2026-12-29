import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import {
  StatisticsView,
  type StatisticsTab,
} from "@/components/statistics/statistics-view";
import { currentYearMonth } from "@/lib/finance/date";
import { getStatisticsData } from "@/lib/statistics/queries";

function parseTab(raw?: string): StatisticsTab {
  if (raw === "income" || raw === "compare" || raw === "yearly") return raw;
  return "expense";
}

function parseParams(sp: {
  tab?: string;
  year?: string;
  month?: string;
  compareYear?: string;
}) {
  const now = currentYearMonth();
  const y = Number(sp.year);
  const m = Number(sp.month);
  const cy = Number(sp.compareYear);
  const year = Number.isInteger(y) && y >= 2000 && y <= 2100 ? y : now.year;
  const month = Number.isInteger(m) && m >= 1 && m <= 12 ? m : now.month;
  const compareYear =
    Number.isInteger(cy) && cy >= 2000 && cy <= 2100 ? cy : year - 1;

  return {
    tab: parseTab(sp.tab),
    year,
    month,
    compareYear,
  };
}

function StatisticsSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-12 w-full rounded-2xl" />
      <Skeleton className="h-24 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}

async function StatisticsContent({
  tab,
  year,
  month,
  compareYear,
}: {
  tab: StatisticsTab;
  year: number;
  month: number;
  compareYear: number;
}) {
  try {
    const data = await getStatisticsData({ year, month, compareYear });
    return <StatisticsView data={data} activeTab={tab} />;
  } catch {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Gagal memuat data statistik. Coba muat ulang halaman.
        </AlertDescription>
      </Alert>
    );
  }
}

export default async function StatisticsPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    year?: string;
    month?: string;
    compareYear?: string;
  }>;
}) {
  const sp = await searchParams;
  const parsed = parseParams(sp);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
          Statistik
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Analisis pengeluaran, pemasukan, perbandingan tahun, dan grafik
          tahunan
        </p>
      </div>

      <Suspense
        key={`${parsed.tab}-${parsed.year}-${parsed.month}-${parsed.compareYear}`}
        fallback={<StatisticsSkeleton />}
      >
        <StatisticsContent {...parsed} />
      </Suspense>
    </div>
  );
}
