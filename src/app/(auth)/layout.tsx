/**
 * Layout untuk halaman autentikasi (login, register).
 * Tidak ada navigasi — hanya memusatkan konten.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted px-4">
      {children}
    </main>
  );
}
