"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Package,
  ShoppingBag,
  MessageSquare,
  Wallet,
  LifeBuoy,
  Settings,
  ExternalLink,
  User,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";
import { useApp } from "@/context/AppContext";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useApp();

  if (pathname === "/seller/login") {
    return <>{children}</>;
  }

  const items: NavItem[] = [
    { href: "/seller", label: "Analytics & Overview", icon: <BarChart3 className="h-4 w-4" />, exact: true },
    { href: "/seller/orders", label: "Orders & Fulfillment", icon: <ShoppingBag className="h-4 w-4" /> },
    { href: "/seller/products", label: "Products & Stock", icon: <Package className="h-4 w-4" /> },
    { href: "/seller/questions", label: "Customer Q&A", icon: <MessageSquare className="h-4 w-4" /> },
    { href: "/seller/earnings", label: "Earnings & Payouts", icon: <Wallet className="h-4 w-4" /> },
    { href: "/seller/support", label: "Seller Support", icon: <LifeBuoy className="h-4 w-4" /> },
    { href: "/seller/settings", label: "Shop Profile", icon: <Settings className="h-4 w-4" /> },
  ];

  const sellerId = user?.seller?.seller_id;

  return (
    <DashboardShell
      title={user?.seller?.shop_name || "Seller Studio"}
      subtitle={user ? `Owner: ${user.name}` : "Seller Dashboard"}
      items={items}
      headerExtra={
        <div className="flex flex-col gap-1.5">
          {sellerId && (
            <Link
              href={`/shop/${sellerId}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-50 px-2.5 py-1.5 text-[11px] font-bold text-[#F85606] hover:bg-orange-100"
            >
              <ExternalLink className="h-3 w-3" />
              View Public Profile
            </Link>
          )}
          <Link
            href="/account"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            <User className="h-3 w-3" />
            Switch to Buyer Account
          </Link>
        </div>
      }
    >
      {children}
    </DashboardShell>
  );
}
