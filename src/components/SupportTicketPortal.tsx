"use client";

import { useCallback, useEffect, useState } from "react";
import { Send, Star, PlusCircle, MessageSquare } from "lucide-react";

interface TicketSummary {
  ticket_id: number;
  subject: string;
  category: string;
  priority: string;
  status: string;
  order_id: number | null;
  rating: number | null;
  updated_at: string;
}

interface TicketDetail extends TicketSummary {
  messages: Array<{
    message_id: number;
    sender_role: string;
    body: string;
    created_at: string;
    sender: { name: string; role: string };
  }>;
}

interface OrderOption {
  order_id: number;
  total_amount: number;
  order_status: string;
}

export function SupportTicketPortal({ mode }: { mode: "customer" | "seller" }) {
  const [tickets, setTickets] = useState<TicketSummary[]>([]);
  const [orders, setOrders] = useState<OrderOption[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [detail, setDetail] = useState<TicketDetail | null>(null);
  const [showNew, setShowNew] = useState(false);

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState(mode === "seller" ? "SELLER_PAYOUT" : "ORDER");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadTickets = useCallback(async () => {
    const res = await fetch("/api/support", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets || []);
      if (!selectedId && data.tickets?.length > 0) {
        setSelectedId(data.tickets[0].ticket_id);
      }
    }
  }, [selectedId]);

  const loadDetail = useCallback(async (id: number) => {
    const res = await fetch(`/api/support/${id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setDetail(data.ticket);
    }
  }, []);

  useEffect(() => {
    loadTickets();
    if (mode === "customer") {
      fetch("/api/orders", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : { orders: [] }))
        .then((d) => setOrders(d.orders || []));
    }
  }, [loadTickets, mode]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const createTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback("");
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        subject,
        category,
        order_id: orderId ? Number(orderId) : null,
        message,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSubject("");
      setMessage("");
      setOrderId("");
      setShowNew(false);
      setSelectedId(data.ticket.ticket_id);
      loadTickets();
    } else {
      setFeedback(data.error || "Failed to create ticket.");
    }
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !reply.trim()) return;
    const res = await fetch(`/api/support/${selectedId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: reply }),
    });
    if (res.ok) {
      setReply("");
      await Promise.all([loadDetail(selectedId), loadTickets()]);
    }
  };

  const rateTicket = async (rating: number) => {
    if (!selectedId) return;
    const res = await fetch(`/api/support/${selectedId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rating }),
    });
    if (res.ok) loadDetail(selectedId);
  };

  const categories =
    mode === "seller"
      ? ["SELLER_PAYOUT", "PRODUCT", "ORDER", "ACCOUNT", "OTHER"]
      : ["ORDER", "DELIVERY", "PAYMENT", "RETURN_REFUND", "WALLET", "ACCOUNT", "OTHER"];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">
            {mode === "seller" ? "Seller Support Tickets" : "Help & Support Tickets"}
          </h1>
          <p className="text-xs text-slate-500">
            Chat directly with our Support Team and track resolution status
          </p>
        </div>
        <button
          onClick={() => setShowNew(!showNew)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
        >
          <PlusCircle className="h-4 w-4" />
          New Ticket
        </button>
      </div>

      {showNew && (
        <form
          onSubmit={createTicket}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h2 className="text-sm font-bold text-slate-900">Open a New Support Ticket</h2>
          {feedback && <p className="text-xs text-red-600">{feedback}</p>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c.replace("_", " ")}
                </option>
              ))}
            </select>
            {mode === "customer" && (
              <select
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              >
                <option value="">Link an Order (optional)</option>
                {orders.map((o) => (
                  <option key={o.order_id} value={o.order_id}>
                    Order #{o.order_id} — BDT {o.total_amount.toLocaleString()} ({o.order_status})
                  </option>
                ))}
              </select>
            )}
          </div>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject (e.g., Refund status for Order #12)"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
          />
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your issue..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
            >
              Submit Ticket
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm lg:col-span-4 max-h-[65vh] overflow-y-auto">
          {tickets.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">No tickets submitted yet.</p>
          ) : (
            tickets.map((t) => (
              <button
                key={t.ticket_id}
                onClick={() => setSelectedId(t.ticket_id)}
                className={`w-full rounded-xl border p-3 text-left ${
                  selectedId === t.ticket_id
                    ? "border-[#F85606] bg-orange-50/50"
                    : "border-slate-100 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-bold text-slate-700">#{t.ticket_id}</span>
                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold">
                    {t.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs font-semibold text-slate-900">{t.subject}</p>
                <p className="mt-0.5 text-[10px] text-slate-400">{t.category}</p>
              </button>
            ))
          )}
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-8 max-h-[65vh]">
          {!detail ? (
            <div className="my-auto text-center text-xs text-slate-500">
              <MessageSquare className="mx-auto mb-2 h-6 w-6 text-slate-300" />
              Select a ticket to view conversation.
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900">
                  #{detail.ticket_id} — {detail.subject}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Status: <strong>{detail.status}</strong> • Category: {detail.category}
                  {detail.order_id ? ` • Order #${detail.order_id}` : ""}
                </p>
              </div>

              <div className="my-3 flex-1 space-y-2.5 overflow-y-auto pr-1">
                {detail.messages.map((m) => {
                  const isSupport = ["support_agent", "support_lead", "admin"].includes(
                    m.sender_role
                  );
                  return (
                    <div
                      key={m.message_id}
                      className={`rounded-xl p-3 text-xs ${
                        isSupport
                          ? "mr-8 bg-slate-100 text-slate-900"
                          : "ml-8 bg-[#F85606] text-white"
                      }`}
                    >
                      <div className="mb-1 flex justify-between text-[10px] opacity-80">
                        <span className="font-bold">
                          {isSupport ? `${m.sender.name} (Support)` : "You"}
                        </span>
                        <span>{new Date(m.created_at).toLocaleString()}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.body}</p>
                    </div>
                  );
                })}
              </div>

              {detail.status === "RESOLVED" && !detail.rating && (
                <div className="mb-2 flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2 text-xs">
                  <span className="font-semibold text-amber-900">
                    How was our support? Rate this resolution:
                  </span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        onClick={() => rateTicket(s)}
                        className="rounded p-1 text-amber-500 hover:bg-amber-100"
                      >
                        <Star className="h-4 w-4 fill-current" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={sendReply} className="flex gap-2 border-t border-slate-100 pt-3">
                <input
                  type="text"
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#F85606] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
