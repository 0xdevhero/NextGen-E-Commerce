"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";

interface ReturnItem {
  return_id: number;
  reason: string;
  return_status: string;
  refund_amount: number;
  request_date: string;
  order_item: {
    quantity: number;
    product: { product_name: string };
    order: { order_id: number };
  };
  history: Array<{ history_id: number; status: string; note: string | null; changed_at: string }>;
}

export default function AccountReturnsPage() {
  const [returns, setReturns] = useState<ReturnItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/returns", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { returns: [] }))
      .then((d) => setReturns(d.returns || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="inline-flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <RotateCcw className="h-5 w-5 text-[#F85606]" />
          My Returns & Refunds
        </h1>
        <p className="text-xs text-slate-500">
          Track return status and automatic NextGen Wallet refunds.
        </p>
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-xs text-slate-500">Loading returns...</div>
      ) : returns.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          No return requests found. You can request a return from any Delivered order.
        </div>
      ) : (
        returns.map((r) => (
          <div key={r.return_id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Return #{r.return_id} — {r.order_item.product.product_name} (×{r.order_item.quantity})
                </p>
                <p className="text-xs text-slate-500">
                  Order #{r.order_item.order.order_id} • Reason: {r.reason}
                </p>
              </div>
              <div className="text-right">
                <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#F85606]">
                  {r.return_status}
                </span>
                <p className="mt-1 text-xs font-bold text-emerald-700">
                  Refund: BDT {r.refund_amount.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
              {r.history.map((h) => (
                <div key={h.history_id} className="flex justify-between text-[11px] text-slate-600">
                  <span>
                    <strong>{h.status}</strong> {h.note ? `— ${h.note}` : ""}
                  </span>
                  <span className="text-slate-400">{new Date(h.changed_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
