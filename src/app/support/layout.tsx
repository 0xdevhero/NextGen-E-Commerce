"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox, ShieldCheck, UserCheck, Users } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/DashboardShell";
import { useApp } from "@/context/AppContext";

export default function SupportLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useApp();

  if (pathname === "/support/login") {
    return <>{children}</>;
  }

  const isLead = user?.role === "support_lead" || user?.role === "admin";

  const items: NavItem[] = [
    { href: "/support", label: "Unified Inbox", icon: <Inbox className="h-4 w-4" />, exact: true },
    { href: "/support/me", label: "My Stats & Log", icon: <UserCheck className="h-4 w-4" /> },
    ...(isLead
      ? [{ href: "/support/team", label: "Team & Approvals", icon: <Users className="h-4 w-4" /> }]
      : []),
  ];

  return (
    <DashboardShell
      title="Support Desk"
      subtitle={user ? `${user.name} (${user.role.replace("_", " ")})` : "Unified Helpdesk"}
      theme="dark"
      items={items}
      headerExtra={
        user?.role === "admin" ? (
          <Link
            href="/admin"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-emerald-400 hover:bg-slate-700"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            ← Back to Admin Console
          </Link>
        ) : undefined
      }
    >
      {children}
    </DashboardShell>
  );
}
