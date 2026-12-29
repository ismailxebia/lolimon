import type { Metadata, Viewport } from "next";
import { Geist_Pixel, Jersey_10, Jersey_15, Pixelify_Sans } from "next/font/google";
import "./globals.css";

const display = Pixelify_Sans({ variable: "--font-display", subsets: ["latin"] });
const name = Jersey_15({ variable: "--font-name", weight: "400", subsets: ["latin"] });
/** huruf balon percakapan. */
const bicara = Geist_Pixel({ variable: "--font-bicara", subsets: ["latin"] });
const body = Jersey_10({ variable: "--font-body", weight: "400", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Lolimon: Duel di Candi Arga",
  description: "Prototype pertarungan monster 2D-HD dengan adegan sinematik.",
  // iPhone tidak punya tombol layar penuh; lewat "Tambah ke Layar Utama" game terbuka tanpa bilah Safari
  appleWebApp: { capable: true, title: "Lolimon", statusBarStyle: "black-translucent" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#07060c" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${display.variable} ${name.variable} ${body.variable} ${bicara.variable}`}>
      <body>{children}</body>
    </html>
  );
}
