"use client";

import { useEffect, useState } from "react";
import { PlusCircle, Trash2 } from "lucide-react";

interface SellerProduct {
  product_id: number;
  product_name: string;
  brand: string | null;
  price: number;
  stock_quantity: number;
  category: { category_name: string };
}

export default function SellerProductsPage() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [categories, setCategories] = useState<Array<{ category_id: number; category_name: string }>>([]);
  const [showAdd, setShowAdd] = useState(false);

  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/seller/products", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setProducts(d.products || []);
      setCategories(d.categories || []);
      if (!categoryId && d.categories?.length > 0) {
        setCategoryId(String(d.categories[0].category_id));
      }
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/seller/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_name: name,
        brand,
        category_id: Number(categoryId),
        price: Number(price),
        stock_quantity: Number(stock),
        description,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setName("");
      setBrand("");
      setPrice("");
      setStock("");
      setDescription("");
      setShowAdd(false);
      setMsg("Product added!");
      load();
    } else {
      setMsg(d.error || "Failed to add product.");
    }
  };

  const updateProduct = async (id: number, patch: { price?: number; stock_quantity?: number }) => {
    const res = await fetch(`/api/seller/products/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setMsg("Product updated!");
      load();
    }
  };

  const deleteProduct = async (id: number) => {
    const res = await fetch(`/api/seller/products/${id}`, { method: "DELETE" });
    const d = await res.json();
    if (res.ok) {
      load();
    } else {
      setMsg(d.error || "Cannot delete product.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">Products & Stock</h1>
          <p className="text-xs text-slate-500">Add new products or update prices and stock inline.</p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#F85606] px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600"
        >
          <PlusCircle className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700">
          {msg}
        </div>
      )}

      {showAdd && (
        <form onSubmit={addProduct} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              placeholder="Product Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Brand"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.category_name}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              min={1}
              placeholder="Price (BDT)"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              type="number"
              required
              min={0}
              placeholder="Initial Stock"
              value={stock}
              onChange={(e) => setStock(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <textarea
            rows={2}
            required
            placeholder="Product description..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
          >
            Save Product
          </button>
        </form>
      )}

      <div className="space-y-2.5">
        {products.map((p) => (
          <div
            key={p.product_id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-xs"
          >
            <div>
              <p className="font-bold text-slate-900">{p.product_name}</p>
              <p className="text-[11px] text-slate-500">
                {p.category?.category_name} {p.brand ? `• ${p.brand}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1">
                <span className="text-slate-500">BDT</span>
                <input
                  type="number"
                  defaultValue={p.price}
                  onBlur={(e) => {
                    const val = Number(e.target.value);
                    if (val !== p.price && val >= 0) updateProduct(p.product_id, { price: val });
                  }}
                  className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold"
                />
              </label>
              <label className="flex items-center gap-1">
                <span className="text-slate-500">Stock</span>
                <input
                  type="number"
                  defaultValue={p.stock_quantity}
                  onBlur={(e) => {
                    const val = Number(e.target.value);
                    if (val !== p.stock_quantity && val >= 0)
                      updateProduct(p.product_id, { stock_quantity: val });
                  }}
                  className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold"
                />
              </label>
              <button
                onClick={() => deleteProduct(p.product_id)}
                className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                title="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
