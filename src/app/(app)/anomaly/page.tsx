import { Suspense } from "react";
import Link from "next/link";
import { Activity, AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getBudgetAndRadarOverview } from "@/lib/budget/queries";
import { currentYearMonth, toJakartaDate, TZ } from "@/lib/finance/date";
import { formatRupiah } from "@/lib/finance/money";
import { cn } from "@/lib/utils";

function AnomalySkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-44 w-full rounded-2xl" />
    </div>
  );
}

async function AnomalyContent({ year, month }: { year: number; month: number }) {
  const monthLabel = new Date(
    Date.UTC(year, month - 1, 15, 12, 0, 0)
  ).toLocaleString("id-ID", {
    month: "long",
    year: "numeric",
    timeZone: TZ,
  });

  let overview: Awaited<ReturnType<typeof getBudgetAndRadarOverview>>;
  try {
    overview = await getBudgetAndRadarOverview(year, month);
  } catch {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Gagal memuat deteksi anomali. Coba muat ulang halaman.
        </AlertDescription>
      </Alert>
    );
  }

  const flaggedCategories = overview.budgets.filter((b) => b.status !== "Aman");

  return (
    <div className="space-y-5">
      {/* Ringkasan aturan */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
          <p className="text-xs text-[#5C6B65]">Status Peringatan · {monthLabel}</p>
          <p className="mt-1 text-xl font-bold text-[#1F2D28]">
            {overview.anomalies.length} transaksi terdeteksi ·{" "}
            {flaggedCategories.length} kategori
          </p>
          <p className="mt-1 text-xs text-[#5C6B65]">
            Waspada (80–100% limit) · Boros (&gt;100% limit atau &gt;2x rata-rata
            90 hari dengan minimal 5 transaksi).
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
          <div>
            <p className="text-xs text-[#5C6B65]">Limit Kategori Aktif</p>
            <p className="mt-1 text-sm font-semibold text-[#1F2D28]">
              {overview.hasBudgets
                ? `${overview.budgets.length} kategori memiliki limit`
                : "Belum ada limit diatur"}
            </p>
          </div>
          <Link
            href="/budgets"
            className="shrink-0 rounded-xl bg-[#1E6F5C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#175848]"
          >
            Atur Limit
          </Link>
        </div>
      </div>

      {/* Kategori Waspada / Boros */}
      {flaggedCategories.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-semibold text-[#1F2D28]">
            Kategori Mendekati / Melebihi Limit
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {flaggedCategories.map((b) => (
              <div
                key={b.budgetId}
                className="flex items-center justify-between rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1F2D28]">
                    {b.categoryName}
                  </p>
                  <p className="text-xs tabular-nums text-[#5C6B65]">
                    {formatRupiah(b.spentAmount)} /{" "}
                    {formatRupiah(b.limitAmount)} ({b.percentUsed}%)
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-full text-xs",
                    b.status === "Boros"
                      ? "border-[#C84B31]/30 bg-[#C84B31]/10 text-[#C84B31]"
                      : "border-[#D96B43]/30 bg-[#D96B43]/10 text-[#D96B43]"
                  )}
                >
                  {b.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Transaksi terdeteksi anomali */}
      <div className="space-y-2.5">
        <h2 className="text-sm font-semibold text-[#1F2D28]">
          Transaksi dengan Status Waspada / Boros
        </h2>
        {overview.anomalies.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E2DDD3] bg-white py-12 text-center">
            <CheckCircle2 className="h-8 w-8 text-[#1E6F5C]" />
            <p className="text-sm font-medium text-[#1F2D28]">
              Tidak ada anomali terdeteksi pada {monthLabel}
            </p>
            <p className="max-w-xs text-xs text-[#5C6B65]">
              Semua transaksi berada di bawah ambang batas Waspada dan rata-rata
              90 hari.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {overview.anomalies.map((item) => (
              <div
                key={item.transactionId}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                      item.status === "Boros"
                        ? "bg-[#C84B31]/10 text-[#C84B31]"
                        : "bg-[#D96B43]/10 text-[#D96B43]"
                    )}
                  >
                    <Activity className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#1F2D28]">
                      {item.merchant ?? "Pengeluaran"}
                    </p>
                    <p className="truncate text-xs text-[#5C6B65]">
                      {item.categoryName ?? "Tanpa kategori"} ·{" "}
                      {toJakartaDate(item.occurredAt)} · {item.reason}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold tabular-nums text-[#C84B31]">
                    −{formatRupiah(item.amount)}
                  </p>
                  <Badge
                    variant="outline"
                    className={cn(
                      "mt-0.5 rounded-full text-[10px]",
                      item.status === "Boros"
                        ? "border-[#C84B31]/30 bg-[#C84B31]/10 text-[#C84B31]"
                        : "border-[#D96B43]/30 bg-[#D96B43]/10 text-[#D96B43]"
                    )}
                  >
                    {item.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default async function AnomalyPage({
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
          Deteksi Anomali
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Pantau kategori mendekati limit dan lonjakan transaksi &gt;2x
          rata-rata 90 hari
        </p>
      </div>

      <Suspense key={`${year}-${month}`} fallback={<AnomalySkeleton />}>
        <AnomalyContent year={year} month={month} />
      </Suspense>
    </div>
  );
}
