"use client";

import { useActionState, useState } from "react";
import { AlertCircle, ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRupiah } from "@/lib/finance/money";
import { cn } from "@/lib/utils";
import { deleteBudgetAction, upsertBudgetAction } from "@/lib/budget/actions";
import type { BudgetAndRadarOverview } from "@/lib/budget/queries";
import type { RadarStatus } from "@/lib/budget/radar";

interface ExpenseCategoryOption {
  id: string;
  name: string;
}

interface BudgetManagerProps {
  overview: BudgetAndRadarOverview;
  expenseCategories: ExpenseCategoryOption[];
  monthLabel: string;
}

function statusBadgeClass(status: RadarStatus) {
  if (status === "Boros") return "border-[#C84B31]/30 bg-[#C84B31]/10 text-[#C84B31]";
  if (status === "Waspada") return "border-[#D96B43]/30 bg-[#D96B43]/10 text-[#D96B43]";
  return "border-[#1E6F5C]/25 bg-[#1E6F5C]/10 text-[#1E6F5C]";
}

export function BudgetManager({
  overview,
  expenseCategories,
  monthLabel,
}: BudgetManagerProps) {
  const [categoryId, setCategoryId] = useState(
    expenseCategories[0]?.id ?? ""
  );
  const [state, action, pending] = useActionState(upsertBudgetAction, null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [delError, setDelError] = useState<string | null>(null);

  async function handleDelete(budgetId: string, name: string) {
    if (!confirm(`Hapus limit anggaran kategori "${name}"?`)) return;
    setDelError(null);
    setDeletingId(budgetId);
    try {
      const res = await deleteBudgetAction(budgetId);
      if (!res.success) setDelError(res.error);
    } catch {
      setDelError("Gagal menghapus limit anggaran.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Ringkasan Sisa Saldo Aman */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-2xl bg-[#1E6F5C] p-4 text-white shadow-sm">
          <p className="text-xs text-white/80">Sisa Saldo Aman</p>
          <p className="mt-1 text-2xl font-bold tabular-nums">
            {formatRupiah(overview.safeBalance)}
          </p>
          <p className="mt-1 text-[11px] text-white/75">
            Saldo aktif ({formatRupiah(overview.totalActiveBalance)}) − sisa
            anggaran belum terpakai ({formatRupiah(overview.unusedBudgetTotal)})
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
          <p className="text-xs text-[#5C6B65]">Total Limit · {monthLabel}</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-[#1F2D28]">
            {overview.hasBudgets ? formatRupiah(overview.totalLimit) : "Belum diatur"}
          </p>
          <p className="mt-1 text-[11px] text-[#5C6B65]">
            Terpakai: {formatRupiah(overview.totalSpentOnBudgets)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm">
          <p className="text-xs text-[#5C6B65]">Aturan Status Radar</p>
          <p className="mt-1 text-xs leading-relaxed text-[#1F2D28]">
            <span className="font-semibold text-[#D96B43]">Waspada</span>:
            80–100% limit ·{" "}
            <span className="font-semibold text-[#C84B31]">Boros</span>: &gt;100%
            limit atau &gt;2x rata-rata 90 hari.
          </p>
        </div>
      </div>

      {/* Form atur / ubah limit */}
      <form
        action={action}
        className="space-y-4 rounded-2xl border border-[#E2DDD3] bg-white p-5 shadow-sm"
      >
        <input type="hidden" name="year" value={overview.year} />
        <input type="hidden" name="month" value={overview.month} />
        <input type="hidden" name="category_id" value={categoryId} />

        <div>
          <h2 className="text-sm font-semibold text-[#1F2D28]">
            Atur Limit Bulanan Kategori ({monthLabel})
          </h2>
          <p className="text-xs text-[#5C6B65]">
            Memilih kategori yang sudah punya limit akan memperbarui nilainya.
          </p>
        </div>

        {state && !state.success && (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-3 md:grid-cols-3 md:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="budget-category">Kategori Pengeluaran</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger id="budget-category">
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {expenseCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="budget-limit">Limit Bulanan (Rp)</Label>
            <Input
              id="budget-limit"
              name="limit_amount"
              type="number"
              min={1}
              step={1}
              placeholder="500000"
              required
            />
          </div>

          <Button
            type="submit"
            disabled={pending || !categoryId}
            className="bg-[#1E6F5C] text-white hover:bg-[#175848]"
          >
            {pending ? "Menyimpan…" : "Simpan Limit"}
          </Button>
        </div>
      </form>

      {delError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{delError}</AlertDescription>
        </Alert>
      )}

      {/* Daftar limit kategori */}
      {overview.budgets.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-[#E2DDD3] bg-white py-12 text-center">
          <ShieldAlert className="h-7 w-7 text-[#1E6F5C]" />
          <p className="text-sm font-medium text-[#1F2D28]">
            Belum ada limit anggaran untuk {monthLabel}
          </p>
          <p className="max-w-xs text-xs text-[#5C6B65]">
            Tambahkan limit bulanan pada kategori di atas untuk mengaktifkan
            perhitungan Sisa Saldo Aman dan Status Radar.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {overview.budgets.map((b) => {
            const barWidth = Math.min(100, Math.max(0, b.percentUsed));
            const barColor =
              b.status === "Boros"
                ? "bg-[#C84B31]"
                : b.status === "Waspada"
                  ? "bg-[#D96B43]"
                  : "bg-[#1E6F5C]";

            return (
              <div
                key={b.budgetId}
                className="space-y-3 rounded-2xl border border-[#E2DDD3] bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-semibold text-[#1F2D28]">
                        {b.categoryName}
                      </p>
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-full text-[10px]",
                          statusBadgeClass(b.status)
                        )}
                      >
                        {b.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs tabular-nums text-[#5C6B65]">
                      {formatRupiah(b.spentAmount)} /{" "}
                      {formatRupiah(b.limitAmount)} ({b.percentUsed}%)
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0 text-[#5C6B65] hover:text-[#C84B31]"
                    onClick={() => handleDelete(b.budgetId, b.categoryName)}
                    disabled={deletingId === b.budgetId}
                    aria-label={`Hapus limit ${b.categoryName}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-[#EAE2D6]">
                  <div
                    className={cn("h-full rounded-full transition-all", barColor)}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <p className="text-[11px] tabular-nums text-[#5C6B65]">
                  {b.remainingAmount >= 0
                    ? `Sisa anggaran: ${formatRupiah(b.remainingAmount)}`
                    : `Melebihi limit: ${formatRupiah(Math.abs(b.remainingAmount))}`}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
