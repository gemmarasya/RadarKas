import { BarChart3 } from "lucide-react";

export default function StatisticsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
          Statistik
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Analisis pengeluaran, pemasukan, dan perbandingan tahunan
        </p>
      </div>
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E2DDD3] bg-white py-14 text-center">
        <BarChart3 className="h-8 w-8 text-[#1E6F5C]" />
        <p className="text-sm font-semibold text-[#1F2D28]">
          Halaman Statistik akan hadir di Tahap 4
        </p>
        <p className="max-w-sm text-xs text-[#5C6B65]">
          Akan menampilkan filter bulan/tahun, perbandingan antar tahun, dan
          grafik tahunan zona Asia/Jakarta.
        </p>
      </div>
    </div>
  );
}
