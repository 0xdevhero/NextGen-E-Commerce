"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DollarSign,
  Package,
  Users,
  Flag,
  RotateCcw,
  Store,
  ArrowRight,
} from "lucide-react";

interface OverviewData {
  metrics: {
    gmv: number;
    totalOrders: number;
    totalUsers: number;
    flaggedReviews: number;
    pendingReturns: number;
    openTickets: number;
  };
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  if (!data?.metrics) {
    return <div className="rounded-2xl bg-white p-8 text-xs text-slate-500">Loading command center...</div>;
  }

  const m = data.metrics;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">Admin Command Center</h1>
        <p className="text-xs text-slate-500">
          Platform-wide GMV, operations queue, and marketplace governance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <DollarSign className="h-4 w-4 text-emerald-600" />
            Total GMV
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            BDT {m.gmv.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Package className="h-4 w-4 text-blue-600" />
            Total Orders
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{m.totalOrders}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Users className="h-4 w-4 text-purple-600" />
            Registered Users
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{m.totalUsers}</p>
        </div>
      </div>

      {/* Action Queue */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Action Queue (Needs Attention)</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            href="/admin/reviews"
            className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-400"
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <Flag className="h-4 w-4" />
                Flagged Reviews
              </div>
              <p className="mt-1 text-xl font-extrabold text-amber-950">{m.flaggedReviews}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-amber-700" />
          </Link>

          <Link
            href="/admin/returns"
            className="flex items-center justify-between rounded-xl border border-orange-200 bg-orange-50 p-4 hover:border-orange-400"
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-orange-900">
                <RotateCcw className="h-4 w-4" />
                Pending Returns
              </div>
              <p className="mt-1 text-xl font-extrabold text-orange-950">{m.pendingReturns}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-orange-700" />
          </Link>

          <Link
            href="/admin/sellers"
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 hover:border-slate-400"
          >
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Store className="h-4 w-4" />
                Sellers & Payouts
              </div>
              <p className="mt-1 text-xs text-slate-500">Verify & settle payouts</p>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-600" />
          </Link>
        </div>
      </div>
    </div>
  );
}
