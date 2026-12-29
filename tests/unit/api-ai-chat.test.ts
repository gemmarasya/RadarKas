import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const {
  mockGetUser,
  mockFrom,
  mockGetWallets,
  mockGetCategories,
  mockGenerateContent,
} = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockFrom: vi.fn(),
  mockGetWallets: vi.fn(),
  mockGetCategories: vi.fn(),
  mockGenerateContent: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  })),
}));

vi.mock("@/lib/wallet/queries", () => ({
  getWallets: mockGetWallets,
}));

vi.mock("@/lib/category/queries", () => ({
  getCategories: mockGetCategories,
}));

vi.mock("@google/genai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@google/genai")>();
  return {
    ...actual,
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      models: { generateContent: mockGenerateContent },
    })),
  };
});

import { POST } from "@/app/api/ai/chat/route";

function mockAiLogsChain(count: number) {
  return {
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        gte: vi.fn().mockResolvedValue({ count, error: null }),
      }),
    }),
    insert: vi.fn().mockResolvedValue({ error: null }),
  };
}

describe("POST /api/ai/chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    vi.stubEnv("AI_MODEL", "gemini-3.5-flash-lite");

    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mockFrom.mockImplementation((table: string) => {
      if (table === "ai_logs") return mockAiLogsChain(0);
      return {};
    });
    mockGetWallets.mockResolvedValue([
      { id: "w-1", name: "GoPay", type: "ewallet", balance: 100000 },
    ]);
    mockGetCategories.mockResolvedValue([
      { id: "c-1", name: "Makanan & Minuman", kind: "expense" },
    ]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("mengembalikan 401 jika belum login", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    const req = new Request("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message: "kopi 22rb" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("mengembalikan 400 jika pesan kosong", async () => {
    const req = new Request("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message: "   " }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("mengembalikan 429 jika rate limit harian >= 50", async () => {
    mockFrom.mockImplementationOnce(() => mockAiLogsChain(50));
    const req = new Request("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message: "kopi 22rb" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(429);
  });

  it("T-11: mengembalikan 503 ramah jika GEMINI_API_KEY tidak tersedia", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const req = new Request("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message: "kopi 22rb" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
    const body = (await res.json()) as { type: string; content: string };
    expect(body.type).toBe("error");
    expect(body.content).toContain("manual");
  });

  it("mengembalikan draf transaksi (tanpa langsung simpan) saat memanggil propose_transactions", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      functionCalls: [
        {
          name: "propose_transactions",
          args: {
            transactions: [
              {
                type: "expense",
                amount: 22000,
                wallet: "GoPay",
                description: "Kopi",
                category: "Makanan & Minuman",
                date: "2026-12-29",
              },
            ],
          },
        },
      ],
      text: undefined,
    });

    const req = new Request("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message: "kopi 22rb gopay" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { type: string; drafts: unknown[] };
    expect(body.type).toBe("drafts");
    expect(body.drafts).toHaveLength(1);
  });

  it("mengembalikan saldo dompet nyata saat memanggil get_balances", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      functionCalls: [{ name: "get_balances", args: {} }],
      text: undefined,
    });

    const req = new Request("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message: "saldo berapa?" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { type: string; content: string };
    expect(body.type).toBe("text");
    expect(body.content).toContain("GoPay");
    expect(body.content).toContain("100.000");
  });

  it("T-08: memakai properti response.text untuk respons teks biasa", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      functionCalls: undefined,
      text: "Nominalnya berapa ya?",
    });

    const req = new Request("http://localhost/api/ai/chat", {
      method: "POST",
      body: JSON.stringify({ message: "beli kopi" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { type: string; content: string };
    expect(body.type).toBe("text");
    expect(body.content).toBe("Nominalnya berapa ya?");
  });
});
