import type { Metadata } from "next";
import Link from "next/link";
import { Cormorant, Montserrat } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { Navbar, TopBrandBar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";

const cormorant = Cormorant({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-heading",
});

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "NextGen E-Commerce | Curated Marketplace",
  description:
    "CSE346.17 ISD Lab Project — Verified Reviews, Liquid Glass UI, Smart Fuzzy Search, Atomic Inventory & Transparent Return Tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${montserrat.variable}`}>
      <body className="min-h-screen bg-[#FAFAF9] text-[#0C0A09] antialiased">
        <AppProvider>
          <div className="flex min-h-screen flex-col">
            <TopBrandBar />
            <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
              <Navbar />
              <div className="flex min-w-0 flex-1 flex-col">
                <main className="flex-1">{children}</main>
                <footer className="mt-14 border-t border-stone-200/80 bg-white/80 backdrop-blur-md">
                  <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 text-xs text-stone-600 sm:grid-cols-3 sm:px-6">
                    <div className="space-y-2.5">
                      <BrandLogo size="sm" showTagline />
                      <p className="leading-relaxed text-stone-500">
                        Curated multi-vendor marketplace with verified-purchase reviews, atomic
                        inventory locking, and transparent wallet refunds.
                      </p>
                    </div>
                    <div>
                      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-widest text-stone-900">
                        Customer Care
                      </p>
                      <ul className="space-y-2">
                        <li>
                          <Link href="/account/orders" className="hover:text-stone-900 hover:underline">
                            Track My Order
                          </Link>
                        </li>
                        <li>
                          <Link href="/account/returns" className="hover:text-stone-900 hover:underline">
                            7-Day Return &amp; Refund Policy
                          </Link>
                        </li>
                        <li>
                          <Link href="/account/support" className="hover:text-stone-900 hover:underline">
                            Help &amp; Support Center
                          </Link>
                        </li>
                      </ul>
                    </div>
                    <div>
                      <p className="mb-2.5 text-[11px] font-bold uppercase tracking-widest text-stone-900">
                        NextGen Platform
                      </p>
                      <p className="text-stone-500">
                        CSE346.17 ISD &amp; SE Lab — Southeast University
                      </p>
                      <p className="mt-1.5 text-stone-400">
                        © {new Date().getFullYear()} NextGen E-Commerce
                      </p>
                    </div>
                  </div>
                </footer>
              </div>
            </div>
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
