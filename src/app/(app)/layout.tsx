import { AppHeader } from "@/components/layout/app-header";
import { BottomNav } from "@/components/layout/bottom-nav";

// Semua halaman (app) bergantung pada sesi pengguna per request.
export const dynamic = "force-dynamic";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md min-h-svh bg-background">
      <AppHeader />
      <main className="pb-20 pt-2">{children}</main>
      <BottomNav />
    </div>
  );
}
