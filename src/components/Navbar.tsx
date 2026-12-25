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
  Radio,
  Heart,
  LifeBuoy,
  UserCircle,
  Bell,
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
  const { user, logout, cartCount, sseConnected } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [bellOpen, setBellOpen] = useState(false);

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

  const handleLogout = async () => {
    const role = user?.role;
    await logout();
    if (role === "support_agent" || role === "support_lead") router.push("/support/login");
    else if (role === "admin") router.push("/admin/login");
    else if (role === "seller") router.push("/seller/login");
    else router.push("/login");
  };

  const linkClass = (href: string) =>
    `px-2.5 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      pathname === href
        ? "bg-orange-50 text-[#F85606]"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F85606] text-sm font-bold text-white">
              N
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              NextGen <span className="hidden font-normal text-slate-500 sm:inline">E-Commerce</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 lg:flex">
            {!isInternalStaff && (
              <Link href="/" className={linkClass("/")}>
                Shop
              </Link>
            )}
            {user && !isInternalStaff && (
              <>
                <Link href="/account" className={linkClass("/account")}>
                  <span className="inline-flex items-center gap-1.5">
                    <UserCircle className="h-4 w-4" />
                    My Account
                  </span>
                </Link>
                <Link href="/account/orders" className={linkClass("/account/orders")}>
                  <span className="inline-flex items-center gap-1.5">
                    <Package className="h-4 w-4" />
                    Orders
                  </span>
                </Link>
                <Link href="/account/wishlist" className={linkClass("/account/wishlist")}>
                  <span className="inline-flex items-center gap-1.5">
                    <Heart className="h-4 w-4" />
                    Wishlist
                  </span>
                </Link>
                <Link href="/account/support" className={linkClass("/account/support")}>
                  <span className="inline-flex items-center gap-1.5">
                    <LifeBuoy className="h-4 w-4" />
                    Help
                  </span>
                </Link>
              </>
            )}
            {user?.role === "seller" && (
              <Link href="/seller" className={linkClass("/seller")}>
                <span className="inline-flex items-center gap-1.5">
                  <Store className="h-4 w-4" />
                  Seller Studio
                </span>
              </Link>
            )}
            {(user?.role === "support_agent" ||
              user?.role === "support_lead" ||
              user?.role === "admin") && (
              <Link href="/support" className={linkClass("/support")}>
                <span className="inline-flex items-center gap-1.5">
                  <LifeBuoy className="h-4 w-4" />
                  Support Desk
                </span>
              </Link>
            )}
            {user?.role === "admin" && (
              <Link href="/admin" className={linkClass("/admin")}>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4" />
                  Admin Console
                </span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            title="Real-Time SSE Stock Sync"
            className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${
              sseConnected
                ? "bg-emerald-50 text-emerald-700"
                : "bg-slate-100 text-slate-500"
            }`}
          >
            <Radio className="h-3 w-3" />
            {sseConnected ? "Live Sync" : "Connecting"}
          </span>

          {user && (
            <div className="relative">
              <button
                type="button"
                onClick={toggleBell}
                className="relative rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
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
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                  <p className="border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                    Notifications
                  </p>
                  <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-400">
                        No notifications yet
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <Link
                          key={n.notification_id}
                          href={n.link || "/orders"}
                          onClick={() => setBellOpen(false)}
                          className="block rounded-xl bg-slate-50 p-2.5 text-xs hover:bg-orange-50"
                        >
                          <p className="font-semibold text-slate-900">{n.title}</p>
                          <p className="mt-0.5 text-slate-600">{n.message}</p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {user && user.role === "customer" && (
            <Link
              href="/account/wallet"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:inline-flex"
              title="Refund Wallet Balance"
            >
              <Wallet className="h-3.5 w-3.5 text-[#F85606]" />
              BDT {user.wallet_balance.toLocaleString()}
            </Link>
          )}

          {!isInternalStaff && (
            <Link
              href="/checkout"
              className="relative inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="hidden sm:inline">Checkout</span>
              {cartCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F85606] px-1.5 text-xs font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-2">
              {isInternalStaff ? (
                <Link
                  href={isAdmin ? "/admin" : "/support/me"}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <UserCircle className="h-4 w-4 text-slate-500" />
                  <span className="hidden sm:inline max-w-28 truncate">{user.name}</span>
                </Link>
              ) : (
                <Link
                  href="/account/profile"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  title="Edit Profile & Password"
                >
                  <UserCircle className="h-4 w-4 text-slate-500" />
                  <span className="hidden sm:inline max-w-28 truncate">{user.name}</span>
                </Link>
              )}
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                title="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Logout</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-[#F85606] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-orange-600"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>

      {/* Mobile & tablet quick nav */}
      {user && (
        <div className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden">
          {!isInternalStaff && (
            <>
              <Link href="/" className={linkClass("/")}>
                Shop
              </Link>
              <Link href="/account" className={linkClass("/account")}>
                Account
              </Link>
              <Link href="/account/orders" className={linkClass("/account/orders")}>
                Orders
              </Link>
              <Link href="/account/wishlist" className={linkClass("/account/wishlist")}>
                Wishlist
              </Link>
              <Link href="/account/support" className={linkClass("/account/support")}>
                Help
              </Link>
            </>
          )}
          {user.role === "seller" && (
            <Link href="/seller" className={linkClass("/seller")}>
              Seller Studio
            </Link>
          )}
          {(user.role === "support_agent" ||
            user.role === "support_lead" ||
            user.role === "admin") && (
            <Link href="/support" className={linkClass("/support")}>
              Support Desk
            </Link>
          )}
          {user.role === "admin" && (
            <Link href="/admin" className={linkClass("/admin")}>
              Admin Console
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
