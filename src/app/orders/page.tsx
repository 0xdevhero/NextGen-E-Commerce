"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  RotateCcw,
  Star,
  Wallet,
  CheckCircle2,
  MapPin,
  CreditCard,
  Printer,
  XCircle,
  Truck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

const ORDER_STEPS = ["Pending", "Confirmed", "Packed", "Shipped", "Delivered"];
const RETURN_STEPS = [
  "Request Submitted",
  "Under Review",
  "Approved",
  "Return in Progress",
  "Refund Processing",
  "Completed",
];

interface ReturnHistory {
  history_id: number;
  status: string;
  note: string | null;
  changed_at: string;
}

interface OrderItemData {
  order_item_id: number;
  variant_label?: string | null;
  quantity: number;
  unit_price: number;
  product: {
    product_id: number;
    product_name: string;
    brand: string | null;
    image_url: string | null;
    seller?: { shop_name: string };
  };
  review: { review_id: number; rating: number; moderation_status: string } | null;
  returns: {
    return_id: number;
    return_status: string;
    refund_amount: number;
    reason: string;
    history: ReturnHistory[];
  } | null;
}

interface OrderData {
  order_id: number;
  order_date: string;
  total_amount: number;
  shipping_address: string;
  order_status: string;
  payments: Array<{
    payment_method: string;
    payment_status: string;
    transaction_id: string;
    amount: number;
  }>;
  order_items: OrderItemData[];
}

interface WalletTxn {
  txn_id: number;
  type: "CREDIT" | "DEBIT";
  amount: number;
  description: string;
  created_at: string;
}

export default function OrdersPage() {
  const { user, refreshUser } = useApp();
  const [activeTab, setActiveTab] = useState<"orders" | "wallet">("orders");
  const [orders, setOrders] = useState<OrderData[]>([]);
  const [walletTxns, setWalletTxns] = useState<WalletTxn[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [invoiceOrder, setInvoiceOrder] = useState<OrderData | null>(null);

  // Review modal state
  const [reviewItem, setReviewItem] = useState<OrderItemData | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  // Return modal state
  const [returnItem, setReturnItem] = useState<OrderItemData | null>(null);
  const [returnReason, setReturnReason] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const [oRes, wRes] = await Promise.all([
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/wallet", { cache: "no-store" }),
      ]);
      if (oRes.ok) {
        const data = await oRes.json();
        setOrders(data.orders ?? []);
      }
      if (wRes.ok) {
        const wData = await wRes.json();
        setWalletTxns(wData.transactions ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.user_id;
  useEffect(() => {
    if (userId) {
      loadOrders();
    } else {
      setLoading(false);
    }
  }, [userId, loadOrders]);

  const handleCancelOrder = async (orderId: number) => {
    const res = await fetch(`/api/orders/${orderId}/cancel`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setFeedback(`Order #${orderId} cancelled. Stock restored & any prepaid amount refunded to wallet.`);
      await refreshUser();
      loadOrders();
    } else {
      setFeedback(data.error || "Could not cancel order.");
    }
  };

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewItem) return;
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_item_id: reviewItem.order_item_id,
        rating,
        comment,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback(
        data.review.is_flagged
          ? "Review submitted and flagged by automated moderation check."
          : "Verified Purchase review published!"
      );
      setReviewItem(null);
      setComment("");
      loadOrders();
    } else {
      setFeedback(data.error || "Could not submit review.");
    }
  };

  const submitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnItem) return;
    const res = await fetch("/api/returns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        order_item_id: returnItem.order_item_id,
        reason: returnReason,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback("Return request submitted! Track its live progress below.");
      setReturnItem(null);
      setReturnReason("");
      loadOrders();
    } else {
      setFeedback(data.error || "Could not submit return request.");
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-slate-700">Please sign in to view your orders and return tracker.</p>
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Orders & Transparent Return Tracker</h1>
          <p className="text-sm text-slate-500">
            Full order details, live delivery progress, Verified Purchase reviews, and refund tracking.
          </p>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
          <Wallet className="h-5 w-5 text-[#F85606]" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Refund Wallet
            </p>
            <p className="text-base font-bold text-slate-900">
              BDT {user.wallet_balance.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {feedback && (
        <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-medium text-orange-900">
          {feedback}
        </div>
      )}

      {/* Tabs: Orders vs Wallet Ledger */}
      <div className="mt-5 flex gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => setActiveTab("orders")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === "orders"
              ? "bg-[#F85606] text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          My Orders & Returns ({orders.length})
        </button>
        <button
          onClick={() => setActiveTab("wallet")}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            activeTab === "wallet"
              ? "bg-[#F85606] text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          Wallet Ledger ({walletTxns.length})
        </button>
      </div>

      {activeTab === "wallet" ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Wallet Transaction History</h2>
          {walletTxns.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No wallet transactions yet.</p>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {walletTxns.map((t) => (
                <div key={t.txn_id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{t.description}</p>
                    <p className="text-xs text-slate-400">
                      {new Date(t.created_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`font-bold ${
                      t.type === "CREDIT" ? "text-emerald-600" : "text-red-600"
                    }`}
                  >
                    {t.type === "CREDIT" ? "+" : "-"} BDT {t.amount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading your orders...</p>
      ) : orders.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-slate-700">You have not placed any orders yet.</p>
          <Link href="/" className="mt-3 inline-block text-sm font-semibold text-[#F85606]">
            Start Shopping →
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {orders.map((order) => {
            const payment = order.payments[0];
            const orderRef = `NG-2026-${String(order.order_id).padStart(4, "0")}`;
            const canCancel = ["Pending", "Confirmed"].includes(order.order_status);
            const currentStepIdx = ORDER_STEPS.indexOf(order.order_status);

            return (
              <div
                key={order.order_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-base font-bold text-slate-900">
                        Order #{order.order_id}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-600">
                        {orderRef}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Placed on {new Date(order.order_date).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        order.order_status === "Delivered"
                          ? "bg-emerald-50 text-emerald-700"
                          : order.order_status === "Cancelled"
                          ? "bg-red-50 text-red-700"
                          : "bg-orange-50 text-[#F85606]"
                      }`}
                    >
                      {order.order_status}
                    </span>
                    <button
                      onClick={() => setInvoiceOrder(order)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      Invoice
                    </button>
                    {canCancel && (
                      <button
                        onClick={() => handleCancelOrder(order.order_id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel
                      </button>
                    )}
                  </div>
                </div>

                {/* Delivery & Payment Metadata */}
                <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs sm:grid-cols-3">
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div>
                      <p className="font-semibold text-slate-700">Shipping Address</p>
                      <p className="text-slate-600">{order.shipping_address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div>
                      <p className="font-semibold text-slate-700">Payment</p>
                      <p className="text-slate-600">
                        {payment ? `${payment.payment_method} (${payment.payment_status})` : "N/A"}
                      </p>
                      {payment && (
                        <p className="font-mono text-[11px] text-slate-400">
                          {payment.transaction_id}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <div>
                      <p className="font-semibold text-slate-700">Order Total</p>
                      <p className="text-sm font-bold text-slate-900">
                        BDT {order.total_amount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live Order Delivery Progress Bar */}
                {order.order_status !== "Cancelled" && (
                  <div className="mt-4 grid grid-cols-5 gap-2">
                    {ORDER_STEPS.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      return (
                        <div
                          key={step}
                          className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-semibold ${
                            done
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : "border-slate-100 bg-white text-slate-400"
                          }`}
                        >
                          {step}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Order Line Items */}
                <div className="mt-4 space-y-3">
                  {order.order_items.map((item) => (
                    <div
                      key={item.order_item_id}
                      className="rounded-xl border border-slate-100 bg-slate-50 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.product.image_url || "/api/product-image"}
                            alt={item.product.product_name}
                            className="h-14 w-16 rounded-lg object-cover bg-white border border-slate-200"
                          />
                          <div>
                            <Link
                              href={`/products/${item.product.product_id}`}
                              className="text-sm font-semibold text-slate-900 hover:text-[#F85606]"
                            >
                              {item.product.product_name}
                            </Link>
                            <p className="text-xs text-slate-500">
                              {item.variant_label ? `${item.variant_label} • ` : ""}
                              {item.product.brand ? `${item.product.brand} • ` : ""}
                              {item.product.seller?.shop_name
                                ? `Sold by ${item.product.seller.shop_name} • `
                                : ""}
                              Qty: {item.quantity} × BDT {item.unit_price.toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {order.order_status === "Delivered" && !item.review && (
                            <button
                              onClick={() => setReviewItem(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <Star className="h-3.5 w-3.5" />
                              Write Verified Review
                            </button>
                          )}
                          {item.review && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                              <BadgeCheck className="h-3.5 w-3.5" />
                              Reviewed ({item.review.rating}★)
                            </span>
                          )}
                          {order.order_status === "Delivered" && !item.returns && (
                            <button
                              onClick={() => setReturnItem(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Request Return
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Transparent Step-by-Step Return & Refund Tracker */}
                      {item.returns && (
                        <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                              Return #{item.returns.return_id} — Refund BDT{" "}
                              {item.returns.refund_amount.toLocaleString()}
                            </p>
                            <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold text-[#F85606]">
                              {item.returns.return_status}
                            </span>
                          </div>

                          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-6">
                            {RETURN_STEPS.map((step, idx) => {
                              const currentIdx = RETURN_STEPS.indexOf(item.returns!.return_status);
                              const completed =
                                item.returns!.return_status !== "Rejected" && idx <= currentIdx;
                              return (
                                <div
                                  key={step}
                                  className={`rounded-lg border p-2 text-center text-[11px] font-medium ${
                                    completed
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                      : "border-slate-100 bg-slate-50 text-slate-400"
                                  }`}
                                >
                                  <CheckCircle2
                                    className={`mx-auto mb-1 h-3.5 w-3.5 ${
                                      completed ? "text-emerald-600" : "text-slate-300"
                                    }`}
                                  />
                                  {step}
                                </div>
                              );
                            })}
                          </div>

                          {item.returns.history.length > 0 && (
                            <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5">
                              {item.returns.history.map((h) => (
                                <p key={h.history_id} className="text-xs text-slate-600">
                                  <span className="font-semibold text-slate-800">{h.status}:</span>{" "}
                                  {h.note}{" "}
                                  <span className="text-slate-400">
                                    ({new Date(h.changed_at).toLocaleString()})
                                  </span>
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">NextGen E-Commerce Invoice</h3>
                <p className="text-xs text-slate-500">
                  Order #{invoiceOrder.order_id} • NG-2026-
                  {String(invoiceOrder.order_id).padStart(4, "0")}
                </p>
              </div>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F85606] px-3 py-1.5 text-xs font-semibold text-white print:hidden"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs text-slate-600">
              <p>
                <strong>Customer:</strong> {user.name} ({user.email})
              </p>
              <p>
                <strong>Shipping Address:</strong> {invoiceOrder.shipping_address}
              </p>
              <p>
                <strong>Order Date:</strong> {new Date(invoiceOrder.order_date).toLocaleString()}
              </p>
              {invoiceOrder.payments[0] && (
                <p>
                  <strong>Payment:</strong> {invoiceOrder.payments[0].payment_method} (
                  {invoiceOrder.payments[0].payment_status}) • TXN:{" "}
                  {invoiceOrder.payments[0].transaction_id}
                </p>
              )}
            </div>

            <table className="mt-4 w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2">Item</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoiceOrder.order_items.map((it) => (
                  <tr key={it.order_item_id}>
                    <td className="py-2 font-medium text-slate-900">{it.product.product_name}</td>
                    <td className="py-2">{it.quantity}</td>
                    <td className="py-2 text-right">
                      BDT {(it.quantity * it.unit_price).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 flex justify-between border-t border-slate-200 pt-3 text-sm font-bold text-slate-900">
              <span>Total Amount</span>
              <span>BDT {invoiceOrder.total_amount.toLocaleString()}</span>
            </div>

            <div className="mt-5 flex justify-end print:hidden">
              <button
                onClick={() => setInvoiceOrder(null)}
                className="rounded-lg border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={submitReview}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Write Verified Review</h3>
            <p className="text-xs text-slate-500">{reviewItem.product.product_name}</p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-600">Rating (1–5)</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Stars
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-600">Your Feedback</label>
              <textarea
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your honest experience..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewItem(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#F85606] px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Return Modal */}
      {returnItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={submitReturn}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
          >
            <h3 className="text-lg font-bold text-slate-900">Request Product Return</h3>
            <p className="text-xs text-slate-500">{returnItem.product.product_name}</p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-600">
                Reason for Return
              </label>
              <textarea
                required
                rows={3}
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                placeholder="Describe the defect, damage, or issue..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReturnItem(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#F85606] px-4 py-2 text-xs font-semibold text-white"
              >
                Submit Return Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
