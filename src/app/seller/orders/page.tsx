"use client";

import { useEffect, useState } from "react";
import { PackageCheck, Printer } from "lucide-react";

interface SellerOrder {
  order_id: number;
  order_date: string;
  order_status: string;
  shipping_address: string;
  user: { name: string; email: string };
  order_items: Array<{
    order_item_id: number;
    quantity: number;
    unit_price: number;
    variant_label: string | null;
    item_status: string;
    product: { product_name: string };
  }>;
}

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [tab, setTab] = useState("all");
  const [msg, setMsg] = useState("");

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

  const markPacked = async (orderId: number) => {
    setMsg("");
    const res = await fetch(`/api/seller/orders/${orderId}/pack`, { method: "PATCH" });
    const d = await res.json();
    if (res.ok) {
      setMsg(`Order #${orderId} items marked as Packed!`);
      load();
    } else {
      setMsg(d.error || "Failed to pack order.");
    }
  };

  const filtered = orders.filter((o) => {
    if (tab === "all") return true;
    return o.order_status.toLowerCase() === tab;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Orders & Item Fulfillment</h1>
          <p className="text-xs text-slate-500">
            Pack only your store&apos;s items without affecting other sellers in multi-vendor orders.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["all", "confirmed", "packed", "shipped", "delivered", "cancelled"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize ${
                tab === t ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700">
          {msg}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          No orders in this status.
        </div>
      ) : (
        filtered.map((o) => {
          const canPack =
            o.order_status === "Confirmed" &&
            o.order_items.some((oi) => oi.item_status === "Confirmed");
          return (
            <div key={o.order_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-sm font-bold text-slate-900">Order #{o.order_id}</span>
                  <span className="ml-2 text-xs text-slate-500">
                    • {o.user?.name} • {o.shipping_address}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                    {o.order_status}
                  </span>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Slip
                  </button>
                  {canPack && (
                    <button
                      onClick={() => markPacked(o.order_id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F85606] px-3 py-1 text-xs font-semibold text-white hover:bg-orange-600"
                    >
                      <PackageCheck className="h-3.5 w-3.5" />
                      Mark Packed
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-1.5">
                {o.order_items.map((oi) => (
                  <div
                    key={oi.order_item_id}
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{oi.product.product_name}</strong>
                      {oi.variant_label ? ` (${oi.variant_label})` : ""} × {oi.quantity}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-slate-500">Item: {oi.item_status}</span>
                      <span className="font-bold">
                        BDT {(oi.unit_price * oi.quantity).toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
