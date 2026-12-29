import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/auth/logout-button";

export async function AppHeader() {
  const supabaseUrl = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const supabaseAnonKey = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];

  // Di production, env kosong wajib gagal tertutup.
  if (!supabaseUrl || !supabaseAnonKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Konfigurasi autentikasi server belum tersedia.");
    }
    return (
      <header className="sticky top-0 z-10 flex h-12 items-center border-b bg-background px-4">
        <span className="font-semibold tracking-tight text-primary">RadarKas</span>
      </header>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <header className="sticky top-0 z-10 flex h-12 items-center justify-between border-b bg-background px-4">
      <span className="font-semibold tracking-tight text-primary">RadarKas</span>
      <div className="flex items-center gap-2">
        {user && (
          <span className="hidden text-xs text-muted-foreground sm:block">
            {user.email}
          </span>
        )}
        <LogoutButton />
      </div>
    </header>
  );
}
