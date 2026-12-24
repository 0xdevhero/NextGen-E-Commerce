"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Store } from "lucide-react";
import { useApp } from "@/context/AppContext";

export default function SellerLoginPage() {
  const { refreshUser, logout } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      if (data.user.role !== "seller") {
        await logout();
        setError("Access denied. Please use a Seller account.");
        return;
      }
      await refreshUser();
      router.push("/seller");
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleSellerDemo = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/demo-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "seller" }),
      });
      if (!res.ok) {
        setError("Demo seller login failed.");
        return;
      }
      await refreshUser();
      router.push("/seller");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Store className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Seller Center Login</h1>
            <p className="text-xs text-slate-500">Manage products, variants, orders & Q&A</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Seller Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seller@nextgen.bd"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In to Seller Center"}
          </button>
        </form>

        <div className="mt-6 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={loading}
            onClick={handleSellerDemo}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 py-2.5 text-xs font-semibold text-blue-800 hover:bg-blue-100"
          >
            <Store className="h-4 w-4" />
            One-Click Demo Seller Access (TechHub BD)
          </button>
        </div>

        <p className="mt-5 text-center text-xs text-slate-500">
          Want to open a shop?{" "}
          <Link href="/register" className="font-semibold text-blue-600 hover:underline">
            Register as Seller
          </Link>
        </p>
      </div>
    </div>
  );
}
