import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockGetUser, mockUpdateUser, mockReauthenticate } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockUpdateUser: vi.fn(),
  mockReauthenticate: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
      updateUser: mockUpdateUser,
      reauthenticate: mockReauthenticate,
    },
  })),
}));

import {
  requestReauthAction,
  updatePasswordAction,
} from "@/lib/supabase/actions";

function makeFormData(data: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(data)) {
    fd.set(k, v);
  }
  return fd;
}

describe("updatePasswordAction & requestReauthAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-1", email: "user@example.com" } },
      error: null,
    });
  });

  it("menolak password kurang dari 8 karakter", async () => {
    const res = await updatePasswordAction(
      null,
      makeFormData({ password: "short", confirmPassword: "short" })
    );
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.fields?.["password"]).toBe("Password minimal 8 karakter");
    }
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it("menolak konfirmasi password yang tidak cocok", async () => {
    const res = await updatePasswordAction(
      null,
      makeFormData({ password: "Password123!", confirmPassword: "Different123!" })
    );
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.fields?.["confirmPassword"]).toBe(
        "Konfirmasi password tidak cocok"
      );
    }
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it("menolak jika sesi tidak valid", async () => {
    mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
    const res = await updatePasswordAction(
      null,
      makeFormData({ password: "Password123!", confirmPassword: "Password123!" })
    );
    expect(res.success).toBe(false);
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });

  it("berhasil memperbarui password via supabase.auth.updateUser", async () => {
    mockUpdateUser.mockResolvedValueOnce({ error: null });
    const res = await updatePasswordAction(
      null,
      makeFormData({ password: "Password123!", confirmPassword: "Password123!" })
    );
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: "Password123!" });
    expect(res.success).toBe(true);
  });

  it("menangani error reauthentication dengan needsReauth = true", async () => {
    mockUpdateUser.mockResolvedValueOnce({
      error: { message: "Password update requires reauthentication" },
    });
    const res = await updatePasswordAction(
      null,
      makeFormData({ password: "Password123!", confirmPassword: "Password123!" })
    );
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.needsReauth).toBe(true);
      expect(res.error).toContain("Kirim kode verifikasi");
    }
  });

  it("meneruskan nonce saat pengguna memasukkan kode verifikasi ulang", async () => {
    mockUpdateUser.mockResolvedValueOnce({ error: null });
    const res = await updatePasswordAction(
      null,
      makeFormData({
        password: "Password123!",
        confirmPassword: "Password123!",
        nonce: "123456",
      })
    );
    expect(mockUpdateUser).toHaveBeenCalledWith({
      password: "Password123!",
      nonce: "123456",
    });
    expect(res.success).toBe(true);
  });

  it("requestReauthAction memanggil supabase.auth.reauthenticate", async () => {
    mockReauthenticate.mockResolvedValueOnce({ error: null });
    const res = await requestReauthAction();
    expect(mockReauthenticate).toHaveBeenCalledTimes(1);
    expect(res.success).toBe(true);
  });
});
