import { WalletCard } from "@/components/wallets/wallet-card";
import { WalletForm } from "@/components/wallets/wallet-form";
import { Wallet } from "lucide-react";

interface WalletListItem {
  id: string;
  name: string;
  type: "bank" | "ewallet" | "cash";
  initial_balance: number;
  balance: number;
  archived: boolean;
}

interface WalletListProps {
  wallets: WalletListItem[];
}

export function WalletList({ wallets }: WalletListProps) {
  if (wallets.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Wallet className="h-6 w-6 text-muted-foreground" />
        </div>
        <div>
          <p className="font-medium">Belum ada dompet</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Tambahkan dompet pertama kamu untuk mulai mencatat.
          </p>
        </div>
        <WalletForm />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {wallets.map((w) => (
        <WalletCard
          key={w.id}
          id={w.id}
          name={w.name}
          type={w.type}
          initial_balance={w.initial_balance}
          balance={w.balance}
          archived={w.archived}
        />
      ))}
    </div>
  );
}
