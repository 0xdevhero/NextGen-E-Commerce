"use client";

import { useEffect, useState } from "react";
import { Check, Download, UserPlus, X } from "lucide-react";

interface TeamData {
  teamMonitor: Array<{
    user_id: number;
    name: string;
    email: string;
    role: string;
    status: string;
    openTickets: number;
    resolvedToday: number;
    avgRating: number;
  }>;
  approvals: Array<{
    id: number;
    ticket_id: number;
    order_id: number;
    action_type: string;
    amount: number | null;
    reason: string;
    status: string;
    requester: { name: string };
    ticket: { subject: string };
  }>;
  teamActivities: Array<{
    id: number;
    action: string;
    created_at: string;
    agent: { name: string; email: string };
    ticket: { ticket_id: number; subject: string } | null;
  }>;
}

export default function SupportTeamLeadPage() {
  const [data, setData] = useState<TeamData | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/support/team", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const reviewApproval = async (id: number, status: "APPROVED" | "REJECTED") => {
    const res = await fetch("/api/support/approvals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) load();
  };

  const createAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/support/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const d = await res.json();
    if (res.ok) {
      setName("");
      setEmail("");
      setPassword("");
      setMsg(`Agent ${d.agent.name} created (must change password on first login).`);
      load();
    } else {
      setMsg(d.error || "Failed to create agent.");
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["Time", "Agent", "Action", "Ticket ID", "Subject"].join(","),
      ...data.teamActivities.map((a) =>
        [
          new Date(a.created_at).toISOString(),
          `"${a.agent.name}"`,
          a.action,
          a.ticket?.ticket_id ?? "",
          `"${(a.ticket?.subject ?? "").replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "support-activity-log.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!data) {
    return <div className="rounded-2xl bg-white p-8 text-sm text-slate-500">Loading team monitor...</div>;
  }

  return (
    <div className="space-y-5">
      {/* Live Team Monitor */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="mb-3 text-base font-extrabold text-slate-900">Live Support Team Monitor</h1>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400">
                <th className="py-2">Agent</th>
                <th className="py-2">Role</th>
                <th className="py-2">Status</th>
                <th className="py-2">Open Tickets</th>
                <th className="py-2">Resolved Today</th>
                <th className="py-2">Avg Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.teamMonitor.map((a) => (
                <tr key={a.user_id}>
                  <td className="py-2.5 font-semibold text-slate-900">
                    {a.name}
                    <div className="text-[11px] font-normal text-slate-400">{a.email}</div>
                  </td>
                  <td className="py-2.5">{a.role}</td>
                  <td className="py-2.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        a.status === "ONLINE"
                          ? "bg-emerald-100 text-emerald-700"
                          : a.status === "AWAY"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="py-2.5 font-bold">{a.openTickets}</td>
                  <td className="py-2.5">{a.resolvedToday}</td>
                  <td className="py-2.5">{a.avgRating} ⭐</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pending Approvals */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-sm font-bold text-slate-900">Refund & Cancel Approval Queue</h2>
        {data.approvals.length === 0 ? (
          <p className="text-xs text-slate-500">No approval requests yet.</p>
        ) : (
          <div className="space-y-2">
            {data.approvals.map((ap) => (
              <div
                key={ap.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {ap.action_type} • Order #{ap.order_id} • BDT {(ap.amount ?? 0).toLocaleString()}
                  </p>
                  <p className="text-slate-600">
                    Requested by {ap.requester.name} on Ticket #{ap.ticket_id} — {ap.reason}
                  </p>
                </div>
                {ap.status === "PENDING" ? (
                  <div className="flex gap-2">
                    <button
                      onClick={() => reviewApproval(ap.id, "APPROVED")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      onClick={() => reviewApproval(ap.id, "REJECTED")}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold">
                    {ap.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add New Agent */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-slate-900">
          <UserPlus className="h-4 w-4 text-[#F85606]" />
          Provision New Support Agent
        </h2>
        <form onSubmit={createAgent} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="email"
            required
            placeholder="Work Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Temp Password (6+ chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Create Agent
          </button>
        </form>
        {msg && <p className="mt-2 text-xs font-medium text-emerald-700">{msg}</p>}
      </div>

      {/* Team Activity Log */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Team Activity Log</h2>
          <button
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
        <div className="max-h-72 space-y-1.5 overflow-y-auto">
          {data.teamActivities.map((a) => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs"
            >
              <span>
                <strong>{a.agent.name}</strong> — {a.action}{" "}
                {a.ticket ? `(#${a.ticket.ticket_id} ${a.ticket.subject})` : ""}
              </span>
              <span className="text-[11px] text-slate-400">
                {new Date(a.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
