"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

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
  const isDark = theme === "dark";

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(item.href + "/");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Sidebar */}
        <aside
          className={`w-full shrink-0 rounded-2xl border p-4 shadow-sm lg:w-64 lg:self-start ${
            isDark
              ? "border-slate-800 bg-slate-900 text-slate-100"
              : "border-slate-200 bg-white text-slate-900"
          }`}
        >
          <div className="mb-4 border-b border-current/10 pb-3">
            <h2 className="text-base font-extrabold tracking-tight">{title}</h2>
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
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#F85606] text-white"
                      : isDark
                        ? "text-slate-300 hover:bg-slate-800 hover:text-white"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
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

          {footerExtra && (
            <div className="mt-4 border-t border-current/10 pt-3">{footerExtra}</div>
          )}
        </aside>

        {/* Main Content */}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
