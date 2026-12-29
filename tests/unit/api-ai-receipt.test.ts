import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const {
  mockGetUser,
  mockFrom,
  mockStorageUpload,
  mockStorageRemove,
  mockGetCategories,
  mockGenerateContent,
  mockReceiptUpdate,
} = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
  mockStorageUpload: vi.fn(),
  mockStorageRemove: vi.fn(),
  mockGetCategories: vi.fn(),
  mockGenerateContent: vi.fn(),
  mockReceiptUpdate: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
    storage: {
      from: vi.fn(() => ({
        upload: mockStorageUpload,
        remove: mockStorageRemove,
      })),
    },
  })),
}));

vi.mock("@/lib/category/queries", () => ({
  getCategories: mockGetCategories,
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: vi.fn().mockImplementation(() => ({
    models: { generateContent: mockGenerateContent },
  })),
}));

import { POST } from "@/app/api/ai/receipt/route";

const VALID_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52,
]);

function makeFileRequest(file: File): Request {
  const form = new FormData();
  form.append("file", file);
  return new Request("http://localhost/api/ai/receipt", {
    method: "POST",
    body: form,
  });
}

describe("POST /api/ai/receipt", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("AI_MODEL", "gemini-3.5-flash-lite");

    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mockStorageUpload.mockResolvedValue({ error: null });
    mockStorageRemove.mockResolvedValue({ error: null });
    mockGetCategories.mockResolvedValue([
      { id: "c-1", name: "Makanan & Minuman", kind: "expense" },
    ]);
    mockReceiptUpdate.mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
    });

    mockFrom.mockImplementation((table: string) => {
      if (table === "ai_logs") {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              gte: vi.fn().mockResolvedValue({ count: 0, error: null }),
            }),
          }),
          insert: vi.fn().mockResolvedValue({ error: null }),
        };
      }
      if (table === "receipts") {
        return {
          insert: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({
                data: { id: "receipt-123" },
                error: null,
              }),
            }),
          }),
          update: mockReceiptUpdate,
        };
      }
      return {};
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("mengembalikan 401 jika belum login", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    const file = new File([VALID_PNG], "struk.png", { type: "image/png" });
    const res = await POST(makeFileRequest(file));
    expect(res.status).toBe(401);
  });

  it("menolak file non-gambar yang menyamar sebagai image/png", async () => {
    const fake = new File(["bukan gambar"], "fake.png", { type: "image/png" });
    const res = await POST(makeFileRequest(fake));
    expect(res.status).toBe(400);
  });

  it("mengembalikan 503 jika GEMINI_API_KEY kosong", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const file = new File([VALID_PNG], "struk.png", { type: "image/png" });
    const res = await POST(makeFileRequest(file));
    expect(res.status).toBe(503);
  });

  it("hasil ekstraksi struk tetap berstatus draft (belum confirmed)", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        is_receipt: true,
        merchant: "Indomaret",
        date: "2026-12-29",
        total: 15000,
        items: [{ name: "Aqua", qty: 2, line_total: 12000, category: "Makanan & Minuman" }],
      }),
    });

    const file = new File([VALID_PNG], "struk.png", { type: "image/png" });
    const res = await POST(makeFileRequest(file));
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      status: string;
      diff: number;
      receiptId: string;
    };
    expect(body.receiptId).toBe("receipt-123");
    expect(body.status).toBe("draft");
    expect(body.diff).toBe(-3000);
    expect(mockReceiptUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "draft" })
    );
  });

  it("T-09: menandai failed dan mengembalikan is_receipt: false jika bukan struk", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        is_receipt: false,
        merchant: null,
        date: null,
        total: 0,
        items: [],
      }),
    });

    const file = new File([VALID_PNG], "kucing.png", { type: "image/png" });
    const res = await POST(makeFileRequest(file));
    expect(res.status).toBe(200);

    const body = (await res.json()) as { is_receipt: boolean };
    expect(body.is_receipt).toBe(false);
    expect(mockReceiptUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "failed" })
    );
  });
});
