import { test, expect } from "@playwright/test";

test("alur lengkap: register, kategori bawaan, dompet, transaksi, dashboard", async ({
  page,
}) => {
  const uniqueEmail = `e2e-${Date.now()}-${Math.floor(Math.random() * 1000)}@test.invalid`;
  const password = "TestPassword123!";

  // 1. Tamu diarahkan ke /login saat membuka /dashboard
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);

  // 2. Daftar akun baru → masuk ke /dashboard
  await page.goto("/register");
  await page.getByLabel("Email").fill(uniqueEmail);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Konfirmasi Password").fill(password);
  await page.getByRole("button", { name: "Daftar" }).click();

  await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
  await expect(page.getByText("Total Saldo")).toBeVisible();

  // 3. Cek 12 kategori bawaan muncul di /categories
  await page.goto("/categories");
  await expect(page.getByText("Makanan & Minuman")).toBeVisible();
  await expect(page.getByText("Gaji")).toBeVisible();

  // 4. Buat dompet baru di /wallets
  await page.goto("/wallets");
  await page.getByRole("button", { name: "Tambah Dompet" }).first().click();
  await page.getByLabel("Nama dompet").fill("GoPay E2E");
  await page.getByLabel("Saldo awal (Rp)").fill("100000");
  await page.getByRole("button", { name: "Simpan" }).click();
  await expect(page.getByText("GoPay E2E")).toBeVisible({ timeout: 10000 });

  // 5. Catat pengeluaran 22.000 di /transactions → saldo menjadi 78.000 (T-03)
  await page.goto("/transactions");
  await page.getByRole("button", { name: "Tambah transaksi" }).click();
  await page.getByLabel("Nominal (Rp)").fill("22000");
  await page.getByRole("combobox", { name: "Dompet" }).click();
  await page.getByRole("option", { name: "GoPay E2E" }).click();
  await page.getByLabel("Keterangan").fill("Kopi E2E");
  await page.getByRole("button", { name: "Simpan" }).click();

  await expect(page.getByText("Kopi E2E")).toBeVisible({ timeout: 10000 });

  // 6. Cek /dashboard menampilkan saldo 78.000 dan transaksi terbaru
  await page.goto("/dashboard");
  await expect(page.getByText(/78\.000/)).toBeVisible({ timeout: 10000 });
  await expect(page.getByText("Kopi E2E")).toBeVisible();
});
