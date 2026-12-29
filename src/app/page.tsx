import { redirect } from "next/navigation";

/**
 * Halaman root: langsung arahkan ke dashboard (atau login jika belum masuk).
 * Redirect sesungguhnya akan ditangani middleware setelah auth selesai.
 */
export default function RootPage() {
  redirect("/dashboard");
}
