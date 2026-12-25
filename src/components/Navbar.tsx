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
  Menu,
  X,
  Headset,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface NotificationRow {
  notification_id: number;
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export function Navbar() {
  const { user, logout, cartCount } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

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

  // Dashboard portals render their own dedicated left sidebar via DashboardShell
  const isDashboardRoute =
    pathname.startsWith("/account") ||
    (pathname.startsWith("/seller") && pathname !== "/seller/login") ||
    (pathname.startsWith("/support") && pathname !== "/support/login") ||
    (pathname.startsWith("/admin") && pathname !== "/admin/login");

  if (isDashboardRoute) {
    return null;
  }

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

  const handleLogout = async () => {
    const role = user?.role;
    await logout();
    if (role === "support_agent" || role === "support_lead") router.push("/support/login");
    else if (role === "admin") router.push("/admin/login");
    else if (role === "seller") router.push("/seller/login");
    else router.push("/login");
  };

  const linkClass = (href: string) =>
    `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
      pathname === href
        ? "bg-[#F85606] text-white"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div className="space-y-4">
        <Link href={isAdmin ? "/admin" : isSupportStaff ? "/support" : "/"} className="flex items-center gap-2 px-1">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F85606] text-sm font-bold text-white">
            N
          </span>
          <div>
            <span className="block text-sm font-extrabold tracking-tight text-slate-900">
              NextGen
            </span>
            <span className="block text-[10px] text-slate-400">E-Commerce</span>
          </div>
        </Link>

        <nav className="space-y-1">
          {!isInternalStaff && (
            <>
              <Link href="/" className={linkClass("/")} onClick={() => setMobileOpen(false)}>
                <Store className="h-4 w-4" />
                Shop
              </Link>
              <Link href="/checkout" className={linkClass("/checkout")} onClick={() => setMobileOpen(false)}>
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
              <Link href="/account" className={linkClass("/account")} onClick={() => setMobileOpen(false)}>
                <UserCircle className="h-4 w-4" />
                My Account
              </Link>
              <Link href="/account/orders" className={linkClass("/account/orders")} onClick={() => setMobileOpen(false)}>
                <Package className="h-4 w-4" />
                Orders
              </Link>
              <Link href="/account/wishlist" className={linkClass("/account/wishlist")} onClick={() => setMobileOpen(false)}>
                <Heart className="h-4 w-4" />
                Wishlist
              </Link>
              <Link href="/account/support" className={linkClass("/account/support")} onClick={() => setMobileOpen(false)}>
                <LifeBuoy className="h-4 w-4" />
                Help & Tickets
              </Link>
            </>
          )}

          {user?.role === "seller" && (
            <Link href="/seller" className={linkClass("/seller")} onClick={() => setMobileOpen(false)}>
              <Store className="h-4 w-4" />
              Seller Studio
            </Link>
          )}

          {(isSupportStaff || isAdmin) && (
            <Link href="/support" className={linkClass("/support")} onClick={() => setMobileOpen(false)}>
              <Headset className="h-4 w-4" />
              Support Desk
            </Link>
          )}

          {isAdmin && (
            <Link href="/admin" className={linkClass("/admin")} onClick={() => setMobileOpen(false)}>
              <ShieldCheck className="h-4 w-4" />
              Admin Console
            </Link>
          )}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-3">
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

        {user && (
          <div className="relative">
            <button
              type="button"
              onClick={toggleBell}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <span className="inline-flex items-center gap-1.5">
                <Bell className="h-3.5 w-3.5" />
                Notifications
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#F85606] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            {bellOpen && (
              <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                {notifications.length === 0 ? (
                  <p className="p-2 text-[11px] text-slate-500">No notifications yet.</p>
                ) : (
                  <div className="space-y-1">
                    {notifications.slice(0, 5).map((n) => (
                      <Link
                        key={n.notification_id}
                        href={n.link || "/account/orders"}
                        onClick={() => setBellOpen(false)}
                        className="block rounded-lg bg-slate-50 p-2 text-[11px] hover:bg-orange-50"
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
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F85606] text-xs font-bold text-white">
            N
          </span>
          <span className="text-sm font-bold text-slate-900">NextGen</span>
        </Link>
        <div className="flex items-center gap-2">
          {!isInternalStaff && (
            <Link href="/checkout" className="relative rounded-lg border border-slate-200 p-2">
              <ShoppingCart className="h-4 w-4 text-slate-700" />
              {cartCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F85606] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg border border-slate-200 p-2 text-slate-700"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="border-b border-slate-200 bg-white p-4 lg:hidden">{navContent}</div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white lg:p-4">
        {navContent}
      </aside>
    </>
  );
}
