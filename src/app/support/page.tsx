"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { LifeBuoy, Send, MessageSquare } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface SupportTicket {
  ticket_id: number;
  order_id: number | null;
  subject: string;
  message: string;
  status: string;
  admin_reply: string | null;
  created_at: string;
}

export default function SupportPage() {
  const { user } = useApp();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState("");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    const res = await fetch("/api/support", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTickets(data.tickets ?? []);
    }
  }, []);

  const userId = user?.user_id;
  useEffect(() => {
    if (userId) loadTickets();
  }, [userId, loadTickets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject,
          order_id: orderId ? Number(orderId) : null,
          message,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubject("");
        setOrderId("");
        setMessage("");
        setFeedback("Support ticket submitted! Our team will respond shortly.");
        loadTickets();
      } else {
        setFeedback(data.error || "Failed to submit ticket.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600">Please sign in to access Customer Support.</p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-lg bg-[#F85606] px-5 py-2 text-sm font-semibold text-white"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#F85606]">
          <LifeBuoy className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Customer Support & Help Center</h1>
          <p className="text-sm text-slate-500">
            Submit order inquiries, delivery issues, or general help tickets.
          </p>
        </div>
      </div>

      {feedback && (
        <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Open a Support Ticket</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-600">Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Delivery delay or warranty query"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Order ID (Optional)
            </label>
            <input
              type="number"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="e.g., 1"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">Message</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe how we can help..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F85606] py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Submitting..." : "Submit Ticket"}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">
            Your Support Tickets ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              You have not opened any support tickets yet.
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t.ticket_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      #{t.ticket_id} — {t.subject}
                    </span>
                    {t.order_id && (
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        Order #{t.order_id}
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      t.status === "Resolved"
                        ? "bg-emerald-50 text-emerald-700"
                        : t.status === "In Progress"
                        ? "bg-blue-50 text-blue-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{t.message}</p>
                {t.admin_reply && (
                  <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs text-slate-700">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                      <MessageSquare className="h-3.5 w-3.5 text-[#F85606]" />
                      Support Reply:
                    </span>{" "}
                    {t.admin_reply}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
