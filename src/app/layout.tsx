import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";
import { Navbar } from "@/components/Navbar";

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
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <AppProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
            NextGen E-Commerce (CSE346.17 ISD Lab) — Southeast University • Verified Reviews • Atomic
            Inventory • Transparent Refunds
          </footer>
        </AppProvider>
      </body>
    </html>
  );
}
