import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockExchangeCodeForSession } = vi.hoisted(() => ({
  mockExchangeCodeForSession: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: { exchangeCodeForSession: mockExchangeCodeForSession },
  })),
}));

import { GET } from "@/app/auth/callback/route";

describe("GET /auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("mengarahkan ke /login jika code tidak ada", async () => {
    const res = await GET(new Request("http://localhost:3000/auth/callback"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?error=oauth_missing_code"
    );
  });

  it("menukar code dan mengarahkan ke path internal yang aman", async () => {
    mockExchangeCodeForSession.mockResolvedValueOnce({ error: null });
    const res = await GET(
      new Request(
        "http://localhost:3000/auth/callback?code=abc123&next=/dashboard"
      )
    );
    expect(mockExchangeCodeForSession).toHaveBeenCalledWith("abc123");
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("menolak open redirect ke domain luar", async () => {
    mockExchangeCodeForSession.mockResolvedValueOnce({ error: null });
    const res = await GET(
      new Request(
        "http://localhost:3000/auth/callback?code=abc123&next=//evil.com"
      )
    );
    expect(res.headers.get("location")).toBe("http://localhost:3000/dashboard");
  });

  it("mengarahkan ke /login?error=oauth_failed jika penukaran gagal", async () => {
    mockExchangeCodeForSession.mockResolvedValueOnce({
      error: new Error("invalid"),
    });
    const res = await GET(
      new Request("http://localhost:3000/auth/callback?code=bad")
    );
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?error=oauth_failed"
    );
  });
});
