import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ScanContainer } from "@/components/scan/scan-container";
import { getWallets } from "@/lib/wallet/queries";
import { getCategories } from "@/lib/category/queries";

export default async function ScanPage() {
  try {
    const [wallets, categories] = await Promise.all([
      getWallets(),
      getCategories(),
    ]);

    return (
      <ScanContainer
        wallets={wallets.map((w) => ({ id: w.id, name: w.name }))}
        categories={categories
          .filter((c) => c.kind === "expense")
          .map((c) => ({ id: c.id, name: c.name }))}
      />
    );
  } catch {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Gagal memuat data dompet dan kategori untuk scan struk. Coba muat
            ulang halaman.
          </AlertDescription>
        </Alert>
      </div>
    );
  }
}
