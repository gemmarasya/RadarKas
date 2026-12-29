"use client";

import { useActionState, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Plus } from "lucide-react";
import { createWalletAction, updateWalletAction } from "@/lib/wallet/actions";

interface WalletFormProps {
  mode?: "create" | "edit";
  defaultValues?: {
    id: string;
    name: string;
    type: "bank" | "ewallet" | "cash";
    initial_balance: number;
  };
}

export function WalletForm({ mode = "create", defaultValues }: WalletFormProps) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const serverAction = mode === "edit" ? updateWalletAction : createWalletAction;
  const [state, action, pending] = useActionState(serverAction, null);

  useEffect(() => {
    if (state?.success) {
      setOpen(false);
      setFormKey((k) => k + 1);
    }
  }, [state]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setFormKey((k) => k + 1);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {mode === "create" ? (
          <Button size="sm" className="gap-1.5">
            <Plus className="h-4 w-4" />
            Tambah Dompet
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
            aria-label={`Edit dompet ${defaultValues?.name ?? ""}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        )}
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Tambah Dompet" : "Edit Dompet"}
          </DialogTitle>
        </DialogHeader>

        <form key={formKey} action={action} className="space-y-4">
          {defaultValues?.id && (
            <input type="hidden" name="id" value={defaultValues.id} />
          )}

          {state && !state.success && !state.fields && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor={`wallet-name-${mode}-${defaultValues?.id ?? "new"}`}>
              Nama dompet
            </Label>
            <Input
              id={`wallet-name-${mode}-${defaultValues?.id ?? "new"}`}
              name="name"
              placeholder="BCA, GoPay, Dompet Harian…"
              defaultValue={defaultValues?.name}
              required
              maxLength={50}
            />
            {state && !state.success && state.fields?.["name"] && (
              <p className="text-xs text-destructive">{state.fields["name"]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`wallet-type-${mode}-${defaultValues?.id ?? "new"}`}>
              Jenis
            </Label>
            <Select name="type" defaultValue={defaultValues?.type ?? "cash"}>
              <SelectTrigger id={`wallet-type-${mode}-${defaultValues?.id ?? "new"}`}>
                <SelectValue placeholder="Pilih jenis" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bank">Bank</SelectItem>
                <SelectItem value="ewallet">E-Wallet</SelectItem>
                <SelectItem value="cash">Tunai</SelectItem>
              </SelectContent>
            </Select>
            {state && !state.success && state.fields?.["type"] && (
              <p className="text-xs text-destructive">{state.fields["type"]}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`wallet-balance-${mode}-${defaultValues?.id ?? "new"}`}>
              Saldo awal (Rp)
            </Label>
            <Input
              id={`wallet-balance-${mode}-${defaultValues?.id ?? "new"}`}
              name="initial_balance"
              type="number"
              min={0}
              step={1}
              placeholder="0"
              defaultValue={defaultValues?.initial_balance ?? 0}
            />
            {state && !state.success && state.fields?.["initial_balance"] && (
              <p className="text-xs text-destructive">
                {state.fields["initial_balance"]}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Isi saldo rekening saat ini jika baru menambahkan dompet yang sudah ada.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Batal
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
