import { describe, it, expect, vi, afterEach } from "vitest";
import {
  ChatRequestSchema,
  formatBalancesReply,
  formatSpendingReply,
  resolveCategoryIdByName,
  resolveWalletIdByName,
} from "@/lib/ai/chat-helpers";
import { DEFAULT_AI_MODEL, getAiModel } from "@/lib/ai/config";

const WALLETS = [
  { id: "w-bca", name: "BCA" },
  { id: "w-gopay", name: "GoPay" },
  { id: "w-cash", name: "Dompet Tunai" },
];

const CATEGORIES = [
  { id: "c-makan", name: "Makanan & Minuman", kind: "expense" as const },
  { id: "c-trans", name: "Transportasi", kind: "expense" as const },
  { id: "c-gaji", name: "Gaji", kind: "income" as const },
];

describe("AI chat helpers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("model default adalah gemini-3.5-flash-lite", () => {
    vi.stubEnv("AI_MODEL", "");
    expect(DEFAULT_AI_MODEL).toBe("gemini-3.5-flash-lite");
    expect(getAiModel()).toBe("gemini-3.5-flash-lite");

    vi.stubEnv("AI_MODEL", "gemini-custom-test");
    expect(getAiModel()).toBe("gemini-custom-test");
  });

  it("ChatRequestSchema memvalidasi pesan tidak kosong dan batas panjang", () => {
    expect(ChatRequestSchema.safeParse({ message: "kopi 22rb gopay" }).success).toBe(true);
    expect(ChatRequestSchema.safeParse({ message: "   " }).success).toBe(false);
    expect(ChatRequestSchema.safeParse({ message: "a".repeat(501) }).success).toBe(false);
  });

  it("resolveWalletIdByName mencocokkan nama dompet AI ke UUID atau kosong jika ambigu/tak cocok", () => {
    expect(resolveWalletIdByName("gopay", WALLETS)).toBe("w-gopay");
    expect(resolveWalletIdByName("BCA", WALLETS)).toBe("w-bca");
    expect(resolveWalletIdByName("tunai", WALLETS)).toBe("w-cash");
    expect(resolveWalletIdByName("w-bca", WALLETS)).toBe("w-bca");
    expect(resolveWalletIdByName("OVO", WALLETS)).toBe("");
    expect(resolveWalletIdByName(null, WALLETS)).toBe("");
  });

  it("resolveWalletIdByName mengembalikan kosong jika substring ambigu", () => {
    const ambiguous = [
      { id: "w-1", name: "Bank BCA" },
      { id: "w-2", name: "Bank Mandiri" },
    ];
    expect(resolveWalletIdByName("bank", ambiguous)).toBe("");
  });

  it("resolveCategoryIdByName memfilter berdasarkan jenis kategori", () => {
    expect(resolveCategoryIdByName("makanan & minuman", "expense", CATEGORIES)).toBe("c-makan");
    expect(resolveCategoryIdByName("gaji", "income", CATEGORIES)).toBe("c-gaji");
    expect(resolveCategoryIdByName("gaji", "expense", CATEGORIES)).toBeNull();
    expect(resolveCategoryIdByName(null, "expense", CATEGORIES)).toBeNull();
  });

  it("formatBalancesReply menampilkan saldo per dompet dan total aktif", () => {
    expect(formatBalancesReply([])).toContain("belum memiliki dompet");
    const reply = formatBalancesReply([
      { name: "BCA", balance: 100000 },
      { name: "GoPay", balance: 50000 },
    ]);
    expect(reply).toContain("BCA");
    expect(reply).toContain("GoPay");
    expect(reply).toContain("150.000");
  });

  it("formatSpendingReply memformat total dan rincian", () => {
    const empty = formatSpendingReply({
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      total: 0,
      rows: [],
    });
    expect(empty).toContain("Belum ada pengeluaran");

    const filled = formatSpendingReply({
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      total: 45000,
      rows: [{ label: "Makanan & Minuman", amount: 45000 }],
    });
    expect(filled).toContain("45.000");
    expect(filled).toContain("Makanan & Minuman");
  });
});
