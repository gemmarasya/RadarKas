"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, User } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BOTTOM_NAV_PRIMARY,
  SIDEBAR_NAV_ITEMS,
} from "@/components/layout/nav-config";
import { CreatorWatermark } from "@/components/layout/creator-watermark";
import { logoutAction } from "@/lib/supabase/actions";

interface BottomNavProps {
  userEmail?: string | null;
}

export function BottomNav({ userEmail }: BottomNavProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t bg-white/95 backdrop-blur-sm md:hidden">
        <ul className="mx-auto flex max-w-md items-center">
          {BOTTOM_NAV_PRIMARY.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  className={cn(
                    "flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors",
                    active
                      ? "text-[#1E6F5C]"
                      : "text-[#5C6B65] hover:text-[#1F2D28]"
                  )}
                >
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={active ? 2.4 : 1.75}
                  />
                  {label}
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex w-full flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-[#5C6B65] transition-colors hover:text-[#1F2D28]"
              aria-label="Buka menu laci"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
              Menu
            </button>
          </li>
        </ul>
      </nav>

      {/* Menu Laci (Drawer) untuk HP 360px */}
      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent className="max-h-[85dvh] max-w-[340px] overflow-y-auto rounded-2xl bg-[#1E6F5C] p-4 text-white border-0">
          <DialogHeader className="border-b border-white/15 pb-3 text-left">
            <DialogTitle className="text-base font-bold text-white">
              Menu RadarKas
            </DialogTitle>
          </DialogHeader>

          <nav className="space-y-1 py-2">
            {SIDEBAR_NAV_ITEMS.map(({ href, label, icon: Icon, soon, children }) => {
              if (soon) {
                return (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-white/55"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px]">
                      Segera
                    </span>
                  </div>
                );
              }
              const active =
                pathname === href || pathname.startsWith(href + "/");
              return (
                <div key={href} className="space-y-0.5">
                  <Link
                    href={href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-white/20 text-white"
                        : "text-white/85 hover:bg-white/10"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </Link>
                  {children && (
                    <div className="ml-7 space-y-0.5 border-l border-white/15 pl-3">
                      {children.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setDrawerOpen(false)}
                          className="block rounded-lg px-2.5 py-1 text-xs text-white/80 hover:bg-white/10 hover:text-white"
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

          <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <User className="h-4 w-4 shrink-0 text-white/80" />
              <span className="truncate text-xs text-white">
                {userEmail ?? "Akun Lokal"}
              </span>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/25"
              >
                <LogOut className="h-3.5 w-3.5" />
                Keluar
              </button>
            </form>
          </div>

          <CreatorWatermark inverted className="pt-1 text-center" />
        </DialogContent>
      </Dialog>
    </>
  );
}
