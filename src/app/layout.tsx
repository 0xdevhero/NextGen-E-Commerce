import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { Navbar, TopBrandBar } from "@/components/Navbar";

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
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AppProvider>
          <div className="flex min-h-screen flex-col">
            <TopBrandBar />
            <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
              <Navbar />
              <div className="flex min-w-0 flex-1 flex-col">
                <main className="flex-1">{children}</main>
                <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
                  NextGen E-Commerce — Verified Reviews • Atomic Inventory • Transparent Refunds
                </footer>
              </div>
            </div>
          </div>
        </AppProvider>
      </body>
    </html>
  );
}
