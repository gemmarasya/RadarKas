import { describe, it, expect } from "vitest";
import {
  buildWalletDisplayName,
  getPurposeLabel,
  searchWalletCatalog,
} from "@/lib/wallet/catalog";

describe("wallet catalog", () => {
  it("searchWalletCatalog menemukan Tunai, bank Indonesia, dan e-wallet", () => {
    expect(searchWalletCatalog("bca").some((w) => w.id === "bca")).toBe(true);
    expect(searchWalletCatalog("gopay").some((w) => w.id === "gopay")).toBe(true);
    expect(searchWalletCatalog("tunai").some((w) => w.id === "tunai")).toBe(true);
    expect(searchWalletCatalog("jago").some((w) => w.id === "jago")).toBe(true);
  });

  it("searchWalletCatalog mengembalikan kosong jika tidak cocok", () => {
    expect(searchWalletCatalog("bank-fiktif-xyz")).toHaveLength(0);
  });

  it("buildWalletDisplayName menggabungkan nama penyedia dan nama panggilan opsional", () => {
    expect(buildWalletDisplayName("BCA", "")).toBe("BCA");
    expect(buildWalletDisplayName("BCA", "Gaji")).toBe("BCA (Gaji)");
    expect(buildWalletDisplayName("GoPay", "gopay")).toBe("GoPay");
  });

  it("getPurposeLabel memetakan tujuan dan fallback Lainnya", () => {
    expect(getPurposeLabel("tabungan")).toBe("Tabungan");
    expect(getPurposeLabel("deposito")).toBe("Deposito");
    expect(getPurposeLabel("investasi")).toBe("Investasi");
    expect(getPurposeLabel("harian")).toBe("Harian");
    expect(getPurposeLabel(null)).toBe("Lainnya");
  });
});
