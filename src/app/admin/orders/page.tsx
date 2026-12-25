"use client";

import { useEffect, useState } from "react";

interface AdminOrder {
  order_id: number;
  order_date: string;
  total_amount: number;
  order_status: string;
  shipping_address: string;
  user: { name: string; email: string };
}

const STATUSES = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled"];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [filter, setFilter] = useState("ALL");

  const load = async () => {
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setOrders(d.orders || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (orderId: number, order_status: string) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_status }),
    });
    if (res.ok) load();
  };

  const visible = filter === "ALL" ? orders : orders.filter((o) => o.order_status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">All Platform Orders</h1>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
        >
          <option value="ALL">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2.5">
        {visible.map((o) => (
          <div
            key={o.order_id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-xs"
          >
            <div>
              <p className="font-bold text-slate-900">
                Order #{o.order_id} — BDT {o.total_amount.toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500">
                {o.user?.name} ({o.user?.email}) • {o.shipping_address}
              </p>
            </div>
            <select
              value={o.order_status}
              onChange={(e) => updateStatus(o.order_id, e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
