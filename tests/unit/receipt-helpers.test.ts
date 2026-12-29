import { describe, it, expect } from "vitest";
import {
  calculateReceiptDiff,
  detectImageMimeFromMagicBytes,
  getFileExtensionForMime,
  isReceiptExtractionUsable,
  parseReceiptExtractionJson,
} from "@/lib/ai/receipt-helpers";

describe("receipt scan helpers", () => {
  it("detectImageMimeFromMagicBytes mengenali JPEG, PNG, WebP dan menolak file palsu", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    ]);
    const fake = new TextEncoder().encode("not an image file");

    expect(detectImageMimeFromMagicBytes(jpeg)).toBe("image/jpeg");
    expect(detectImageMimeFromMagicBytes(png)).toBe("image/png");
    expect(detectImageMimeFromMagicBytes(webp)).toBe("image/webp");
    expect(detectImageMimeFromMagicBytes(fake)).toBeNull();
    expect(detectImageMimeFromMagicBytes(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it("getFileExtensionForMime memetakan ekstensi yang benar", () => {
    expect(getFileExtensionForMime("image/jpeg")).toBe("jpg");
    expect(getFileExtensionForMime("image/png")).toBe("png");
    expect(getFileExtensionForMime("image/webp")).toBe("webp");
  });

  it("parseReceiptExtractionJson menerima JSON bersih maupun code fence markdown", () => {
    const json = JSON.stringify({
      is_receipt: true,
      merchant: "Indomaret",
      date: "2026-12-29",
      total: 15000,
      items: [{ name: "Aqua", qty: 2, line_total: 15000, category: "Makanan & Minuman" }],
    });

    expect(parseReceiptExtractionJson(json)?.merchant).toBe("Indomaret");
    expect(parseReceiptExtractionJson(`\`\`\`json\n${json}\n\`\`\``)?.total).toBe(15000);
    expect(parseReceiptExtractionJson("bukan json")).toBeNull();
    expect(parseReceiptExtractionJson(JSON.stringify({ is_receipt: "salah" }))).toBeNull();
  });

  it("calculateReceiptDiff memperhitungkan diskon negatif", () => {
    expect(
      calculateReceiptDiff(
        [
          { line_total: 45000 },
          { line_total: -5000 },
          { line_total: 4000 },
        ],
        44000
      )
    ).toBe(0);

    expect(calculateReceiptDiff([{ line_total: 10000 }], 12000)).toBe(-2000);
  });

  it("isReceiptExtractionUsable memvalidasi aturan bisnis struk", () => {
    expect(
      isReceiptExtractionUsable({ is_receipt: false, total: 0, items: [] })
    ).toEqual({ valid: true });

    expect(
      isReceiptExtractionUsable({ is_receipt: true, total: 0, items: [] }).valid
    ).toBe(false);

    expect(
      isReceiptExtractionUsable({ is_receipt: true, total: 10000, items: [] }).valid
    ).toBe(false);

    expect(
      isReceiptExtractionUsable({
        is_receipt: true,
        total: 10000,
        items: [{ name: "Kopi", qty: 1, line_total: 10000 }],
      })
    ).toEqual({ valid: true });
  });
});
