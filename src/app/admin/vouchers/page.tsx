"use client";

import { useEffect, useState } from "react";

interface VoucherRow {
  voucher_id: number;
  code: string;
  discount_type: string;
  discount_value: number;
  min_order_amount: number;
  max_uses: number;
  used_count: number;
  is_active: boolean;
}

export default function AdminVouchersPage() {
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState("PERCENT");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrder, setMinOrder] = useState("500");

  const load = async () => {
    const res = await fetch("/api/admin/vouchers", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setVouchers(d.vouchers || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_order_amount: Number(minOrder),
      }),
    });
    if (res.ok) {
      setCode("");
      load();
    }
  };

  const toggleActive = async (voucher_id: number, is_active: boolean) => {
    const res = await fetch("/api/admin/vouchers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voucher_id, is_active }),
    });
    if (res.ok) load();
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={createVoucher}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h1 className="text-lg font-extrabold text-slate-900">Vouchers & Campaigns</h1>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="CODE (e.g. SAVE20)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs uppercase"
          />
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          >
            <option value="PERCENT">PERCENT (%)</option>
            <option value="FIXED">FIXED (BDT)</option>
          </select>
          <input
            type="number"
            required
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            placeholder="Value"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="number"
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            placeholder="Min Order"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
          >
            Create Voucher
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {vouchers.map((v) => (
          <div
            key={v.voucher_id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-xs"
          >
            <div>
              <span className="font-extrabold text-slate-900">{v.code}</span>
              <span className="ml-2 text-slate-600">
                {v.discount_type === "PERCENT"
                  ? `${v.discount_value}% OFF`
                  : `BDT ${v.discount_value} OFF`}{" "}
                • Min BDT {v.min_order_amount} • Used {v.used_count}/{v.max_uses}
              </span>
            </div>
            <button
              onClick={() => toggleActive(v.voucher_id, !v.is_active)}
              className={`rounded-lg px-3 py-1 font-semibold text-white ${
                v.is_active ? "bg-emerald-600" : "bg-slate-400"
              }`}
            >
              {v.is_active ? "Active" : "Paused"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
