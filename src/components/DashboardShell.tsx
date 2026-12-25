"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React from "react";
import { LogOut, PanelLeftClose, Store } from "lucide-react";
import { useApp } from "@/context/AppContext";

export interface NavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  exact?: boolean;
}

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  theme?: "light" | "dark";
  items: NavItem[];
  headerExtra?: React.ReactNode;
  footerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  theme = "light",
  items,
  headerExtra,
  footerExtra,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, sidebarOpen, toggleSidebar } = useApp();
  const isDark = theme === "dark";

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(item.href + "/");
  };

  const handleLogout = async () => {
    const role = user?.role;
    await logout();
    if (role === "support_agent" || role === "support_lead") router.push("/support/login");
    else if (role === "admin") router.push("/admin/login");
    else if (role === "seller") router.push("/seller/login");
    else router.push("/login");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        {sidebarOpen && (
          <aside
            className={`flex w-full shrink-0 flex-col justify-between rounded-2xl border p-4 shadow-sm lg:sticky lg:top-20 lg:min-h-[calc(100vh-7rem)] lg:w-64 lg:self-start ${
              isDark
                ? "border-stone-800 bg-stone-950 text-stone-100"
                : "glass-surface border-stone-200/80 text-stone-900"
            }`}
          >
            <div>
              <div className="mb-4 border-b border-current/10 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold tracking-tight">{title}</h2>
                  <div className="flex items-center gap-1">
                    {!isDark && (
                      <Link
                        href="/"
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-200"
                        title="Back to Storefront"
                      >
                        <Store className="h-3 w-3" />
                        Shop
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={toggleSidebar}
                      className={`rounded-lg p-1 text-xs ${
                        isDark ? "text-slate-400 hover:bg-slate-800" : "text-slate-400 hover:bg-slate-100"
                      }`}
                      title="Hide Sidebar"
                    >
                      <PanelLeftClose className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {subtitle && (
                  <p className={`mt-0.5 text-xs ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    {subtitle}
                  </p>
                )}
                {headerExtra && <div className="mt-2.5">{headerExtra}</div>}
              </div>

              <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
                {items.map((item) => {
                  const active = isActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all duration-150 ${
                        active
                          ? isDark
                            ? "bg-amber-700 text-white shadow-sm"
                            : "bg-stone-900 text-white shadow-sm"
                          : isDark
                            ? "text-stone-300 hover:bg-stone-800 hover:text-white"
                            : "text-stone-600 hover:bg-stone-100 hover:text-stone-950"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {item.icon}
                        <span>{item.label}</span>
                      </span>
                      {item.badge !== undefined && item.badge !== 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-white/20 text-white"
                              : isDark
                                ? "bg-slate-800 text-slate-200"
                                : "bg-orange-100 text-[#F85606]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="mt-4 space-y-2 border-t border-current/10 pt-3">
              {footerExtra}
              {user && (
                <button
                  onClick={handleLogout}
                  className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    isDark
                      ? "bg-slate-800 text-red-300 hover:bg-red-950/60 hover:text-red-200"
                      : "bg-red-50 text-red-600 hover:bg-red-100"
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Logout
                </button>
              )}
            </div>
          </aside>
        )}

        {/* Main Content */}
        <div className="min-w-0 flex-1 animate-fade-up">{children}</div>
      </div>
    </div>
  );
}
