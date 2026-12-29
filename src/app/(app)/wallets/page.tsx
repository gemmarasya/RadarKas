import { Suspense } from "react";
import { AlertCircle } from "lucide-react";
import { WalletList } from "@/components/wallets/wallet-list";
import { WalletForm } from "@/components/wallets/wallet-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getWallets } from "@/lib/wallet/queries";

function WalletsSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="grid gap-3 md:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-[112px] w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

async function WalletsContent() {
  let wallets: Awaited<ReturnType<typeof getWallets>>;
  try {
    wallets = await getWallets({ includeArchived: true });
  } catch {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Gagal memuat daftar dompet. Coba muat ulang halaman.
        </AlertDescription>
      </Alert>
    );
  }

  return <WalletList wallets={wallets} />;
}

export default function WalletsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1F2D28]">
            Dompet &amp; E-Wallet
          </h1>
          <p className="text-xs text-[#5C6B65]">
            Kelola Tunai, Bank, dan E-Wallet berdasarkan tujuan pencatatan
          </p>
        </div>
        <WalletForm />
      </div>

      <Suspense fallback={<WalletsSkeleton />}>
        <WalletsContent />
      </Suspense>
    </div>
  );
}
