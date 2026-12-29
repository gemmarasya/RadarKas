"use client";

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
import type { IncomeExpenseGroupItem } from "@/lib/dashboard/aggregation";

interface IncomeExpenseChartProps {
  data: IncomeExpenseGroupItem[];
}

export function IncomeExpenseChart({ data }: IncomeExpenseChartProps) {
  const hasAnyValue = data.some((d) => d.income > 0 || d.expense > 0);

  if (!hasAnyValue) {
    return (
      <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[#E2DDD3] px-4 text-center">
        <p className="text-sm font-medium text-[#1F2D28]">
          Pemasukan vs Pengeluaran
        </p>
        <p className="mt-1 text-xs text-[#5C6B65]">
          Grafik perbandingan mingguan akan muncul setelah ada transaksi.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-[#1F2D28]">
          Pemasukan vs Pengeluaran
        </p>
        <p className="text-xs text-[#5C6B65]">
          Perbandingan mingguan (transfer tidak dihitung)
        </p>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="#EAE2D6"
          />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#5C6B65" }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis hide />
          <Tooltip
            formatter={(value: number) => formatRupiah(value)}
            contentStyle={{
              fontSize: 12,
              borderRadius: 12,
              borderColor: "#E2DDD3",
            }}
          />
          <Legend
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span style={{ fontSize: 11, color: "#5C6B65" }}>{value}</span>
            )}
          />
          <Bar
            dataKey="income"
            name="Pemasukan"
            fill="#1E6F5C"
            radius={[6, 6, 0, 0]}
            barSize={16}
          />
          <Bar
            dataKey="expense"
            name="Pengeluaran"
            fill="#D96B43"
            radius={[6, 6, 0, 0]}
            barSize={16}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
