"use client";

import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  RotateCcw,
  MessageSquareWarning,
  Users,
  Store,
  TicketPercent,
  History,
  Headset,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";
import { useApp } from "@/context/AppContext";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useApp();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const items: NavItem[] = [
    { href: "/admin", label: "Command Center", icon: <LayoutDashboard className="h-4 w-4" />, exact: true },
    { href: "/admin/orders", label: "Orders", icon: <Package className="h-4 w-4" /> },
    { href: "/admin/returns", label: "Returns & Refunds", icon: <RotateCcw className="h-4 w-4" /> },
    { href: "/admin/reviews", label: "Review Moderation", icon: <MessageSquareWarning className="h-4 w-4" /> },
    { href: "/admin/users", label: "Users", icon: <Users className="h-4 w-4" /> },
    { href: "/admin/sellers", label: "Sellers & Payouts", icon: <Store className="h-4 w-4" /> },
    { href: "/admin/vouchers", label: "Vouchers", icon: <TicketPercent className="h-4 w-4" /> },
    { href: "/admin/audit-log", label: "Audit Log", icon: <History className="h-4 w-4" /> },
    { href: "/admin/support", label: "Support Oversight", icon: <Headset className="h-4 w-4" /> },
  ];

  return (
    <DashboardShell
      title="Admin Console"
      subtitle={user ? user.name : "Platform Operations"}
      theme="dark"
      items={items}
    >
      {children}
    </DashboardShell>
  );
}
