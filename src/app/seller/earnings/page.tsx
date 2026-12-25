"use client";

import { useEffect, useState } from "react";
import { Wallet, ArrowUpRight } from "lucide-react";

interface EarningsData {
  grossRevenue: number;
  commissionRate: number;
  netEarnings: number;
  availableBalance: number;
  payouts: Array<{
    payout_id: number;
    amount: number;
    status: string;
    note: string | null;
    requested_at: string;
  }>;
}

export default function SellerEarningsPage() {
  const [data, setData] = useState<EarningsData | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/seller/earnings", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const requestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/seller/earnings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(amount), note }),
    });
    const d = await res.json();
    if (res.ok) {
      setAmount("");
      setNote("");
      setMsg("Payout request submitted!");
      load();
    } else {
      setMsg(d.error || "Failed to request payout.");
    }
  };

  if (!data) {
    return <div className="rounded-2xl bg-white p-8 text-xs text-slate-500">Loading earnings...</div>;
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Delivered Gross Sales</p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            BDT {data.grossRevenue.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">
            Net Earnings (after {Math.round(data.commissionRate * 100)}% fee)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-700">
            BDT {data.netEarnings.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl bg-slate-900 p-5 text-white shadow-sm">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Wallet className="h-4 w-4 text-[#F85606]" />
            Available for Payout
          </div>
          <p className="mt-1.5 text-2xl font-extrabold">
            BDT {data.availableBalance.toLocaleString()}
          </p>
        </div>
      </div>

      <form
        onSubmit={requestPayout}
        className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <ArrowUpRight className="h-4 w-4 text-[#F85606]" />
          Request Payout
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="number"
            required
            min={1}
            max={data.availableBalance}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount (BDT)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Bank / bKash account note"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={data.availableBalance <= 0}
            className="rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            Submit Payout Request
          </button>
        </div>
        {msg && <p className="text-xs font-medium text-emerald-700">{msg}</p>}
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Payout History</h2>
        {data.payouts.length === 0 ? (
          <p className="text-xs text-slate-500">No payout requests yet.</p>
        ) : (
          <div className="space-y-2">
            {data.payouts.map((p) => (
              <div
                key={p.payout_id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">
                    Payout #{p.payout_id} — BDT {p.amount.toLocaleString()}
                  </span>
                  <p className="text-[11px] text-slate-500">{p.note}</p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-slate-700">
                  {p.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
