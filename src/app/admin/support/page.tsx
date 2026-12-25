"use client";

import SupportTeamLeadPage from "@/app/support/team/page";

export default function AdminSupportOversightPage() {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">
          Support Team Oversight & Approvals
        </h1>
        <p className="text-xs text-slate-500">
          Monitor support agents, review refund/cancel approval requests, provision new staff, and
          audit team activity — directly from the Admin Console.
        </p>
      </div>
      <SupportTeamLeadPage />
    </div>
  );
}
