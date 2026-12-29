"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { formatRupiah } from "@/lib/finance/money";

interface CategoryData {
  name: string;
  amount: number;
}

const COLORS = [
  "#1E6F5C",
  "#D96B43",
  "#3B8B77",
  "#C79B63",
  "#2F5249",
  "#E08E6D",
  "#6B9080",
  "#8D7B68",
];

interface CategoryChartProps {
  data: CategoryData[];
}

export function CategoryChart({ data }: CategoryChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[#E2DDD3] px-4 text-center">
        <p className="text-sm font-medium text-[#1F2D28]">
          Kategori Pengeluaran
        </p>
        <p className="mt-1 text-xs text-[#5C6B65]">
          Belum ada pengeluaran pada periode ini.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-semibold text-[#1F2D28]">
          Kategori Pengeluaran
        </p>
        <p className="text-xs text-[#5C6B65]">Komposisi belanja bulan ini</p>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            dataKey="amount"
            nameKey="name"
            cx="50%"
            cy="45%"
            outerRadius={68}
            innerRadius={42}
            paddingAngle={2}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => formatRupiah(value)}
            contentStyle={{
              fontSize: 12,
              borderRadius: 12,
              borderColor: "#E2DDD3",
            }}
          />
          <Legend
            verticalAlign="bottom"
            iconType="circle"
            iconSize={8}
            formatter={(value) => (
              <span style={{ fontSize: 11, color: "#5C6B65" }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
