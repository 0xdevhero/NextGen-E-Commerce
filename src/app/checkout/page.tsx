"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Trash2,
  ShieldCheck,
  Wallet,
  CreditCard,
  Banknote,
  Smartphone,
  Minus,
  Plus,
  Tag,
  MapPin,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface SavedAddr {
  address_id: number;
  label: string;
  recipient_name: string;
  phone: string;
  address_line: string;
  city: string;
  is_default: boolean;
}

export default function CheckoutPage() {
  const { user, cart, updateQty, removeFromCart, clearCart, cartTotal, refreshUser } = useApp();
  const router = useRouter();
  const [addresses, setAddresses] = useState<SavedAddr[]>([]);
  const [address, setAddress] = useState("");
  const [deliverySpeed, setDeliverySpeed] = useState<"standard" | "express">("standard");
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>(null);
  const [voucherMsg, setVoucherMsg] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "bKash_Demo" | "Card_Demo" | "Wallet">("COD");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const userId = user?.user_id;
  useEffect(() => {
    if (!userId) return;
    fetch("/api/addresses", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const list: SavedAddr[] = d.addresses ?? [];
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) {
          setAddress(`${def.address_line}, ${def.city} (${def.phone})`);
        } else if (user?.address) {
          setAddress(user.address);
        }
      })
      .catch(() => {});
  }, [userId, user?.address]);

  const deliveryFee = deliverySpeed === "express" ? 60 : 0;
  const discount = appliedVoucher?.discount ?? 0;
  const grandTotal = Math.max(0, cartTotal - discount + deliveryFee);

  const applyVoucher = async () => {
    setVoucherMsg("");
    const res = await fetch("/api/vouchers/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: voucherInput, subtotal: cartTotal }),
    });
    const data = await res.json();
    if (res.ok) {
      setAppliedVoucher({ code: data.voucher.code, discount: data.voucher.discount });
      setVoucherMsg(`Applied ${data.voucher.code} — Saved BDT ${data.voucher.discount.toLocaleString()}!`);
    } else {
      setAppliedVoucher(null);
      setVoucherMsg(data.error || "Invalid voucher.");
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({
            product_id: c.product_id,
            variant_id: c.variant_id ?? null,
            quantity: c.quantity,
          })),
          shipping_address: address,
          payment_method: paymentMethod,
          voucher_code: appliedVoucher?.code ?? null,
          delivery_speed: deliverySpeed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Order failed.");
        return;
      }
      clearCart();
      await refreshUser();
      router.push("/orders");
    } catch {
      setError("Network error during checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">Single-Page Checkout</h1>
      <p className="mt-1 text-sm text-slate-500">
        Atomic inventory lock ensures real-time stock accuracy without overselling.
      </p>

      {cart.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-semibold text-slate-800">Your cart is empty</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-lg bg-[#F85606] px-5 py-2 text-sm font-semibold text-white"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCheckout} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {/* Cart Items */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">Order Items ({cart.length})</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {cart.map((item) => (
                  <div
                    key={`${item.product_id}-${item.variant_id ?? "base"}`}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.image_url || "/api/product-image"}
                        alt={item.product_name}
                        className="h-14 w-16 rounded-lg object-cover bg-slate-50"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.product_name}</p>
                        {item.variant_label && (
                          <p className="text-xs font-medium text-blue-600">{item.variant_label}</p>
                        )}
                        <p className="text-xs text-slate-500">
                          BDT {item.price.toLocaleString()} × {item.quantity}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-lg border border-slate-300 bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            updateQty(item.product_id, item.quantity - 1, item.variant_id)
                          }
                          className="px-2 py-1.5 text-slate-600 hover:bg-slate-100"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-8 text-center text-sm font-semibold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={item.quantity >= item.max_stock}
                          onClick={() =>
                            updateQty(item.product_id, item.quantity + 1, item.variant_id)
                          }
                          className="px-2 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.product_id, item.variant_id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Saved Address Book & Delivery */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                  <MapPin className="h-4 w-4 text-[#F85606]" />
                  Delivery Address & Speed
                </h2>
                <Link href="/profile" className="text-xs font-semibold text-blue-600 hover:underline">
                  Manage Profile
                </Link>
              </div>

              {addresses.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {addresses.map((a) => {
                    const formatted = `${a.address_line}, ${a.city} (${a.phone})`;
                    return (
                      <button
                        key={a.address_id}
                        type="button"
                        onClick={() => setAddress(formatted)}
                        className={`rounded-xl border p-3 text-left text-xs transition ${
                          address === formatted
                            ? "border-[#F85606] bg-orange-50"
                            : "border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <p className="font-bold text-slate-900">
                          {a.label} {a.is_default ? "• Default" : ""}
                        </p>
                        <p className="mt-0.5 text-slate-600">{a.address_line}, {a.city}</p>
                      </button>
                    );
                  })}
                </div>
              )}

              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Area, Dhaka"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#F85606] focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeliverySpeed("standard")}
                  className={`rounded-xl border p-3 text-left text-xs ${
                    deliverySpeed === "standard"
                      ? "border-[#F85606] bg-orange-50"
                      : "border-slate-200"
                  }`}
                >
                  <p className="font-bold text-slate-900">Standard Delivery (Free)</p>
                  <p className="text-slate-500">2–3 business days</p>
                </button>
                <button
                  type="button"
                  onClick={() => setDeliverySpeed("express")}
                  className={`rounded-xl border p-3 text-left text-xs ${
                    deliverySpeed === "express"
                      ? "border-[#F85606] bg-orange-50"
                      : "border-slate-200"
                  }`}
                >
                  <p className="font-bold text-slate-900">Express Delivery (BDT 60)</p>
                  <p className="text-slate-500">Same-day / Next-day</p>
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Payment Method
                </label>
                <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {[
                    { id: "COD", label: "Cash on Delivery", icon: Banknote },
                    { id: "bKash_Demo", label: "bKash (Demo)", icon: Smartphone },
                    { id: "Card_Demo", label: "Card (Demo)", icon: CreditCard },
                    {
                      id: "Wallet",
                      label: `Wallet (${user ? `BDT ${user.wallet_balance}` : "0"})`,
                      icon: Wallet,
                    },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setPaymentMethod(m.id as "COD" | "bKash_Demo" | "Card_Demo" | "Wallet")
                        }
                        className={`flex flex-col items-center gap-1.5 rounded-xl border p-3 text-xs font-semibold transition ${
                          paymentMethod === m.id
                            ? "border-[#F85606] bg-orange-50 text-[#F85606]"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span className="text-center">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Summary & Voucher Card */}
          <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Order Summary</h2>

            {/* Promo / Voucher Input */}
            <div className="mt-4">
              <label className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                <Tag className="h-3.5 w-3.5 text-[#F85606]" />
                Promo Code (Try NEXTGEN10)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value)}
                  placeholder="Enter code"
                  className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs uppercase"
                />
                <button
                  type="button"
                  onClick={applyVoucher}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Apply
                </button>
              </div>
              {voucherMsg && (
                <p className="mt-1 text-[11px] font-medium text-emerald-700">{voucherMsg}</p>
              )}
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>BDT {cartTotal.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Voucher ({appliedVoucher?.code})</span>
                  <span>- BDT {discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery Fee</span>
                <span>{deliveryFee === 0 ? "Free" : `BDT ${deliveryFee}`}</span>
              </div>
              <div className="flex justify-between border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
                <span>Total</span>
                <span>BDT {grandTotal.toLocaleString()}</span>
              </div>
            </div>

            {error && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 w-full rounded-xl bg-[#F85606] py-3 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
            >
              {submitting
                ? "Processing Atomic Checkout..."
                : user
                ? "Confirm & Place Order"
                : "Sign In to Order"}
            </button>

            <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Protected by ACID database transaction locking
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
