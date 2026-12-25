"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  Wallet,
  ArrowRight,
  RotateCcw,
  Heart,
  LifeBuoy,
  ShieldCheck,
  UserCircle,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface OrderSummary {
  order_id: number;
  order_date: string;
  total_amount: number;
  order_status: string;
}

export default function AccountOverviewPage() {
  const { user } = useApp();
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [returnsCount, setReturnsCount] = useState(0);

  useEffect(() => {
    fetch("/api/orders", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { orders: [] }))
      .then((d) => setOrders(d.orders || []));
    fetch("/api/returns", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { returns: [] }))
      .then((d) => setReturnsCount((d.returns || []).length));
  }, []);

  const activeOrders = orders.filter((o) =>
    ["Pending", "Confirmed", "Packed", "Shipped"].includes(o.order_status)
  );

  const statusPill = (status: string) => {
    if (status === "Delivered") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (status === "Cancelled") return "bg-red-50 text-red-700 border-red-200";
    return "bg-amber-50 text-amber-800 border-amber-200";
  };

  return (
    <div className="space-y-5">
      {/* Professional Account Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-emerald-900/15 bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-lg font-extrabold text-white shadow-inner">
              {user ? user.name.charAt(0).toUpperCase() : "U"}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">
                  {user ? user.name : "My Account"}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  Verified Member
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                {user?.email || "Manage orders, returns, wallet balance, and support tickets"}
              </p>
            </div>
          </div>

          <Link
            href="/account/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <UserCircle className="h-4 w-4" />
            Edit Profile
          </Link>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/account/orders"
          className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Orders</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-[#EA580C]">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">{activeOrders.length}</p>
          <p className="mt-1 text-[11px] font-semibold text-slate-400 group-hover:text-emerald-700">
            Track live shipments →
          </p>
        </Link>

        <Link
          href="/account/wallet"
          className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Wallet Balance</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">
            BDT {(user?.wallet_balance ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-slate-400 group-hover:text-emerald-700">
            View transaction ledger →
          </p>
        </Link>

        <Link
          href="/account/returns"
          className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Return Requests</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <RotateCcw className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-2xl font-extrabold text-slate-900">{returnsCount}</p>
          <p className="mt-1 text-[11px] font-semibold text-slate-400 group-hover:text-emerald-700">
            Check refund status →
          </p>
        </Link>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Link
          href="/account/wishlist"
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-emerald-300"
        >
          <span className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-800">
            <Heart className="h-4 w-4 text-rose-500" />
            Saved Wishlist Items
          </span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
        <Link
          href="/account/support"
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-emerald-300"
        >
          <span className="inline-flex items-center gap-2.5 text-xs font-bold text-slate-800">
            <LifeBuoy className="h-4 w-4 text-emerald-600" />
            Need Help? Open Support Ticket
          </span>
          <ArrowRight className="h-4 w-4 text-slate-400" />
        </Link>
      </div>

      {/* Recent Orders */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            View All Orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
            You have not placed any orders yet.
          </p>
        ) : (
          <div className="space-y-2">
            {orders.slice(0, 4).map((o) => (
              <div
                key={o.order_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">Order #{o.order_id}</span>
                  <span className="ml-2 text-slate-400">
                    {new Date(o.order_date).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900">
                    BDT {o.total_amount.toLocaleString()}
                  </span>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusPill(
                      o.order_status
                    )}`}
                  >
                    {o.order_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
