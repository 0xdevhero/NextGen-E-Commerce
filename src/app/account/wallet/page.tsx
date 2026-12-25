"use client";

import { useEffect, useState } from "react";
import { Wallet, ArrowDownLeft, ArrowUpRight } from "lucide-react";

interface WalletData {
  wallet_balance: number;
  transactions: Array<{
    txn_id: number;
    type: string;
    amount: number;
    description: string;
    created_at: string;
  }>;
}

export default function AccountWalletPage() {
  const [data, setData] = useState<WalletData | null>(null);

  useEffect(() => {
    fetch("/api/wallet", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  if (!data) {
    return <div className="rounded-2xl bg-white p-8 text-xs text-slate-500">Loading wallet...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 p-6 text-white shadow-sm">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <Wallet className="h-4 w-4 text-[#F85606]" />
          Available NextGen Wallet Balance
        </div>
        <p className="mt-2 text-3xl font-extrabold">BDT {data.wallet_balance.toLocaleString()}</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Transaction Ledger</h2>
        {data.transactions.length === 0 ? (
          <p className="text-xs text-slate-500">No wallet transactions yet.</p>
        ) : (
          <div className="space-y-2">
            {data.transactions.map((t) => (
              <div
                key={t.txn_id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  {t.type === "CREDIT" ? (
                    <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4 text-red-600" />
                  )}
                  <div>
                    <p className="font-semibold text-slate-900">{t.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {new Date(t.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-bold ${
                    t.type === "CREDIT" ? "text-emerald-700" : "text-red-700"
                  }`}
                >
                  {t.type === "CREDIT" ? "+" : "-"} BDT {t.amount.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
