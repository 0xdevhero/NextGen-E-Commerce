"use client";

import { useEffect, useState } from "react";
import { History } from "lucide-react";

interface AuditRow {
  log_id: number;
  action: string;
  target_type: string;
  target_id: string;
  created_at: string;
  admin: { name: string; email: string };
}

export default function AdminAuditLogPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);

  useEffect(() => {
    fetch("/api/admin/audit-log", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d) => setLogs(d.logs || []));
  }, []);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="inline-flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <History className="h-5 w-5 text-[#F85606]" />
          System Audit Log
        </h1>
        <p className="text-xs text-slate-500">
          Immutable log of sensitive administrative actions across users, sellers, and payouts.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {logs.length === 0 ? (
          <p className="p-4 text-center text-xs text-slate-500">No audit entries recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {logs.map((l) => (
              <div
                key={l.log_id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <span>
                  <strong>{l.admin.name}</strong> — {l.action} ({l.target_type} #{l.target_id})
                </span>
                <span className="text-[11px] text-slate-400">
                  {new Date(l.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
