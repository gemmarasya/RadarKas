"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { RadarLogo } from "@/components/layout/radar-logo";
import { CreatorWatermark } from "@/components/layout/creator-watermark";
import { SIDEBAR_NAV_ITEMS } from "@/components/layout/nav-config";
import { logoutAction } from "@/lib/supabase/actions";

interface AppSidebarProps {
  userEmail?: string | null;
}

export function AppSidebar({ userEmail }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-64 md:flex-col bg-[#1E6F5C] text-white shadow-lg">
      {/* Logo */}
      <div className="flex h-16 items-center border-b border-white/10 px-5">
        <Link href="/dashboard" className="focus:outline-none">
          <RadarLogo inverted />
        </Link>
      </div>

      {/* Navigasi */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {SIDEBAR_NAV_ITEMS.map(({ href, label, icon: Icon, soon, children }) => {
          if (soon) {
            return (
              <div
                key={label}
                aria-disabled="true"
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-white/55 cursor-not-allowed"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white/85">
                  Segera
                </span>
              </div>
            );
          }

          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <div key={href} className="space-y-1">
              <Link
                href={href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-white/18 text-white shadow-sm"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.25 : 1.85} />
                <span className="truncate">{label}</span>
              </Link>
              {children && (
                <div className="ml-7 space-y-0.5 border-l border-white/15 pl-3">
                  {children.map((sub) => (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      className="block rounded-lg px-2.5 py-1.5 text-xs text-white/75 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {sub.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Profil & Logout */}
      <div className="space-y-2 border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-white">
            <User className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-white">
              {userEmail ?? "Akun Lokal"}
            </p>
            <p className="text-[10px] text-white/70">Pengguna Aktif</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
        <CreatorWatermark inverted className="text-center" />
      </div>
    </aside>
  );
}
