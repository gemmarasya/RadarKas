"use client";

import { useState } from "react";
import { AlertCircle, Plus, Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CategoryForm } from "./category-form";
import { deleteCategoryAction } from "@/lib/category/actions";
import type { CategoryRow } from "@/lib/category/queries";

interface CategoryListProps {
  categories: CategoryRow[];
}

export function CategoryList({ categories }: CategoryListProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const expenses = categories.filter((c) => c.kind === "expense");
  const incomes = categories.filter((c) => c.kind === "income");

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Hapus kategori "${name}"?`)) return;
    setError(null);
    setDeletingId(id);
    try {
      const res = await deleteCategoryAction(id);
      if (!res.success) {
        setError(res.error);
      }
    } catch {
      setError("Gagal menghapus kategori. Coba lagi.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">Kategori</h1>
        <Button size="sm" className="gap-1.5" onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {categories.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <Tag className="h-6 w-6 text-muted-foreground" />
          </div>
          <div>
            <p className="font-medium">Belum ada kategori</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Tambahkan kategori untuk mengelompokkan transaksi.
            </p>
          </div>
          <Button size="sm" onClick={() => setFormOpen(true)}>
            Tambah Kategori
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {expenses.length > 0 && (
            <section>
              <div className="mb-2 flex items-center gap-2">
                <Badge variant="destructive" className="text-xs">
                  Pengeluaran
                </Badge>
                <Separator className="flex-1" />
              </div>
              <div className="space-y-1">
                {expenses.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-muted/50"
                  >
                    <span className="min-w-0 truncate text-sm">{cat.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(cat.id, cat.name)}
                      disabled={deletingId === cat.id}
                      aria-label={`Hapus kategori ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {incomes.length > 0 && (
            <section>
              <div className="mb-2 flex items-center gap-2">
                <Badge
                  className="border-green-200 bg-green-100 text-xs text-green-700"
                  variant="outline"
                >
                  Pemasukan
                </Badge>
                <Separator className="flex-1" />
              </div>
              <div className="space-y-1">
                {incomes.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between rounded-md px-3 py-2 hover:bg-muted/50"
                  >
                    <span className="min-w-0 truncate text-sm">{cat.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(cat.id, cat.name)}
                      disabled={deletingId === cat.id}
                      aria-label={`Hapus kategori ${cat.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <CategoryForm open={formOpen} onOpenChange={setFormOpen} />
    </>
  );
}
