import { test, expect } from "@playwright/test";

/**
 * Placeholder E2E — akan diisi di Tahap 2+.
 * Memastikan konfigurasi Playwright berjalan.
 */
test("halaman login dapat diakses", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveTitle(/RadarKas/);
});
