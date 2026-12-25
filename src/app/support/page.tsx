"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Send,
  Search,
  Lock,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  Store,
  User,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface TicketSummary {
  ticket_id: number;
  requester_type: string;
  order_id: number | null;
  category: string;
  priority: string;
  status: string;
  subject: string;
  updated_at: string;
  user: { user_id: number; name: string; email: string; role: string };
  assignee: { user_id: number; name: string; email: string } | null;
  _count: { messages: number };
}

interface TicketDetail extends TicketSummary {
  rating: number | null;
  user: {
    user_id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    wallet_balance: number;
    seller?: { seller_id: number; shop_name: string; is_verified: boolean } | null;
    _count: { orders: number; tickets: number };
  };
  messages: Array<{
    message_id: number;
    sender_id: number;
    sender_role: string;
    body: string;
    is_internal: boolean;
    created_at: string;
    sender: { name: string; role: string };
  }>;
  approvals: Array<{
    id: number;
    action_type: string;
    amount: number | null;
    reason: string;
    status: string;
    requester: { name: string };
    reviewer: { name: string } | null;
  }>;
}

interface OrderContext {
  order_id: number;
  total_amount: number;
  order_status: string;
  order_date: string;
  order_items: Array<{ quantity: number; unit_price: number; product: { product_name: string } }>;
}

const CANNED_REPLIES = [
  "Hello! Thank you for contacting NextGen Support. I am checking this for you now.",
  "Your refund has been initiated and will appear in your NextGen Wallet within 24 hours.",
  "Could you please share a bit more detail or confirm your order ID so we can resolve this quickly?",
  "We have escalated this to the seller and will update you shortly.",
];

export default function UnifiedSupportInboxPage() {
  const { user } = useApp();
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [tab, setTab] = useState("all");
  const [requesterFilter, setRequesterFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [orderCtx, setOrderCtx] = useState<OrderContext | null>(null);
  const [replyText, setReplyText] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [approvalReason, setApprovalReason] = useState("");
  const [approvalType, setApprovalType] = useState<"REFUND" | "CANCEL_ORDER">("REFUND");
  const [feedback, setFeedback] = useState("");

  const loadTickets = useCallback(async () => {
    const params = new URLSearchParams({ tab });
    if (requesterFilter) params.set("requester_type", requesterFilter);
    if (search.trim()) params.set("q", search.trim());
    const res = await fetch(`/api/support?${params.toString()}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets || []);
      if (!selectedId && data.tickets?.length > 0) {
        setSelectedId(data.tickets[0].ticket_id);
      }
    }
  }, [tab, requesterFilter, search, selectedId]);

  const loadDetail = useCallback(async (id: number) => {
    const res = await fetch(`/api/support/${id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setDetail(data.ticket);
      setOrderCtx(data.order);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !replyText.trim()) return;
    setSending(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/support/${selectedId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: replyText, is_internal: isInternal }),
      });
      if (res.ok) {
        setReplyText("");
        setIsInternal(false);
        await Promise.all([loadDetail(selectedId), loadTickets()]);
      }
    } finally {
      setSending(false);
    }
  };

  const updateTicket = async (patch: Record<string, unknown>) => {
    if (!selectedId) return;
    const res = await fetch(`/api/support/${selectedId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await Promise.all([loadDetail(selectedId), loadTickets()]);
    }
  };

  const submitApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail?.order_id || !approvalReason.trim()) return;
    const res = await fetch("/api/support/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ticket_id: detail.ticket_id,
        order_id: detail.order_id,
        action_type: approvalType,
        amount: orderCtx?.total_amount,
        reason: approvalReason,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setApprovalReason("");
      setFeedback("Approval request sent to Support Lead.");
      loadDetail(detail.ticket_id);
    } else {
      setFeedback(data.error || "Failed to send request.");
    }
  };

  const priorityBadge = (p: string) => {
    if (p === "URGENT") return "bg-red-100 text-red-700";
    if (p === "HIGH") return "bg-amber-100 text-amber-800";
    return "bg-slate-100 text-slate-600";
  };

  return (
    <div className="space-y-4">
      {/* Top Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "All" },
            { id: "mine", label: "Mine" },
            { id: "unassigned", label: "Unassigned" },
            { id: "waiting", label: "Waiting" },
            { id: "resolved", label: "Resolved" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                tab === t.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={requesterFilter}
            onChange={(e) => setRequesterFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-medium"
          >
            <option value="">All Requesters</option>
            <option value="customer">Customer Tickets</option>
            <option value="seller">Seller Tickets</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ticket #, email, order #..."
              className="rounded-xl border border-slate-200 py-1.5 pl-8 pr-3 text-xs focus:border-[#F85606] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 3-Column Inbox */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Ticket List */}
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:col-span-4 max-h-[72vh] overflow-y-auto">
          {tickets.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">No tickets match this filter.</p>
          ) : (
            tickets.map((t) => (
              <button
                key={t.ticket_id}
                onClick={() => setSelectedId(t.ticket_id)}
                className={`w-full rounded-xl border p-3 text-left transition-colors ${
                  selectedId === t.ticket_id
                    ? "border-[#F85606] bg-orange-50/50"
                    : "border-slate-100 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700">
                    {t.requester_type === "seller" ? (
                      <Store className="h-3 w-3 text-purple-600" />
                    ) : (
                      <User className="h-3 w-3 text-blue-600" />
                    )}
                    #{t.ticket_id} • {t.requester_type.toUpperCase()}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${priorityBadge(t.priority)}`}>
                    {t.priority}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-slate-900">{t.subject}</p>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="truncate">{t.user.name}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium">
                    {t.status}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Center: Conversation */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-5 max-h-[72vh]">
          {!detail ? (
            <p className="my-auto text-center text-xs text-slate-500">
              Select a ticket from the inbox to view conversation.
            </p>
          ) : (
            <>
              <div className="border-b border-slate-100 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-slate-900">
                    #{detail.ticket_id} — {detail.subject}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {detail.category}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Assigned to: {detail.assignee?.name ?? "Unassigned"} • Status: {detail.status}
                </p>
              </div>

              <div className="my-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {detail.messages.map((m) => (
                  <div
                    key={m.message_id}
                    className={`rounded-xl p-3 text-xs ${
                      m.is_internal
                        ? "border border-amber-200 bg-amber-50 text-amber-950"
                        : ["support_agent", "support_lead", "admin"].includes(m.sender_role)
                          ? "ml-6 bg-slate-900 text-white"
                          : "mr-6 bg-slate-100 text-slate-800"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-[10px] opacity-75">
                      <span className="inline-flex items-center gap-1 font-bold">
                        {m.is_internal && <Lock className="h-3 w-3" />}
                        {m.is_internal && "Internal Note • "}
                        {m.sender.name} ({m.sender_role})
                      </span>
                      <span>{new Date(m.created_at).toLocaleString()}</span>
                    </div>
                    <p className="whitespace-pre-wrap">{m.body}</p>
                  </div>
                ))}
              </div>

              <form onSubmit={sendReply} className="border-t border-slate-100 pt-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    <Lock className="h-3 w-3 text-amber-600" />
                    Internal Note (hidden from user)
                  </label>
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) setReplyText(e.target.value);
                    }}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-[11px]"
                  >
                    <option value="">Insert Canned Reply...</option>
                    {CANNED_REPLIES.map((r, i) => (
                      <option key={i} value={r}>
                        {r.slice(0, 48)}...
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={isInternal ? "Write internal note for team..." : "Write reply..."}
                    className={`flex-1 rounded-xl border px-3 py-2 text-xs focus:outline-none ${
                      isInternal
                        ? "border-amber-300 bg-amber-50/50 focus:border-amber-500"
                        : "border-slate-300 focus:border-[#F85606]"
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-1.5 self-end rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </div>
              </form>
            </>
          )}
        </div>

        {/* Right: Context & Actions */}
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-3 max-h-[72vh] overflow-y-auto">
          {!detail ? (
            <p className="text-xs text-slate-500">Ticket context will appear here.</p>
          ) : (
            <>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Requester Profile
                </h3>
                <p className="mt-1 text-sm font-bold text-slate-900">{detail.user.name}</p>
                <p className="text-xs text-slate-500">{detail.user.email}</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-lg bg-slate-50 p-2">
                    <span className="text-slate-400">Orders</span>
                    <p className="font-bold text-slate-800">{detail.user._count.orders}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-2">
                    <span className="text-slate-400">Wallet</span>
                    <p className="font-bold text-slate-800">
                      BDT {detail.user.wallet_balance.toLocaleString()}
                    </p>
                  </div>
                </div>
                {detail.user.seller && (
                  <div className="mt-2 rounded-lg bg-purple-50 p-2 text-xs text-purple-900">
                    Shop: <strong>{detail.user.seller.shop_name}</strong>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Ticket Controls
                </h3>
                {detail.assignee?.user_id !== user?.user_id && (
                  <button
                    onClick={() => updateTicket({ assigned_to: user?.user_id })}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Claim Ticket
                  </button>
                )}

                <select
                  value={detail.status}
                  onChange={(e) => updateTicket({ status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="WAITING_ON_CUSTOMER">WAITING_ON_CUSTOMER</option>
                  <option value="WAITING_ON_SELLER">WAITING_ON_SELLER</option>
                  <option value="RESOLVED">RESOLVED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>

                <select
                  value={detail.priority}
                  onChange={(e) => updateTicket({ priority: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium"
                >
                  <option value="LOW">LOW</option>
                  <option value="NORMAL">NORMAL</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>

              {orderCtx && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Linked Order #{orderCtx.order_id}
                  </h3>
                  <p className="text-xs font-semibold text-slate-800">
                    BDT {orderCtx.total_amount.toLocaleString()} • {orderCtx.order_status}
                  </p>
                  <ul className="space-y-1 text-[11px] text-slate-600">
                    {orderCtx.order_items.map((oi, i) => (
                      <li key={i}>
                        {oi.quantity}× {oi.product.product_name}
                      </li>
                    ))}
                  </ul>

                  <form onSubmit={submitApproval} className="mt-2 space-y-2 rounded-xl bg-slate-50 p-2.5">
                    <p className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700">
                      <AlertTriangle className="h-3 w-3 text-amber-600" />
                      Request Lead Approval
                    </p>
                    <select
                      value={approvalType}
                      onChange={(e) => setApprovalType(e.target.value as "REFUND" | "CANCEL_ORDER")}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                    >
                      <option value="REFUND">Wallet Refund</option>
                      <option value="CANCEL_ORDER">Cancel & Refund Order</option>
                    </select>
                    <input
                      type="text"
                      required
                      value={approvalReason}
                      onChange={(e) => setApprovalReason(e.target.value)}
                      placeholder="Reason for refund/cancel..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px]"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-lg bg-amber-600 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-700"
                    >
                      Submit for Approval
                    </button>
                  </form>
                </div>
              )}

              {detail.approvals.length > 0 && (
                <div className="border-t border-slate-100 pt-3 space-y-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Approval History
                  </h3>
                  {detail.approvals.map((ap) => (
                    <div key={ap.id} className="rounded-lg border border-slate-100 p-2 text-[11px]">
                      <span className="font-bold">{ap.action_type}</span> — {ap.status}
                      <p className="text-slate-500">{ap.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              {feedback && (
                <div className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {feedback}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
