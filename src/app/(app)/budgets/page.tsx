import { ShieldAlert } from "lucide-react";

export default function BudgetsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
          Anggaran & Limit
        </h1>
        <p className="text-xs text-[#5C6B65]">
          Atur batas pengeluaran bulanan per kategori
        </p>
      </div>
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E2DDD3] bg-white py-14 text-center">
        <ShieldAlert className="h-8 w-8 text-[#1E6F5C]" />
        <p className="text-sm font-semibold text-[#1F2D28]">
          Anggaran & Limit akan hadir di Tahap 5
        </p>
        <p className="max-w-sm text-xs text-[#5C6B65]">
          Limit bulanan per kategori, status Waspada (80–100%), Boros (&gt;100%),
          dan perhitungan Sisa Saldo Aman.
        </p>
      </div>
    </div>
  );
}
