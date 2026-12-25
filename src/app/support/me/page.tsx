"use client";

import { useEffect, useState } from "react";
import { Activity, CheckCircle2, Clock, Star } from "lucide-react";

interface AgentMeData {
  myStatus: "ONLINE" | "AWAY" | "OFFLINE";
  myStats: {
    openCount: number;
    resolvedToday: number;
    avgRating: number;
    ratingCount: number;
  };
  myActivities: Array<{
    id: number;
    action: string;
    ticket_id: number | null;
    created_at: string;
    ticket: { ticket_id: number; subject: string } | null;
  }>;
}

export default function AgentSelfDashboardPage() {
  const [data, setData] = useState<AgentMeData | null>(null);

  const load = async () => {
    const res = await fetch("/api/support/team", { cache: "no-store" });
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const changeStatus = async (status: "ONLINE" | "AWAY" | "OFFLINE") => {
    const res = await fetch("/api/support/team", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) load();
  };

  if (!data) {
    return <div className="rounded-2xl bg-white p-8 text-sm text-slate-500">Loading agent stats...</div>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">My Agent Stats & Activity</h1>
          <p className="text-xs text-slate-500">
            Set yourself Online to automatically receive new incoming tickets
          </p>
        </div>
        <div className="flex gap-2">
          {(["ONLINE", "AWAY", "OFFLINE"] as const).map((s) => (
            <button
              key={s}
              onClick={() => changeStatus(s)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
                data.myStatus === s
                  ? s === "ONLINE"
                    ? "bg-emerald-600 text-white"
                    : s === "AWAY"
                      ? "bg-amber-500 text-white"
                      : "bg-slate-800 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Clock className="h-4 w-4 text-blue-600" />
            Open Tickets Assigned
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{data.myStats.openCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Resolved Today
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{data.myStats.resolvedToday}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Star className="h-4 w-4 text-amber-500" />
            Satisfaction Rating
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {data.myStats.avgRating} ⭐{" "}
            <span className="text-xs font-normal text-slate-400">({data.myStats.ratingCount})</span>
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 inline-flex items-center gap-2 text-sm font-bold text-slate-900">
          <Activity className="h-4 w-4 text-[#F85606]" />
          My Activity Log
        </h2>
        {data.myActivities.length === 0 ? (
          <p className="text-xs text-slate-500">No recorded actions yet.</p>
        ) : (
          <div className="space-y-2">
            {data.myActivities.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-900">{a.action}</span>
                  {a.ticket && (
                    <span className="ml-2 text-slate-600">
                      Ticket #{a.ticket.ticket_id} ({a.ticket.subject})
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(a.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
