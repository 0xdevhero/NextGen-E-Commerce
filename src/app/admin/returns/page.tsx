"use client";

import { useEffect, useState } from "react";

interface AdminReturn {
  return_id: number;
  reason: string;
  return_status: string;
  refund_amount: number;
  user: { name: string; email: string };
  order_item: {
    product: { product_name: string };
    order: { order_id: number };
  };
}

const RETURN_STATUSES = [
  "Request Submitted",
  "Under Review",
  "Approved",
  "Return in Progress",
  "Refund Processing",
  "Completed",
  "Rejected",
];

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<AdminReturn[]>([]);

  const load = async () => {
    const res = await fetch("/api/returns", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setReturns(d.returns || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateReturn = async (returnId: number, return_status: string) => {
    const res = await fetch(`/api/admin/returns/${returnId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ return_status }),
    });
    if (res.ok) load();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">Returns & Wallet Refunds</h1>
        <p className="text-xs text-slate-500">
          Setting status to Completed credits the customer&apos;s wallet once (idempotent).
        </p>
      </div>

      {returns.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500">No returns found.</div>
      ) : (
        returns.map((r) => (
          <div
            key={r.return_id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-xs"
          >
            <div>
              <p className="font-bold text-slate-900">
                Return #{r.return_id} — {r.order_item.product.product_name} (BDT{" "}
                {r.refund_amount.toLocaleString()})
              </p>
              <p className="text-[11px] text-slate-500">
                {r.user.name} ({r.user.email}) • Order #{r.order_item.order.order_id} • {r.reason}
              </p>
            </div>
            <select
              value={r.return_status}
              onChange={(e) => updateReturn(r.return_id, e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold"
            >
              {RETURN_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        ))
      )}
    </div>
  );
}
