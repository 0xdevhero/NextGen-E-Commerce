"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Plus, Trash2, Store, PackageCheck, MessageCircleQuestion } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface SellerProduct {
  product_id: number;
  product_name: string;
  brand: string | null;
  tags: string | null;
  price: number;
  stock_quantity: number;
  category: { category_name: string };
}

interface Category {
  category_id: number;
  category_name: string;
}

interface SellerOrderItem {
  order_item_id: number;
  quantity: number;
  unit_price: number;
  product: { product_name: string };
  order: {
    order_id: number;
    order_date: string;
    order_status: string;
    user: { name: string };
  };
}

interface SellerQuestion {
  question_id: number;
  question: string;
  answer: string | null;
  product: { product_name: string };
  user: { name: string };
}

export default function SellerPage() {
  const { user } = useApp();
  const [tab, setTab] = useState<"catalog" | "orders" | "qa">("catalog");
  const [shopName, setShopName] = useState("");
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orderItems, setOrderItems] = useState<SellerOrderItem[]>([]);
  const [questions, setQuestions] = useState<SellerQuestion[]>([]);
  const [answerDrafts, setAnswerDrafts] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    product_name: "",
    brand: "",
    tags: "",
    description: "",
    category_id: "",
    price: "",
    stock_quantity: "10",
    variant_label: "",
  });

  const loadData = useCallback(async () => {
    const res = await fetch("/api/seller/products", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setShopName(data.seller?.shop_name ?? "Seller Center");
      setProducts(data.products ?? []);
      setCategories(data.categories ?? []);
      setOrderItems(data.orderItems ?? []);
      setQuestions(data.questions ?? []);
      if (data.categories?.length && !form.category_id) {
        setForm((f) => ({ ...f, category_id: String(data.categories[0].category_id) }));
      }
    }
  }, [form.category_id]);

  const sellerId = user?.role === "seller" ? user.user_id : null;
  useEffect(() => {
    if (sellerId) {
      loadData();
    }
  }, [sellerId, loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/seller/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg("Product published to your storefront!");
      setForm((f) => ({
        ...f,
        product_name: "",
        brand: "",
        tags: "",
        description: "",
        price: "",
        stock_quantity: "10",
        variant_label: "",
      }));
      loadData();
    } else {
      setMsg(data.error || "Failed to add product.");
    }
  };

  const updateStock = async (productId: number, newStock: number) => {
    if (newStock < 0) return;
    const res = await fetch(`/api/seller/products/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stock_quantity: newStock }),
    });
    if (res.ok) {
      setMsg(`Live stock updated for Product #${productId} (broadcast via SSE).`);
      loadData();
    }
  };

  const deleteProduct = async (productId: number) => {
    const res = await fetch(`/api/seller/products/${productId}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      setMsg("Product deleted.");
      loadData();
    } else {
      setMsg(data.error || "Could not delete product.");
    }
  };

  const packOrder = async (orderId: number) => {
    const res = await fetch(`/api/seller/orders/${orderId}/pack`, { method: "PATCH" });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Order #${orderId} marked as Packed — customer notified!`);
      loadData();
    } else {
      setMsg(data.error || "Could not pack order.");
    }
  };

  const submitAnswer = async (questionId: number) => {
    const answer = (answerDrafts[questionId] ?? "").trim();
    if (!answer) return;
    const res = await fetch(`/api/seller/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    });
    if (res.ok) {
      setMsg("Answer published and customer notified!");
      loadData();
    }
  };

  if (!user || user.role !== "seller") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600">
          Seller access required. Please sign in via the Seller Center portal.
        </p>
        <Link
          href="/seller/login"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
        >
          <Store className="h-4 w-4" />
          Go to Seller Center Login
        </Link>
      </div>
    );
  }

  const lowStockCount = products.filter((p) => p.stock_quantity <= 3).length;
  const pendingPackCount = orderItems.filter((o) => o.order.order_status === "Confirmed").length;
  const unansweredCount = questions.filter((q) => !q.answer).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Store className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{shopName} — Seller Center</h1>
            <p className="text-sm text-slate-500">
              Manage catalog, variants, order fulfillment, and customer Q&A.
            </p>
          </div>
        </div>
        {user.seller?.seller_id && (
          <Link
            href={`/shop/${user.seller.seller_id}`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            View Public Storefront →
          </Link>
        )}
      </div>

      {/* Seller KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Listed Products</p>
          <p className="mt-1 text-xl font-bold text-slate-900">{products.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Low Stock Alerts</p>
          <p className="mt-1 text-xl font-bold text-amber-600">{lowStockCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Ready to Pack</p>
          <p className="mt-1 text-xl font-bold text-[#F85606]">{pendingPackCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Unanswered Q&A</p>
          <p className="mt-1 text-xl font-bold text-blue-600">{unansweredCount}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: "catalog", label: `Catalog & Stock (${products.length})`, icon: Store },
          { id: "orders", label: `Order Fulfillment (${orderItems.length})`, icon: PackageCheck },
          { id: "qa", label: `Customer Q&A (${questions.length})`, icon: MessageCircleQuestion },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-blue-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {msg && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-800">
          {msg}
        </div>
      )}

      {tab === "catalog" && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreate}
            className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3.5"
          >
            <h2 className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
              <Plus className="h-4 w-4 text-[#F85606]" />
              Add New Product
            </h2>

            <input
              type="text"
              required
              placeholder="Product Name"
              value={form.product_name}
              onChange={(e) => setForm({ ...form, product_name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Brand (e.g., Samsung)"
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.category_name}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              placeholder="Tags (comma separated: wireless, audio)"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <input
              type="text"
              placeholder="Optional Variant (e.g., Black / 128GB)"
              value={form.variant_label}
              onChange={(e) => setForm({ ...form, variant_label: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                required
                min={1}
                placeholder="Price (BDT)"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                min={0}
                placeholder="Stock Qty"
                value={form.stock_quantity}
                onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <textarea
              required
              rows={3}
              placeholder="Product description..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <button
              type="submit"
              className="w-full rounded-xl bg-[#F85606] py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Publish Product
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm overflow-x-auto">
            <h2 className="text-base font-bold text-slate-900">Your Products</h2>
            <table className="mt-4 w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">Price</th>
                  <th className="py-2 pr-3">Live Stock</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p.product_id}>
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-slate-900">{p.product_name}</p>
                      <p className="text-xs text-slate-500">{p.category.category_name}</p>
                    </td>
                    <td className="py-3 pr-3 font-medium">BDT {p.price.toLocaleString()}</td>
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => updateStock(p.product_id, p.stock_quantity - 1)}
                          className="h-6 w-6 rounded border border-slate-300 text-xs font-bold hover:bg-slate-100"
                        >
                          -
                        </button>
                        <span className="min-w-8 text-center font-semibold">
                          {p.stock_quantity}
                        </span>
                        <button
                          onClick={() => updateStock(p.product_id, p.stock_quantity + 1)}
                          className="h-6 w-6 rounded border border-slate-300 text-xs font-bold hover:bg-slate-100"
                        >
                          +
                        </button>
                      </div>
                    </td>
                    <td className="py-3">
                      <button
                        onClick={() => deleteProduct(p.product_id)}
                        className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">Shop Order Fulfillment</h2>
          {orderItems.map((oi) => (
            <div
              key={oi.order_item_id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
            >
              <div>
                <span className="font-bold text-slate-900">Order #{oi.order.order_id}</span> —{" "}
                {oi.product.product_name} (×{oi.quantity})
                <p className="text-slate-500">Buyer: {oi.order.user.name}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-white px-2.5 py-1 font-semibold text-slate-700 border border-slate-200">
                  {oi.order.order_status}
                </span>
                {oi.order.order_status === "Confirmed" && (
                  <button
                    onClick={() => packOrder(oi.order.order_id)}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
                  >
                    Mark Packed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "qa" && (
        <div className="mt-6 space-y-3">
          {questions.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No customer questions yet.
            </div>
          ) : (
            questions.map((q) => (
              <div
                key={q.question_id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2"
              >
                <p className="text-xs font-semibold text-slate-500">{q.product.product_name}</p>
                <p className="text-sm font-bold text-slate-900">
                  Q: {q.question}{" "}
                  <span className="font-normal text-xs text-slate-400">({q.user.name})</span>
                </p>
                {q.answer ? (
                  <p className="text-xs text-emerald-700 font-medium">Answered: {q.answer}</p>
                ) : (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Write your answer..."
                      value={answerDrafts[q.question_id] ?? ""}
                      onChange={(e) =>
                        setAnswerDrafts((prev) => ({ ...prev, [q.question_id]: e.target.value }))
                      }
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                    />
                    <button
                      onClick={() => submitAnswer(q.question_id)}
                      className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
