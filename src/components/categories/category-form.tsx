"use client"

import { useActionState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { createCategoryAction } from "@/lib/category/actions"

interface CategoryFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CategoryForm({ open, onOpenChange }: CategoryFormProps) {
  const [state, formAction, pending] = useActionState(createCategoryAction, null)

  useEffect(() => {
    if (state?.success) onOpenChange(false)
  }, [state, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Kategori</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          {state && !state.success && !state.fields && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="cat-name">Nama Kategori</Label>
            <Input
              id="cat-name"
              name="name"
              placeholder="contoh: Kopi, Gym, Pulsa"
              required
            />
            {state && !state.success && state.fields?.["name"] && (
              <p className="text-xs text-destructive">{state.fields["name"]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cat-kind">Jenis</Label>
            <Select name="kind" defaultValue="expense">
              <SelectTrigger id="cat-kind">
                <SelectValue placeholder="Pilih jenis" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="expense">Pengeluaran</SelectItem>
                <SelectItem value="income">Pemasukan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan..." : "Tambah"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
