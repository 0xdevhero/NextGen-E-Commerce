"use client";

import { useEffect, useState } from "react";

interface SellerRow {
  seller_id: number;
  shop_name: string;
  city: string;
  commission_rate: number;
  is_verified: boolean;
  user: { name: string; email: string };
  _count: { products: number };
}

interface PayoutRow {
  payout_id: number;
  amount: number;
  status: string;
  note: string | null;
  seller: { shop_name: string };
}

export default function AdminSellersPage() {
  const [sellers, setSellers] = useState<SellerRow[]>([]);
  const [payouts, setPayouts] = useState<PayoutRow[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/sellers", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setSellers(d.sellers || []);
      setPayouts(d.payouts || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const updateSeller = async (seller_id: number, patch: Record<string, unknown>) => {
    const res = await fetch("/api/admin/sellers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ seller_id, ...patch }),
    });
    if (res.ok) load();
  };

  const updatePayout = async (payout_id: number, status: "PAID" | "REJECTED") => {
    const res = await fetch("/api/admin/sellers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payout_id, status }),
    });
    if (res.ok) load();
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="mb-3 text-lg font-extrabold text-slate-900">Sellers & Commission</h1>
        <div className="space-y-2.5">
          {sellers.map((s) => (
            <div
              key={s.seller_id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5 text-xs"
            >
              <div>
                <p className="font-bold text-slate-900">
                  {s.shop_name} ({s.city}) • {s._count.products} products
                </p>
                <p className="text-[11px] text-slate-500">
                  Owner: {s.user.name} ({s.user.email})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1">
                  <span className="text-slate-500">Fee %</span>
                  <input
                    type="number"
                    defaultValue={Math.round(s.commission_rate * 100)}
                    min={0}
                    max={50}
                    onBlur={(e) =>
                      updateSeller(s.seller_id, {
                        commission_rate: Number(e.target.value) / 100,
                      })
                    }
                    className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                  />
                </label>
                <button
                  onClick={() => updateSeller(s.seller_id, { is_verified: !s.is_verified })}
                  className={`rounded-lg px-3 py-1.5 font-semibold text-white ${
                    s.is_verified ? "bg-emerald-600" : "bg-amber-600"
                  }`}
                >
                  {s.is_verified ? "Verified" : "Verify Shop"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Seller Payout Requests</h2>
        {payouts.length === 0 ? (
          <p className="text-xs text-slate-500">No payout requests yet.</p>
        ) : (
          <div className="space-y-2">
            {payouts.map((p) => (
              <div
                key={p.payout_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs"
              >
                <div>
                  <span className="font-bold">
                    {p.seller.shop_name} — BDT {p.amount.toLocaleString()}
                  </span>
                  <p className="text-[11px] text-slate-500">{p.note}</p>
                </div>
                {p.status === "PENDING" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => updatePayout(p.payout_id, "PAID")}
                      className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white"
                    >
                      Mark Paid
                    </button>
                    <button
                      onClick={() => updatePayout(p.payout_id, "REJECTED")}
                      className="rounded-lg bg-red-600 px-3 py-1 font-semibold text-white"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-bold">{p.status}</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
