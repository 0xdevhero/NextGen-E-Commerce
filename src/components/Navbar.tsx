"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ShoppingCart,
  Package,
  Store,
  ShieldCheck,
  LogOut,
  Wallet,
  Heart,
  LifeBuoy,
  UserCircle,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Headset,
  ChevronDown,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { BrandLogo } from "@/components/BrandLogo";

interface NotificationRow {
  notification_id: number;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export function TopBrandBar() {
  const { user, logout, cartCount, sidebarOpen, toggleSidebar } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const userId = user?.user_id;
  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setNotifications(d.notifications ?? []);
        setUnreadCount(d.unreadCount ?? 0);
      })
      .catch(() => {});
  }, [userId, pathname]);

  const toggleBell = async () => {
    const next = !bellOpen;
    setBellOpen(next);
    if (next && unreadCount > 0) {
      await fetch("/api/notifications", { method: "PATCH" });
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    }
  };

  const isSupportStaff =
    user?.role === "support_agent" || user?.role === "support_lead";
  const isAdmin = user?.role === "admin";
  const isInternalStaff = isSupportStaff || isAdmin;
  const homeHref = isAdmin ? "/admin" : isSupportStaff ? "/support" : "/";

  return (
    <header className="glass-surface sticky top-0 z-40 border-b border-slate-200/80">
      <div className="flex h-15 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-xl border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-600"
            title={sidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
            aria-label={sidebarOpen ? "Hide Sidebar" : "Show Sidebar"}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>

          <BrandLogo href={homeHref} size="sm" showTagline />
        </div>

        <div className="flex items-center gap-2.5">
          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={toggleBell}
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                title="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F85606] px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
              {bellOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                  <p className="mb-2 text-xs font-bold text-slate-900">Notifications</p>
                  {notifications.length === 0 ? (
                    <p className="py-3 text-center text-xs text-slate-500">
                      No notifications yet.
                    </p>
                  ) : (
                    <div className="max-h-64 space-y-1.5 overflow-y-auto">
                      {notifications.slice(0, 8).map((n) => (
                        <Link
                          key={n.notification_id}
                          href={n.link || "/account/orders"}
                          onClick={() => setBellOpen(false)}
                          className="block rounded-xl bg-slate-50 p-2 text-xs hover:bg-orange-50"
                        >
                          <p className="font-semibold text-slate-800">{n.title}</p>
                          <p className="text-slate-500">{n.message}</p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {!isInternalStaff && (
            <Link
              href="/checkout"
              className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Checkout</span>
              {cartCount > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F85606] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 shadow-2xs transition hover:border-indigo-300 hover:bg-slate-50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                <span className="hidden text-xs font-semibold text-slate-700 sm:inline">
                  {user.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 z-50 mt-2 w-48 rounded-2xl border border-slate-200 bg-white/95 p-1.5 shadow-xl backdrop-blur-xl animate-fade-up">
                  <Link
                    href={homeHref === "/" ? "/account" : homeHref}
                    onClick={() => setUserMenuOpen(false)}
                    className="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    Dashboard
                  </Link>
                  {!isInternalStaff && (
                    <Link
                      href="/account/orders"
                      onClick={() => setUserMenuOpen(false)}
                      className="block rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      My Orders
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      const role = user.role;
                      setUserMenuOpen(false);
                      await logout();
                      if (role === "support_agent" || role === "support_lead")
                        router.push("/support/login");
                      else if (role === "admin") router.push("/admin/login");
                      else if (role === "seller") router.push("/seller/login");
                      else router.push("/login");
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function Navbar() {
  const { user, logout, cartCount, sidebarOpen, toggleSidebar } = useApp();
  const pathname = usePathname();
  const router = useRouter();

  // Dashboard portals render their own dedicated left sidebar via DashboardShell
  const isDashboardRoute =
    pathname.startsWith("/account") ||
    (pathname.startsWith("/seller") && pathname !== "/seller/login") ||
    (pathname.startsWith("/support") && pathname !== "/support/login") ||
    (pathname.startsWith("/admin") && pathname !== "/admin/login");

  if (isDashboardRoute || !sidebarOpen) {
    return null;
  }

  const isSupportStaff =
    user?.role === "support_agent" || user?.role === "support_lead";
  const isAdmin = user?.role === "admin";
  const isInternalStaff = isSupportStaff || isAdmin;

  const handleLogout = async () => {
    const role = user?.role;
    await logout();
    if (role === "support_agent" || role === "support_lead") router.push("/support/login");
    else if (role === "admin") router.push("/admin/login");
    else if (role === "seller") router.push("/seller/login");
    else router.push("/login");
  };

  const linkClass = (href: string) =>
    `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all duration-150 ${
      pathname === href
        ? "bg-indigo-600 text-white shadow-sm"
        : "text-slate-600 hover:bg-indigo-50/60 hover:text-indigo-700"
    }`;

  return (
    <aside className="glass-surface flex w-full shrink-0 flex-col justify-between border-b border-slate-200/80 p-4 lg:sticky lg:top-15 lg:h-[calc(100vh-3.75rem)] lg:w-60 lg:border-b-0 lg:border-r">
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </span>
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Hide Sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1">
          {!isInternalStaff && (
            <>
              <Link href="/" className={linkClass("/")}>
                <Store className="h-4 w-4" />
                Shop
              </Link>
              <Link href="/checkout" className={linkClass("/checkout")}>
                <ShoppingCart className="h-4 w-4" />
                <span>Checkout</span>
                {cartCount > 0 && (
                  <span className="ml-auto rounded-full bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-[#F85606]">
                    {cartCount}
                  </span>
                )}
              </Link>
            </>
          )}

          {user && !isInternalStaff && (
            <>
              <Link href="/account" className={linkClass("/account")}>
                <UserCircle className="h-4 w-4" />
                My Account
              </Link>
              <Link href="/account/orders" className={linkClass("/account/orders")}>
                <Package className="h-4 w-4" />
                Orders
              </Link>
              <Link href="/account/wishlist" className={linkClass("/account/wishlist")}>
                <Heart className="h-4 w-4" />
                Wishlist
              </Link>
              <Link href="/account/support" className={linkClass("/account/support")}>
                <LifeBuoy className="h-4 w-4" />
                Help & Tickets
              </Link>
            </>
          )}

          {user?.role === "seller" && (
            <Link href="/seller" className={linkClass("/seller")}>
              <Store className="h-4 w-4" />
              Seller Studio
            </Link>
          )}

          {isSupportStaff && (
            <Link href="/support" className={linkClass("/support")}>
              <Headset className="h-4 w-4" />
              Support Desk
            </Link>
          )}

          {isAdmin && (
            <Link href="/admin" className={linkClass("/admin")}>
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </Link>
          )}
        </nav>
      </div>

      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
        {user && user.role === "customer" && (
          <Link
            href="/account/wallet"
            className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-[#F85606]" />
              Wallet
            </span>
            <span>BDT {user.wallet_balance.toLocaleString()}</span>
          </Link>
        )}

        {user ? (
          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout ({user.name.split(" ")[0]})
          </button>
        ) : (
          <Link
            href="/login"
            className="block w-full rounded-xl bg-[#F85606] py-2 text-center text-xs font-semibold text-white hover:bg-orange-600"
          >
            Sign In
          </Link>
        )}
      </div>
    </aside>
  );
}
