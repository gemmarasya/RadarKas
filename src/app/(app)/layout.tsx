import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { BottomNav } from "@/components/layout/bottom-nav";

// Semua halaman (app) bergantung pada sesi pengguna per request.
export const dynamic = "force-dynamic";

async function getCurrentUserEmail(): Promise<string | null> {
  const supabaseUrl = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const supabaseAnonKey = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];

  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Konfigurasi autentikasi server belum tersedia.");
    }
    return null;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.email ?? null;
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const userEmail = await getCurrentUserEmail();

  return (
    <div className="min-h-svh overflow-x-hidden bg-[#FAFAF7] text-[#1F2D28]">
      <AppSidebar userEmail={userEmail} />

      <div className="flex min-h-svh flex-col md:pl-64">
        <Suspense fallback={<div className="h-14 border-b bg-white" />}>
          <AppHeader />
        </Suspense>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3 pb-24 pt-5 sm:px-6 md:pb-10">
          {children}
        </main>
      </div>

      <BottomNav userEmail={userEmail} />
    </div>
  );
}
