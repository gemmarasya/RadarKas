import {
  ReceiptExtractionSchema,
  type ReceiptExtraction,
} from "@/lib/ai/schemas";

export const ALLOWED_RECEIPT_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedReceiptMimeType = (typeof ALLOWED_RECEIPT_MIME_TYPES)[number];

export const MAX_RECEIPT_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (NFR-06)

/** Deteksi tipe gambar dari magic bytes file agar tidak bergantung pada header klien. */
export function detectImageMimeFromMagicBytes(
  bytes: Uint8Array
): AllowedReceiptMimeType | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: "RIFF" .... "WEBP"
  const isRiff =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46;
  const isWebp =
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  if (isRiff && isWebp) {
    return "image/webp";
  }

  return null;
}

export function getFileExtensionForMime(mime: AllowedReceiptMimeType): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

/** Bersihkan code fence markdown bila model membungkus JSON, lalu validasi Zod. */
export function parseReceiptExtractionJson(
  rawText: string
): ReceiptExtraction | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    return null;
  }

  const result = ReceiptExtractionSchema.safeParse(parsedJson);
  return result.success ? result.data : null;
}

/** Hitung selisih sum(items.line_total) - total. */
export function calculateReceiptDiff(
  items: Array<{ line_total: number }>,
  total: number
): number {
  const sum = items.reduce((acc, it) => acc + it.line_total, 0);
  return sum - total;
}

/** Validasi aturan bisnis struk sesuai docs/05-ai-spec.md. */
export function isReceiptExtractionUsable(
  extraction: ReceiptExtraction
): { valid: true } | { valid: false; reason: string } {
  if (!extraction.is_receipt) {
    return { valid: true };
  }
  if (extraction.total <= 0) {
    return {
      valid: false,
      reason: "Total struk tidak terbaca dengan benar. Coba foto ulang lebih jelas.",
    };
  }
  if (extraction.items.length === 0) {
    return {
      valid: false,
      reason: "Daftar item tidak terbaca dari foto struk. Coba foto ulang lebih jelas.",
    };
  }
  return { valid: true };
}
