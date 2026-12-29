"use client";

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from "recharts";
import { formatRupiah } from "@/lib/finance/money";

interface DailyData {
  day: number;   // 1–31
  amount: number;
}

interface SpendingChartProps {
  data: DailyData[];
  primaryColor?: string;
}

function CustomTooltip({ active, payload, label }: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: number;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 shadow-md text-xs">
      <p className="font-medium">Tgl {label}</p>
      <p className="text-muted-foreground">{formatRupiah(payload[0]?.value ?? 0)}</p>
    </div>
  );
}

export function SpendingChart({ data, primaryColor = "#1d4ed8" }: SpendingChartProps) {
  if (data.length === 0 || data.every((d) => d.amount === 0)) {
    return (
      <div className="flex h-32 items-center justify-center rounded-xl border border-dashed">
        <p className="text-sm text-muted-foreground">Belum ada data pengeluaran.</p>
      </div>
    );
  }

  const max = Math.max(...data.map((d) => d.amount));

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">Pengeluaran harian</p>
      <ResponsiveContainer width="100%" height={120}>
        <BarChart data={data} barSize={6} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            tickLine={false}
            axisLine={false}
            interval={4}
          />
          <YAxis hide />
          <Tooltip content={<CustomTooltip />} cursor={false} />
          <Bar dataKey="amount" radius={[3, 3, 0, 0]}>
            {data.map((entry) => (
              <Cell
                key={entry.day}
                fill={entry.amount === max ? primaryColor : "#cbd5e1"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
