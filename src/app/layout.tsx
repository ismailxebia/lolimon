import type { Metadata, Viewport } from "next";
import { Geist_Pixel } from "next/font/google";
import "./globals.css";

/** satu-satunya huruf di seluruh game. */
const huruf = Geist_Pixel({ variable: "--huruf", subsets: ["latin"], fallback: ["monospace"] });

export const metadata: Metadata = {
  title: "Lolimon: Duel di Candi Arga",
  description: "Prototype pertarungan monster 2D-HD dengan adegan sinematik.",
  // iPhone tidak punya tombol layar penuh; lewat "Tambah ke Layar Utama" game terbuka tanpa bilah Safari
  appleWebApp: { capable: true, title: "Lolimon", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#07060c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={huruf.variable}>
      <body>{children}</body>
    </html>
  );
}
