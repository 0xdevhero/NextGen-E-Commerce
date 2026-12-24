"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ShieldCheck, Zap, Flag, RotateCcw, Package, LifeBuoy, Users, Tag } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface AdminOrder {
  order_id: number;
  order_date: string;
  total_amount: number;
  order_status: string;
  user: { name: string; email: string };
}

interface FlaggedReview {
  review_id: number;
  rating: number;
  comment: string;
  flag_reason: string | null;
  moderation_status: string;
  user: { name: string; email: string };
  product: { product_name: string };
}

interface AdminReturn {
  return_id: number;
  return_status: string;
  refund_amount: number;
  reason: string;
  user: { name: string; email: string };
  order_item: { product: { product_name: string } };
}

interface AdminTicket {
  ticket_id: number;
  order_id: number | null;
  subject: string;
  message: string;
  status: string;
  admin_reply: string | null;
  user: { name: string; email: string; role: string };
}

interface AdminUserRow {
  user_id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  wallet_balance: number;
  seller: { shop_name: string } | null;
}

interface OverviewStats {
  totalRevenue: number;
  totalOrders: number;
  productCount: number;
  pendingReturns: number;
  openTickets: number;
}

interface RaceSimulationResult {
  productName: string;
  initialStock: number;
  concurrentRequests: number;
  succeeded: number;
  rejected: number;
  finalStock: number;
  results: Array<{
    session: number;
    status: "SUCCESS" | "REJECTED";
    orderId: number | null;
    message: string;
  }>;
}

const ORDER_STATUSES = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled"];
const RETURN_STATUSES = [
  "Request Submitted",
  "Under Review",
  "Approved",
  "Return in Progress",
  "Refund Processing",
  "Completed",
  "Rejected",
];
const TICKET_STATUSES = ["Open", "In Progress", "Resolved"];

interface VoucherRow {
  voucher_id: number;
  code: string;
  discount_type: string;
  discount_value: number;
  min_order_amount: number;
  used_count: number;
  max_uses: number;
  is_active: boolean;
}

export default function AdminPage() {
  const { user } = useApp();
  const [tab, setTab] = useState<
    "race" | "orders" | "vouchers" | "reviews" | "returns" | "support" | "users"
  >("race");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [vouchers, setVouchers] = useState<VoucherRow[]>([]);
  const [newVoucher, setNewVoucher] = useState({
    code: "",
    discount_type: "PERCENT",
    discount_value: "10",
    min_order_amount: "500",
  });
  const [reviews, setReviews] = useState<FlaggedReview[]>([]);
  const [returns, setReturns] = useState<AdminReturn[]>([]);
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<number, string>>({});
  const [simResult, setSimResult] = useState<RaceSimulationResult | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const loadAll = useCallback(async () => {
    const [oRes, rRes, retRes, tRes, ovRes, vRes] = await Promise.all([
      fetch("/api/orders", { cache: "no-store" }),
      fetch("/api/admin/reviews", { cache: "no-store" }),
      fetch("/api/returns", { cache: "no-store" }),
      fetch("/api/support", { cache: "no-store" }),
      fetch("/api/admin/overview", { cache: "no-store" }),
      fetch("/api/admin/vouchers", { cache: "no-store" }),
    ]);
    if (oRes.ok) setOrders((await oRes.json()).orders ?? []);
    if (rRes.ok) setReviews((await rRes.json()).reviews ?? []);
    if (retRes.ok) setReturns((await retRes.json()).returns ?? []);
    if (tRes.ok) setTickets((await tRes.json()).tickets ?? []);
    if (vRes.ok) setVouchers((await vRes.json()).vouchers ?? []);
    if (ovRes.ok) {
      const ov = await ovRes.json();
      setStats(ov.stats ?? null);
      setUsers(ov.users ?? []);
    }
  }, []);

  const adminId = user?.role === "admin" ? user.user_id : null;
  useEffect(() => {
    if (adminId) {
      loadAll();
    }
  }, [adminId, loadAll]);

  const runRaceTest = async () => {
    setSimLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/demo/simulate-race", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concurrency: 5 }),
      });
      const data = await res.json();
      if (res.ok) {
        setSimResult(data);
        loadAll();
      } else {
        setMsg(data.error || "Simulation failed.");
      }
    } finally {
      setSimLoading(false);
    }
  };

  const updateOrderStatus = async (orderId: number, status: string) => {
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_status: status }),
    });
    if (res.ok) {
      setMsg(`Order #${orderId} updated to ${status}.`);
      loadAll();
    }
  };

  const moderateReview = async (reviewId: number, action: "approved" | "hidden") => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review_id: reviewId, action }),
    });
    if (res.ok) {
      setMsg(`Review #${reviewId} marked as ${action}.`);
      loadAll();
    }
  };

  const updateReturnStatus = async (returnId: number, nextStatus: string) => {
    const res = await fetch(`/api/admin/returns/${returnId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ return_status: nextStatus }),
    });
    if (res.ok) {
      setMsg(
        nextStatus === "Completed"
          ? `Return #${returnId} Completed — Customer wallet automatically credited!`
          : `Return #${returnId} updated to ${nextStatus}.`
      );
      loadAll();
    }
  };

  const updateTicket = async (ticketId: number, status: string) => {
    const reply = replyDrafts[ticketId] ?? "";
    const res = await fetch(`/api/admin/support/${ticketId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, admin_reply: reply }),
    });
    if (res.ok) {
      setMsg(`Support Ticket #${ticketId} updated to ${status}.`);
      loadAll();
    }
  };

  const createVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newVoucher),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Voucher ${data.voucher.code} created!`);
      setNewVoucher({ code: "", discount_type: "PERCENT", discount_value: "10", min_order_amount: "500" });
      loadAll();
    } else {
      setMsg(data.error || "Could not create voucher.");
    }
  };

  const toggleVoucher = async (voucherId: number, isActive: boolean) => {
    const res = await fetch("/api/admin/vouchers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voucher_id: voucherId, is_active: isActive }),
    });
    if (res.ok) loadAll();
  };

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600">
          Administrator access required. Please sign in through the dedicated Admin Portal.
        </p>
        <Link
          href="/admin/login"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <ShieldCheck className="h-4 w-4" />
          Go to Admin Login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Administrator Console</h1>
          <p className="text-sm text-slate-500">
            Analytics overview, concurrency testing, order lifecycle, review moderation, support & users.
          </p>
        </div>
      </div>

      {/* Analytics Overview Cards */}
      {stats && (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Total Revenue</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              BDT {stats.totalRevenue.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Active Orders</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{stats.totalOrders}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Products</p>
            <p className="mt-1 text-lg font-bold text-slate-900">{stats.productCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Pending Returns</p>
            <p className="mt-1 text-lg font-bold text-[#F85606]">{stats.pendingReturns}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase text-slate-400">Open Tickets</p>
            <p className="mt-1 text-lg font-bold text-blue-600">{stats.openTickets}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "race", label: "Concurrency Simulator", icon: Zap },
          { id: "orders", label: `Orders (${orders.length})`, icon: Package },
          { id: "vouchers", label: `Vouchers (${vouchers.length})`, icon: Tag },
          { id: "reviews", label: `Flagged Reviews (${reviews.length})`, icon: Flag },
          { id: "returns", label: `Returns (${returns.length})`, icon: RotateCcw },
          { id: "support", label: `Support Tickets (${tickets.length})`, icon: LifeBuoy },
          { id: "users", label: `Users & Sellers (${users.length})`, icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-[#F85606] text-white"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {msg}
        </div>
      )}

      {/* Tab 1: Flash Sale Concurrency Simulator */}
      {tab === "race" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Flash Sale Race Condition & ACID Simulator
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Resets Product #1 to <strong>1 unit in stock</strong> and fires{" "}
                <strong>5 simultaneous checkout requests</strong> to prove zero overselling.
              </p>
            </div>
            <button
              onClick={runRaceTest}
              disabled={simLoading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F85606] px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
            >
              <Zap className="h-4 w-4" />
              {simLoading ? "Running 5 Parallel Requests..." : "Run Concurrency Test"}
            </button>
          </div>

          {simResult && (
            <div className="mt-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200">
                  <p className="text-xs text-slate-500">Initial Stock</p>
                  <p className="text-xl font-bold text-slate-900">{simResult.initialStock}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3.5 border border-emerald-200">
                  <p className="text-xs text-emerald-700">Orders Confirmed</p>
                  <p className="text-xl font-bold text-emerald-800">{simResult.succeeded}</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3.5 border border-amber-200">
                  <p className="text-xs text-amber-700">Safely Rejected</p>
                  <p className="text-xl font-bold text-amber-800">{simResult.rejected}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200">
                  <p className="text-xs text-slate-500">Final Stock</p>
                  <p className="text-xl font-bold text-slate-900">{simResult.finalStock}</p>
                </div>
              </div>

              <div className="space-y-2">
                {simResult.results.map((r) => (
                  <div
                    key={r.session}
                    className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
                      r.status === "SUCCESS"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                        : "border-red-200 bg-red-50 text-red-800"
                    }`}
                  >
                    <span>Session #{r.session}</span>
                    <span>{r.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Orders */}
      {tab === "orders" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Customer</th>
                <th className="py-2 pr-3">Amount</th>
                <th className="py-2">Status Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.order_id}>
                  <td className="py-3 pr-3 font-semibold">#{o.order_id}</td>
                  <td className="py-3 pr-3">
                    <p className="font-medium text-slate-900">{o.user.name}</p>
                    <p className="text-xs text-slate-500">{o.user.email}</p>
                  </td>
                  <td className="py-3 pr-3 font-semibold">BDT {o.total_amount.toLocaleString()}</td>
                  <td className="py-3">
                    <select
                      value={o.order_status}
                      onChange={(e) => updateOrderStatus(o.order_id, e.target.value)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab: Vouchers & Promos */}
      {tab === "vouchers" && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form
            onSubmit={createVoucher}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
          >
            <h2 className="text-base font-bold text-slate-900">Create Promo Voucher</h2>
            <input
              type="text"
              required
              placeholder="Code (e.g., EID20)"
              value={newVoucher.code}
              onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newVoucher.discount_type}
                onChange={(e) => setNewVoucher({ ...newVoucher, discount_type: e.target.value })}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              >
                <option value="PERCENT">Percent (%)</option>
                <option value="FIXED">Fixed (BDT)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                placeholder="Value"
                value={newVoucher.discount_value}
                onChange={(e) => setNewVoucher({ ...newVoucher, discount_value: e.target.value })}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <input
              type="number"
              min={0}
              placeholder="Min Order (BDT)"
              value={newVoucher.min_order_amount}
              onChange={(e) => setNewVoucher({ ...newVoucher, min_order_amount: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#F85606] py-2 text-xs font-semibold text-white"
            >
              Create Voucher
            </button>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {vouchers.map((v) => (
              <div
                key={v.voucher_id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="font-mono text-sm font-bold text-slate-900">{v.code}</p>
                  <p className="text-xs text-slate-500">
                    {v.discount_type === "PERCENT"
                      ? `${v.discount_value}% off`
                      : `BDT ${v.discount_value} off`}{" "}
                    • Min BDT {v.min_order_amount} • Used {v.used_count}/{v.max_uses}
                  </p>
                </div>
                <button
                  onClick={() => toggleVoucher(v.voucher_id, !v.is_active)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                    v.is_active
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {v.is_active ? "Active" : "Paused"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 3: Flagged Reviews */}
      {tab === "reviews" && (
        <div className="mt-6 space-y-3">
          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No flagged reviews in the moderation queue.
            </div>
          ) : (
            reviews.map((r) => (
              <div
                key={r.review_id}
                className="flex flex-col gap-4 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase text-amber-700">
                    {r.flag_reason || "Flagged for Review"} • Status: {r.moderation_status}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    {r.product.product_name} ({r.rating}★)
                  </p>
                  <p className="mt-1 text-sm text-slate-700">&ldquo;{r.comment}&rdquo;</p>
                  <p className="mt-1 text-xs text-slate-500">
                    By {r.user.name} ({r.user.email})
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    onClick={() => moderateReview(r.review_id, "approved")}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => moderateReview(r.review_id, "hidden")}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Hide Spam
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 4: Returns & Wallet Refunds */}
      {tab === "returns" && (
        <div className="mt-6 space-y-3">
          {returns.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No return requests yet.
            </div>
          ) : (
            returns.map((ret) => (
              <div
                key={ret.return_id}
                className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900">
                    Return #{ret.return_id} — {ret.order_item.product.product_name}
                  </p>
                  <p className="text-xs text-slate-500">
                    Customer: {ret.user.name} • Refund: BDT {ret.refund_amount.toLocaleString()}
                  </p>
                  <p className="mt-1 text-xs text-slate-700">Reason: {ret.reason}</p>
                </div>
                <select
                  value={ret.return_status}
                  onChange={(e) => updateReturnStatus(ret.return_id, e.target.value)}
                  className="shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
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
      )}

      {/* Tab 5: Support Tickets */}
      {tab === "support" && (
        <div className="mt-6 space-y-4">
          {tickets.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No support tickets found.
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.ticket_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      Ticket #{t.ticket_id} — {t.subject}
                    </p>
                    <p className="text-xs text-slate-500">
                      From: {t.user.name} ({t.user.email})
                      {t.order_id ? ` • Order #${t.order_id}` : ""}
                    </p>
                  </div>
                  <select
                    value={t.status}
                    onChange={(e) => updateTicket(t.ticket_id, e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                  >
                    {TICKET_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="text-sm text-slate-700">{t.message}</p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    placeholder={t.admin_reply || "Write a reply to the customer..."}
                    value={replyDrafts[t.ticket_id] ?? ""}
                    onChange={(e) =>
                      setReplyDrafts((prev) => ({ ...prev, [t.ticket_id]: e.target.value }))
                    }
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button
                    onClick={() => updateTicket(t.ticket_id, "Resolved")}
                    className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Send Reply & Resolve
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 6: Users & Sellers Directory */}
      {tab === "users" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 pr-3">Name & Email</th>
                <th className="py-2 pr-3">Role / Shop</th>
                <th className="py-2">Wallet Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.user_id}>
                  <td className="py-3 pr-3 font-mono text-xs text-slate-500">#{u.user_id}</td>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-slate-700">
                      {u.role}
                    </span>
                    {u.seller && (
                      <span className="ml-2 text-xs text-blue-600 font-medium">
                        ({u.seller.shop_name})
                      </span>
                    )}
                  </td>
                  <td className="py-3 font-semibold text-slate-900">
                    BDT {u.wallet_balance.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
