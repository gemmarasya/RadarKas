import { CreatorWatermark } from "@/components/layout/creator-watermark";

/**
 * Layout untuk halaman autentikasi (login, register).
 * Tidak ada navigasi — hanya memusatkan konten dan menampilkan watermark di bawah.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 bg-muted px-4 py-6">
      {children}
      <CreatorWatermark className="text-center" />
    </main>
  );
}
