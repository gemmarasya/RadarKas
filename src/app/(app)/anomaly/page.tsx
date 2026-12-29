import { Activity } from "lucide-react";

export default function AnomalyPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
          Deteksi Anomali
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Pantau transaksi tidak biasa dan lonjakan pengeluaran
        </p>
      </div>
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E2DDD3] bg-white py-14 text-center">
        <Activity className="h-8 w-8 text-[#D96B43]" />
        <p className="text-sm font-semibold text-[#1F2D28]">
          Deteksi Anomali akan hadir di Tahap 5
        </p>
        <p className="max-w-sm text-xs text-[#5C6B65]">
          Menandai transaksi di atas 2x rata-rata 90 hari per kategori dan
          peringatan status Radar.
        </p>
      </div>
    </div>
  );
}
