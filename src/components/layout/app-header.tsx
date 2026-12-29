"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Bell, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadarLogo } from "@/components/layout/radar-logo";
import { currentYearMonth } from "@/lib/finance/date";

const MONTH_OPTIONS = [
  { value: 1, label: "Jan" },
  { value: 2, label: "Feb" },
  { value: 3, label: "Mar" },
  { value: 4, label: "Apr" },
  { value: 5, label: "Mei" },
  { value: 6, label: "Jun" },
  { value: 7, label: "Jul" },
  { value: 8, label: "Agu" },
  { value: 9, label: "Sep" },
  { value: 10, label: "Okt" },
  { value: 11, label: "Nov" },
  { value: 12, label: "Des" },
];

export function AppHeader() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const now = currentYearMonth();

  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [notifOpen, setNotifOpen] = useState(false);

  const selectedYear = Number(searchParams.get("year")) || now.year;
  const selectedMonth = Number(searchParams.get("month")) || now.month;

  const yearChoices = [now.year - 1, now.year, now.year + 1];

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push("/transactions");
      return;
    }
    router.push(`/transactions?q=${encodeURIComponent(trimmed)}`);
  }

  function handlePeriodChange(nextYear: number, nextMonth: number) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("year", String(nextYear));
    params.set("month", String(nextMonth));
    const targetPath =
      pathname === "/dashboard" || pathname === "/statistics"
        ? pathname
        : "/dashboard";
    router.push(`${targetPath}?${params.toString()}`);
  }

  return (
    <header className="sticky top-0 z-20 border-b bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
        {/* Logo di mobile (< md) */}
        <div className="flex items-center gap-2 md:hidden">
          <Link href="/dashboard">
            <RadarLogo />
          </Link>
        </div>

        {/* Pencarian transaksi */}
        <form
          onSubmit={handleSearch}
          className="order-3 w-full md:order-1 md:w-auto md:min-w-[260px] md:flex-1 md:max-w-sm"
        >
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C6B65]" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari deskripsi atau merchant…"
              className="h-9 rounded-xl border-[#E2DDD3] bg-[#FAFAF7] pl-9 text-sm placeholder:text-[#5C6B65]"
              aria-label="Cari transaksi"
            />
          </div>
        </form>

        {/* Filter periode + Notifikasi + Catat */}
        <div className="order-2 flex items-center gap-2">
          {/* Filter periode */}
          <div className="flex items-center rounded-xl border border-[#E2DDD3] bg-[#FAFAF7] px-2 py-1 text-xs">
            <select
              aria-label="Pilih bulan"
              value={selectedMonth}
              onChange={(e) =>
                handlePeriodChange(selectedYear, Number(e.target.value))
              }
              className="bg-transparent font-medium text-[#1F2D28] focus:outline-none"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <span className="mx-1 text-[#5C6B65]">/</span>
            <select
              aria-label="Pilih tahun"
              value={selectedYear}
              onChange={(e) =>
                handlePeriodChange(Number(e.target.value), selectedMonth)
              }
              className="bg-transparent font-medium tabular-nums text-[#1F2D28] focus:outline-none"
            >
              {yearChoices.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Ikon notifikasi dengan titik Terracotta */}
          <div className="relative">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="relative h-9 w-9 rounded-xl border-[#E2DDD3] bg-white"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifikasi"
            >
              <Bell className="h-4 w-4 text-[#1F2D28]" />
              <span
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#D96B43]"
                aria-hidden="true"
              />
            </Button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border bg-white p-3 text-xs text-[#5C6B65] shadow-md">
                <p className="font-semibold text-[#1F2D28]">Notifikasi</p>
                <p className="mt-1">
                  Fitur notifikasi belum dikerjakan dan akan tersedia nanti.
                </p>
              </div>
            )}
          </div>

          {/* Tombol + Catat Pengeluaran */}
          <Button
            asChild
            size="sm"
            className="h-9 gap-1.5 rounded-xl bg-[#1E6F5C] px-3 text-xs font-semibold text-white hover:bg-[#175848]"
          >
            <Link href="/transactions?new=expense">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Catat Pengeluaran</span>
              <span className="sm:hidden">Catat</span>
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
