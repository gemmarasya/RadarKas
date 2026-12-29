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
import { Check, Pencil, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  WALLET_PURPOSES,
  searchWalletCatalog,
  type WalletCatalogEntry,
  type WalletPurpose,
  type WalletType,
} from "@/lib/wallet/catalog";
import { createWalletAction, updateWalletAction } from "@/lib/wallet/actions";

interface WalletFormProps {
  mode?: "create" | "edit";
  defaultValues?: {
    id: string;
    name: string;
    type: WalletType;
    purpose: WalletPurpose | null;
    initial_balance: number;
  };
}

const NO_PURPOSE = "__none__";

export function WalletForm({ mode = "create", defaultValues }: WalletFormProps) {
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCatalog, setSelectedCatalog] =
    useState<WalletCatalogEntry | null>(null);
  const [purpose, setPurpose] = useState<string>(
    defaultValues?.purpose ?? NO_PURPOSE
  );

  const serverAction = mode === "edit" ? updateWalletAction : createWalletAction;
  const [state, action, pending] = useActionState(serverAction, null);

  useEffect(() => {
    if (state?.success) {
      setOpen(false);
      setSearchQuery("");
      setSelectedCatalog(null);
      setPurpose(defaultValues?.purpose ?? NO_PURPOSE);
      setFormKey((k) => k + 1);
    }
  }, [state, defaultValues?.purpose]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setSearchQuery("");
      setSelectedCatalog(null);
      setPurpose(defaultValues?.purpose ?? NO_PURPOSE);
      setFormKey((k) => k + 1);
    }
  }

  const catalogMatches = searchWalletCatalog(searchQuery);
  const idPrefix = `wallet-${mode}-${defaultValues?.id ?? "new"}`;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {mode === "create" ? (
          <Button
            size="sm"
            className="gap-1.5 rounded-xl bg-[#1E6F5C] text-white hover:bg-[#175848]"
          >
            <Plus className="h-4 w-4" />
            Tambah Dompet
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-[#5C6B65] hover:text-[#1F2D28]"
            aria-label={`Edit dompet ${defaultValues?.name ?? ""}`}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Tambah Dompet / E-Wallet" : "Edit Dompet"}
          </DialogTitle>
        </DialogHeader>

        <form key={formKey} action={action} className="space-y-4">
          {defaultValues?.id && (
            <input type="hidden" name="id" value={defaultValues.id} />
          )}
          <input
            type="hidden"
            name="purpose"
            value={purpose === NO_PURPOSE ? "" : purpose}
          />

          {mode === "create" && selectedCatalog && (
            <>
              <input
                type="hidden"
                name="catalog_id"
                value={selectedCatalog.id}
              />
              <input
                type="hidden"
                name="institution"
                value={selectedCatalog.label}
              />
              <input type="hidden" name="type" value={selectedCatalog.type} />
            </>
          )}

          {state && !state.success && !state.fields && (
            <Alert variant="destructive">
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          )}

          {mode === "create" ? (
            <>
              {/* Daftar pilihan yang bisa dicari */}
              <div className="space-y-2">
                <Label htmlFor={`${idPrefix}-search`}>
                  Pilih Tunai, Bank Indonesia, atau E-Wallet
                </Label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B65]" />
                  <Input
                    id={`${idPrefix}-search`}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari BCA, Mandiri, GoPay, Tunai…"
                    className="pl-9 text-sm"
                  />
                </div>

                <div className="max-h-44 overflow-y-auto rounded-xl border border-[#E2DDD3] bg-[#FAFAF7] p-1.5">
                  {catalogMatches.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#5C6B65]">
                      tidak ditemukan
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {catalogMatches.map((entry) => {
                        const isSelected = selectedCatalog?.id === entry.id;
                        const typeBadge =
                          entry.type === "bank"
                            ? "Bank"
                            : entry.type === "ewallet"
                              ? "E-Wallet"
                              : "Tunai";
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => setSelectedCatalog(entry)}
                            className={cn(
                              "flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors",
                              isSelected
                                ? "border-[#1E6F5C] bg-[#1E6F5C]/10 font-semibold text-[#1E6F5C]"
                                : "border-transparent bg-white text-[#1F2D28] hover:border-[#E2DDD3]"
                            )}
                          >
                            <div className="min-w-0">
                              <p className="truncate">{entry.label}</p>
                              <p className="text-[10px] text-[#5C6B65]">
                                {typeBadge}
                              </p>
                            </div>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#1E6F5C]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
                {state && !state.success && state.fields?.["institution"] && (
                  <p className="text-xs text-destructive">
                    {state.fields["institution"]}
                  </p>
                )}
              </div>

              {/* Nama panggilan opsional */}
              <div className="space-y-1.5">
                <Label htmlFor={`${idPrefix}-nickname`}>
                  Nama panggilan (opsional)
                </Label>
                <Input
                  id={`${idPrefix}-nickname`}
                  name="nickname"
                  placeholder="Contoh: Gaji, Harian, Tabungan Nikah…"
                  maxLength={30}
                />
                {state && !state.success && state.fields?.["nickname"] && (
                  <p className="text-xs text-destructive">
                    {state.fields["nickname"]}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor={`${idPrefix}-name`}>Nama dompet</Label>
                <Input
                  id={`${idPrefix}-name`}
                  name="name"
                  defaultValue={defaultValues?.name}
                  required
                  maxLength={50}
                />
                {state && !state.success && state.fields?.["name"] && (
                  <p className="text-xs text-destructive">
                    {state.fields["name"]}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`${idPrefix}-type`}>Jenis</Label>
                <Select name="type" defaultValue={defaultValues?.type ?? "cash"}>
                  <SelectTrigger id={`${idPrefix}-type`}>
                    <SelectValue placeholder="Pilih jenis" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="bank">Bank</SelectItem>
                    <SelectItem value="ewallet">E-Wallet</SelectItem>
                    <SelectItem value="cash">Tunai</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Tujuan pengelompokan */}
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-purpose`}>Tujuan (opsional)</Label>
            <Select value={purpose} onValueChange={setPurpose}>
              <SelectTrigger id={`${idPrefix}-purpose`}>
                <SelectValue placeholder="Pilih tujuan dompet" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_PURPOSE}>— Belum ditentukan —</SelectItem>
                {WALLET_PURPOSES.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label} — {p.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-balance`}>Saldo awal (Rp)</Label>
            <Input
              id={`${idPrefix}-balance`}
              name="initial_balance"
              type="number"
              min={0}
              step={1}
              placeholder="0"
              defaultValue={defaultValues?.initial_balance ?? 0}
            />
            <p className="text-xs text-[#5C6B65]">
              Pencatatan manual saja — tidak terhubung ke rekening atau akun
              e-wallet asli.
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
            <Button
              type="submit"
              disabled={pending || (mode === "create" && !selectedCatalog)}
              className="bg-[#1E6F5C] text-white hover:bg-[#175848]"
            >
              {pending ? "Menyimpan…" : "Simpan"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
