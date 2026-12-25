"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Store, ExternalLink } from "lucide-react";

export default function SellerSettingsPage() {
  const [sellerId, setSellerId] = useState<number | null>(null);
  const [shopName, setShopName] = useState("");
  const [contact, setContact] = useState("");
  const [city, setCity] = useState("Dhaka");
  const [description, setDescription] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/seller/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.seller) {
          setSellerId(d.seller.seller_id);
          setShopName(d.seller.shop_name || "");
          setContact(d.seller.contact || "");
          setCity(d.seller.city || "Dhaka");
          setDescription(d.seller.description || "");
          setLogoUrl(d.seller.logo_url || "");
        }
      });
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/seller/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        shop_name: shopName,
        contact,
        city,
        description,
        logo_url: logoUrl,
      }),
    });
    const d = await res.json();
    setMsg(res.ok ? "Shop public profile updated!" : d.error || "Update failed.");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="inline-flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Store className="h-5 w-5 text-[#F85606]" />
            Public Shop Profile Settings
          </h1>
          <p className="text-xs text-slate-500">
            Customers see these details when visiting your storefront from any product page.
          </p>
        </div>
        {sellerId && (
          <Link
            href={`/shop/${sellerId}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Preview Public Profile
          </Link>
        )}
      </div>

      <form onSubmit={save} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Shop Name</label>
            <input
              type="text"
              required
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Contact Phone</label>
            <input
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">City / Location</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Logo Image URL (optional)</label>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">Shop Bio / Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
        </div>
        {msg && <p className="text-xs font-semibold text-emerald-700">{msg}</p>}
        <button
          type="submit"
          className="rounded-xl bg-[#F85606] px-5 py-2 text-xs font-semibold text-white hover:bg-orange-600"
        >
          Save Shop Profile
        </button>
      </form>
    </div>
  );
}
