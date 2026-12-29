"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "@/lib/finance/money";
import { cn } from "@/lib/utils";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { CategoryChart } from "@/components/dashboard/category-chart";
import type { StatisticsData } from "@/lib/statistics/queries";

export type StatisticsTab = "expense" | "income" | "compare" | "yearly";

const TABS: Array<{ value: StatisticsTab; label: string }> = [
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
  { value: "compare", label: "Perbandingan" },
  { value: "yearly", label: "Grafik Tahunan" },
];

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

interface StatisticsViewProps {
  data: StatisticsData;
  activeTab: StatisticsTab;
}

export function StatisticsView({ data, activeTab }: StatisticsViewProps) {
  const router = useRouter();
  const yearOptions = [
    data.year - 2,
    data.year - 1,
    data.year,
    data.year + 1,
  ].filter((y, idx, arr) => arr.indexOf(y) === idx && y >= 2020);

  function updateQuery(next: {
    tab?: StatisticsTab;
    year?: number;
    month?: number;
    compareYear?: number;
  }) {
    const params = new URLSearchParams();
    params.set("tab", next.tab ?? activeTab);
    params.set("year", String(next.year ?? data.year));
    params.set("month", String(next.month ?? data.month));
    params.set("compareYear", String(next.compareYear ?? data.compareYear));
    router.push(`/statistics?${params.toString()}`);
  }

  const totalPrimaryYearExpense = data.yearlyMonthly.reduce(
    (s, m) => s + m.expense,
    0
  );
  const totalCompareYearExpense = data.compareMonthly.reduce(
    (s, m) => s + m.expense,
    0
  );
  const totalPrimaryYearIncome = data.yearlyMonthly.reduce(
    (s, m) => s + m.income,
    0
  );

  return (
    <div className="space-y-5">
      {/* Submenu tab */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/statistics?tab=${t.value}&year=${data.year}&month=${data.month}&compareYear=${data.compareYear}`}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
              activeTab === t.value
                ? "border-[#1E6F5C] bg-[#1E6F5C] text-white"
                : "border-[#E2DDD3] bg-white text-[#5C6B65] hover:bg-[#EAE2D6]/40"
            )}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {/* Filter bulan, tahun, dan tahun pembanding */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E2DDD3] bg-white p-3.5 shadow-sm text-xs">
        <div className="flex items-center gap-1.5">
          <label htmlFor="stat-month" className="text-[#5C6B65]">
            Bulan:
          </label>
          <select
            id="stat-month"
            value={data.month}
            onChange={(e) => updateQuery({ month: Number(e.target.value) })}
            className="rounded-lg border border-[#E2DDD3] bg-[#FAFAF7] px-2 py-1 font-medium text-[#1F2D28]"
          >
            {MONTHS.map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="stat-year" className="text-[#5C6B65]">
            Tahun:
          </label>
          <select
            id="stat-year"
            value={data.year}
            onChange={(e) => updateQuery({ year: Number(e.target.value) })}
            className="rounded-lg border border-[#E2DDD3] bg-[#FAFAF7] px-2 py-1 font-medium tabular-nums text-[#1F2D28]"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        {activeTab === "compare" && (
          <div className="flex items-center gap-1.5">
            <label htmlFor="stat-compare-year" className="text-[#5C6B65]">
              Bandingkan dengan:
            </label>
            <select
              id="stat-compare-year"
              value={data.compareYear}
              onChange={(e) =>
                updateQuery({ compareYear: Number(e.target.value) })
              }
              className="rounded-lg border border-[#E2DDD3] bg-[#FAFAF7] px-2 py-1 font-medium tabular-nums text-[#1F2D28]"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}

        <span className="ml-auto text-[11px] text-[#5C6B65]">
          Zona Asia/Jakarta · Transfer tidak dihitung
        </span>
      </div>

      {/* Konten per tab */}
      {activeTab === "expense" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
            <p className="text-xs text-[#5C6B65]">
              Total Pengeluaran ({MONTHS[data.month - 1]} {data.year})
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#D96B43]">
              {formatRupiah(data.monthExpense)}
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm lg:col-span-7">
              <SpendingChart data={data.dailyExpense} primaryColor="#D96B43" />
            </div>
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm lg:col-span-5">
              <CategoryChart data={data.expenseByCategory} />
            </div>
          </div>
        </div>
      )}

      {activeTab === "income" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
            <p className="text-xs text-[#5C6B65]">
              Total Pemasukan ({MONTHS[data.month - 1]} {data.year})
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[#1E6F5C]">
              {formatRupiah(data.monthIncome)}
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm lg:col-span-7">
              <SpendingChart data={data.dailyIncome} primaryColor="#1E6F5C" />
            </div>
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm lg:col-span-5">
              <CategoryChart data={data.incomeByCategory} />
            </div>
          </div>
        </div>
      )}

      {activeTab === "compare" && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#5C6B65]">
                Total Pengeluaran {data.year}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#1E6F5C]">
                {formatRupiah(totalPrimaryYearExpense)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#5C6B65]">
                Total Pengeluaran {data.compareYear}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#D96B43]">
                {formatRupiah(totalCompareYearExpense)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
            <p className="mb-3 text-sm font-semibold text-[#1F2D28]">
              Perbandingan Pengeluaran {data.year} vs {data.compareYear}
            </p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.yearComparison}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#EAE2D6"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#5C6B65" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip formatter={(v: number) => formatRupiah(v)} />
                <Legend />
                <Bar
                  dataKey="primaryExpense"
                  name={`Pengeluaran ${data.year}`}
                  fill="#1E6F5C"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="compareExpense"
                  name={`Pengeluaran ${data.compareYear}`}
                  fill="#D96B43"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {activeTab === "yearly" && (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#5C6B65]">
                Total Pemasukan {data.year}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#1E6F5C]">
                {formatRupiah(totalPrimaryYearIncome)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
              <p className="text-xs text-[#5C6B65]">
                Total Pengeluaran {data.year}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-[#D96B43]">
                {formatRupiah(totalPrimaryYearExpense)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm">
            <p className="mb-3 text-sm font-semibold text-[#1F2D28]">
              Grafik Tahunan {data.year} (Pemasukan vs Pengeluaran)
            </p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.yearlyMonthly}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#EAE2D6"
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#5C6B65" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis hide />
                <Tooltip formatter={(v: number) => formatRupiah(v)} />
                <Legend />
                <Bar
                  dataKey="income"
                  name="Pemasukan"
                  fill="#1E6F5C"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="expense"
                  name="Pengeluaran"
                  fill="#D96B43"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
