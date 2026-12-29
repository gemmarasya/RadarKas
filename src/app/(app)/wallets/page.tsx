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
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[104px] w-full rounded-xl" />
      ))}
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
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold">Dompet</h1>
        <WalletForm />
      </div>

      <Suspense fallback={<WalletsSkeleton />}>
        <WalletsContent />
      </Suspense>
    </div>
  );
}
