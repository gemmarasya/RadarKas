import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  FileBarChart,
  LayoutDashboard,
  MessageCircle,
  ScanLine,
  Settings,
  ShieldAlert,
  Tag,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavSubItemConfig {
  href: string;
  label: string;
}

export interface NavItemConfig {
  href: string;
  label: string;
  icon: LucideIcon;
  soon?: boolean;
  children?: NavSubItemConfig[];
}

export const SIDEBAR_NAV_ITEMS: NavItemConfig[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/wallets", label: "Dompet & E-Wallet", icon: Wallet },
  { href: "/categories", label: "Kategori", icon: Tag },
  { href: "/chat", label: "Chat AI", icon: MessageCircle },
  { href: "/scan", label: "Scan Struk", icon: ScanLine },
  {
    href: "/statistics",
    label: "Statistik",
    icon: BarChart3,
    children: [
      { href: "/statistics?tab=expense", label: "Pengeluaran" },
      { href: "/statistics?tab=income", label: "Pemasukan" },
      { href: "/statistics?tab=compare", label: "Perbandingan" },
      { href: "/statistics?tab=yearly", label: "Grafik Tahunan" },
    ],
  },
  { href: "/anomaly", label: "Deteksi Anomali", icon: Activity },
  { href: "/budgets", label: "Anggaran & Limit", icon: ShieldAlert },
  { href: "#laporan", label: "Laporan", icon: FileBarChart, soon: true },
  { href: "#pengaturan", label: "Pengaturan", icon: Settings, soon: true },
];

export const BOTTOM_NAV_PRIMARY: NavItemConfig[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transaksi", icon: ArrowLeftRight },
  { href: "/wallets", label: "Dompet", icon: Wallet },
  { href: "/scan", label: "Scan", icon: ScanLine },
];
