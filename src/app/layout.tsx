import type { Metadata } from "next";
import { Gabarito, Geist } from "next/font/google";
import { BRAND } from "@/content/keyboards";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin", "latin-ext"] });
const gabarito = Gabarito({ variable: "--font-gabarito", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: `${BRAND}: keyboards you can type on first`, template: `%s | ${BRAND}` },
  description: "Six mechanical keyboards in live 3D. Type on them, hear them and take them apart. A portfolio demo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${gabarito.variable} scroll-smooth antialiased motion-reduce:scroll-auto`}>
      <body className="bg-white text-ink">{children}</body>
    </html>
  );
}
