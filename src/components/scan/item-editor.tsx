"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatRupiah } from "@/lib/finance/money";
import { Trash2 } from "lucide-react";

export interface ReceiptItemEditable {
  name: string;
  qty: number;
  line_total: number;
  category: string | null;
}

interface CategoryOption {
  id: string;
  name: string;
}

interface ItemEditorProps {
  items: ReceiptItemEditable[];
  categories: CategoryOption[];
  onChange: (items: ReceiptItemEditable[]) => void;
}

const NO_CATEGORY = "__none__";

export function ItemEditor({ items, categories, onChange }: ItemEditorProps) {
  function update(index: number, patch: Partial<ReceiptItemEditable>) {
    const next = items.map((item, i) =>
      i === index ? { ...item, ...patch } : item
    );
    onChange(next);
  }

  function remove(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="space-y-2 rounded-xl border bg-card p-3">
          {/* Nama */}
          <Input
            value={item.name}
            onChange={(e) => update(i, { name: e.target.value })}
            placeholder="Nama item"
            className="text-sm"
          />

          <div className="grid grid-cols-3 gap-2">
            {/* Qty */}
            <div>
              <p className="mb-1 text-[10px] text-muted-foreground">Qty</p>
              <Input
                type="number"
                min={0.001}
                step={0.001}
                value={item.qty}
                onChange={(e) =>
                  update(i, { qty: parseFloat(e.target.value) || 1 })
                }
                className="text-sm"
              />
            </div>

            {/* Total */}
            <div className="col-span-2">
              <p className="mb-1 text-[10px] text-muted-foreground">
                Total (Rp)
              </p>
              <Input
                type="number"
                step={1}
                value={item.line_total}
                onChange={(e) =>
                  update(i, {
                    line_total: Number.parseInt(e.target.value, 10) || 0,
                  })
                }
                className={`text-sm ${item.line_total < 0 ? "text-destructive" : ""}`}
              />
            </div>
          </div>

          {/* Kategori + hapus */}
          <div className="flex items-center gap-2">
            <Select
              value={item.category ?? NO_CATEGORY}
              onValueChange={(v) =>
                update(i, { category: v === NO_CATEGORY ? null : v })
              }
            >
              <SelectTrigger className="h-8 flex-1 text-xs">
                <SelectValue placeholder="Kategori (opsional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CATEGORY}>— tanpa kategori —</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.name}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
              onClick={() => remove(i)}
              aria-label="Hapus item"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      ))}

      {/* Subtotal */}
      {items.length > 0 && (
        <div className="flex justify-end text-sm">
          <span className="mr-2 text-muted-foreground">Subtotal item:</span>
          <span className="font-semibold tabular-nums">
            {formatRupiah(items.reduce((sum, it) => sum + it.line_total, 0))}
          </span>
        </div>
      )}
    </div>
  );
}
