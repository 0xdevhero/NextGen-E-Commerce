"use client";

import {
  LayoutDashboard,
  Package,
  RotateCcw,
  Wallet,
  Heart,
  LifeBuoy,
  UserCircle,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";
import { useApp } from "@/context/AppContext";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const { user } = useApp();

  const items: NavItem[] = [
    { href: "/account", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" />, exact: true },
    { href: "/account/orders", label: "My Orders", icon: <Package className="h-4 w-4" /> },
    { href: "/account/returns", label: "Returns", icon: <RotateCcw className="h-4 w-4" /> },
    { href: "/account/wallet", label: "Wallet", icon: <Wallet className="h-4 w-4" /> },
    { href: "/account/wishlist", label: "Wishlist", icon: <Heart className="h-4 w-4" /> },
    { href: "/account/support", label: "Help & Support", icon: <LifeBuoy className="h-4 w-4" /> },
    { href: "/account/profile", label: "Profile & Address", icon: <UserCircle className="h-4 w-4" /> },
  ];

  return (
    <DashboardShell
      title="My Account"
      subtitle={user ? user.name : "Customer Dashboard"}
      items={items}
    >
      {children}
    </DashboardShell>
  );
}
