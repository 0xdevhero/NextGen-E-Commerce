"use client";

import { useEffect, useState } from "react";

interface AdminUser {
  user_id: number;
  name: string;
  email: string;
  role: string;
  wallet_balance: number;
  is_banned: boolean;
  _count: { orders: number; tickets: number };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [q, setQ] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/users", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleBan = async (user_id: number, is_banned: boolean) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id, is_banned }),
    });
    if (res.ok) load();
  };

  const filtered = q.trim()
    ? users.filter(
        (u) =>
          u.name.toLowerCase().includes(q.toLowerCase()) ||
          u.email.toLowerCase().includes(q.toLowerCase())
      )
    : users;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">User Management</h1>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or email..."
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-slate-400">
              <th className="py-2">User</th>
              <th className="py-2">Role</th>
              <th className="py-2">Orders</th>
              <th className="py-2">Wallet</th>
              <th className="py-2">Status</th>
              <th className="py-2">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((u) => (
              <tr key={u.user_id}>
                <td className="py-2.5 font-semibold text-slate-900">
                  {u.name}
                  <div className="text-[11px] font-normal text-slate-400">{u.email}</div>
                </td>
                <td className="py-2.5">{u.role}</td>
                <td className="py-2.5">{u._count.orders}</td>
                <td className="py-2.5">BDT {u.wallet_balance.toLocaleString()}</td>
                <td className="py-2.5">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      u.is_banned ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {u.is_banned ? "SUSPENDED" : "ACTIVE"}
                  </span>
                </td>
                <td className="py-2.5">
                  {u.role !== "admin" && (
                    <button
                      onClick={() => toggleBan(u.user_id, !u.is_banned)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white ${
                        u.is_banned ? "bg-emerald-600" : "bg-red-600"
                      }`}
                    >
                      {u.is_banned ? "Unblock" : "Block"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
