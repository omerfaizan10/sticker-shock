import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import Nav from "./nav";
import "./globals.css";

const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-plex-sans", display: "swap" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Sticker Shock: hospital negotiated prices near Newark",
  description:
    "Negotiated prices for the 70 CMS shoppable services at hospitals in northern New Jersey and New York City, parsed from their price transparency files, with a data-quality reconciliation.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <Nav />
        <main className="wrap">{children}</main>
        <footer>
          <div className="wrap">
            Prices are what hospitals published in their machine-readable files under 45 CFR 180.50. They are
            negotiated rates, not what a patient will owe. Every number on this site is rebuilt by{" "}
            <span className="num">make all</span> in the repository.
          </div>
        </footer>
      </body>
    </html>
  );
}
