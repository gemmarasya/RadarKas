import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ChatContainer } from "@/components/chat/chat-container";
import { getWallets } from "@/lib/wallet/queries";
import { getCategories } from "@/lib/category/queries";

export default async function ChatPage() {
  try {
    const [wallets, categories] = await Promise.all([
      getWallets(),
      getCategories(),
    ]);

    return (
      <ChatContainer
        wallets={wallets.map((w) => ({ id: w.id, name: w.name }))}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          kind: c.kind,
        }))}
      />
    );
  } catch {
    return (
      <div className="p-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Gagal memuat data dompet dan kategori untuk chat. Coba muat ulang
            halaman.
          </AlertDescription>
        </Alert>
      </div>
    );
  }
}
