"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Package, Wallet, ArrowRight, RotateCcw } from "lucide-react";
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

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">
          Welcome back{user ? `, ${user.name}` : ""}
        </h1>
        <p className="text-xs text-slate-500">
          Track your active orders, manage returns, and check your NextGen Wallet balance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/account/orders"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#F85606]"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Package className="h-4 w-4 text-[#F85606]" />
            Active Orders
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{activeOrders.length}</p>
        </Link>

        <Link
          href="/account/wallet"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#F85606]"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Wallet className="h-4 w-4 text-emerald-600" />
            Wallet Balance
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            BDT {(user?.wallet_balance ?? 0).toLocaleString()}
          </p>
        </Link>

        <Link
          href="/account/returns"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-[#F85606]"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <RotateCcw className="h-4 w-4 text-blue-600" />
            Return Requests
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{returnsCount}</p>
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Recent Orders</h2>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#F85606] hover:underline"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {orders.length === 0 ? (
          <p className="text-xs text-slate-500">You have not placed any orders yet.</p>
        ) : (
          <div className="space-y-2">
            {orders.slice(0, 3).map((o) => (
              <div
                key={o.order_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-xs"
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
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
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
