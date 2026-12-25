import type { Metadata } from "next";
import Link from "next/link";
import { Rubik, Nunito_Sans } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { Navbar, TopBrandBar } from "@/components/Navbar";
import { BrandLogo } from "@/components/BrandLogo";

const rubik = Rubik({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-heading",
});

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "NextGen E-Commerce | Optimized Marketplace",
  description:
    "CSE346.17 ISD Lab Project — Verified Reviews, Clean UI, Smart Fuzzy Search, Atomic Inventory & Transparent Return Tracking.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${rubik.variable} ${nunitoSans.variable}`}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AppProvider>
          <div className="flex min-h-screen flex-col">
            <TopBrandBar />
            <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
              <Navbar />
              <div className="flex min-w-0 flex-1 flex-col">
                <main className="flex-1">{children}</main>
                <footer className="mt-10 border-t border-slate-200 bg-white">
                  <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 text-xs text-slate-600 sm:grid-cols-3 sm:px-6">
                    <div className="space-y-2">
                      <BrandLogo size="sm" showTagline />
                      <p className="text-slate-500">
                        Verified-purchase reviews, atomic flash-sale inventory, and transparent
                        wallet refunds.
                      </p>
                    </div>
                    <div>
                      <p className="mb-2 font-bold uppercase tracking-wider text-slate-900">
                        Customer Care
                      </p>
                      <ul className="space-y-1.5">
                        <li>
                          <Link href="/account/orders" className="hover:text-emerald-700">
                            Track My Order
                          </Link>
                        </li>
                        <li>
                          <Link href="/account/returns" className="hover:text-emerald-700">
                            7-Day Return &amp; Refund Policy
                          </Link>
                        </li>
                        <li>
                          <Link href="/account/support" className="hover:text-emerald-700">
                            Help &amp; Support Center
                          </Link>
                        </li>
                      </ul>
                    </div>
                    <div>
                      <p className="mb-2 font-bold uppercase tracking-wider text-slate-900">
                        Academic Project
                      </p>
                      <p className="text-slate-500">
                        CSE346.17 ISD &amp; SE Lab — Southeast University
                      </p>
                      <p className="mt-1 text-slate-400">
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
