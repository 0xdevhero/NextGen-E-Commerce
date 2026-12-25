"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Star,
  RotateCcw,
  ShoppingCart,
  CheckCircle2,
  SlidersHorizontal,
  Minus,
  Plus,
  Heart,
  Zap,
  Clock,
  BadgeCheck,
  Store,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface ProductItem {
  product_id: number;
  product_name: string;
  brand: string | null;
  tags: string | null;
  description: string;
  price: number;
  flash_sale_price: number | null;
  is_flash_sale: boolean;
  effectivePrice: number;
  stock_quantity: number;
  image_url: string | null;
  category_name: string;
  seller_id: number;
  shop_name: string;
  seller_verified?: boolean;
  variantCount: number;
  avgRating: number;
  reviewCount: number;
}

interface Category {
  category_id: number;
  category_name: string;
}

export default function HomePage() {
  const { user, cart, addToCart, updateQty, liveStock } = useApp();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [showSuggest, setShowSuggest] = useState(false);
  const [category, setCategory] = useState("");
  const [brand, setBrand] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [minRating, setMinRating] = useState("");
  const [inStock, setInStock] = useState(false);
  const [flashSaleOnly, setFlashSaleOnly] = useState(false);
  const [sort, setSort] = useState("relevance");
  const [addedId, setAddedId] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(4 * 3600 + 23 * 60 + 45);

  useEffect(() => {
    const iv = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(iv);
  }, []);

  const formatTimer = (sec: number) => {
    const h = String(Math.floor(sec / 3600)).padStart(2, "0");
    const m = String(Math.floor((sec % 3600) / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (category) params.set("category", category);
      if (brand) params.set("brand", brand);
      if (minPrice) params.set("minPrice", minPrice);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (minRating) params.set("minRating", minRating);
      if (inStock) params.set("inStock", "true");
      if (flashSaleOnly) params.set("flashSale", "true");
      if (sort) params.set("sort", sort);

      const res = await fetch(`/api/products?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      setProducts(data.products ?? []);
      if (data.categories) setCategories(data.categories);
      if (data.brands) setBrands(data.brands);
    } finally {
      setLoading(false);
    }
  }, [query, category, brand, minPrice, maxPrice, minRating, inStock, flashSaleOnly, sort]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts();
    }, 160);
    return () => clearTimeout(timer);
  }, [fetchProducts]);

  const userId = user?.user_id;
  useEffect(() => {
    if (!userId) {
      setSavedIds(new Set());
      return;
    }
    fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const ids = new Set<number>(
          (d.items ?? []).map((i: { product: { product_id: number } }) => i.product.product_id)
        );
        setSavedIds(ids);
      })
      .catch(() => {});
  }, [userId]);

  const toggleWishlist = async (productId: number) => {
    if (!user) return;
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: productId }),
    });
    if (res.ok) {
      const data = await res.json();
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (data.saved) next.add(productId);
        else next.delete(productId);
        return next;
      });
    }
  };

  const resetFilters = () => {
    setQuery("");
    setCategory("");
    setBrand("");
    setMinPrice("");
    setMaxPrice("");
    setMinRating("");
    setInStock(false);
    setFlashSaleOnly(false);
    setSort("relevance");
  };

  const handleAdd = (p: ProductItem, currentStock: number) => {
    if (currentStock <= 0) return;
    addToCart(
      {
        product_id: p.product_id,
        product_name: p.product_name,
        price: p.effectivePrice,
        image_url: p.image_url,
        max_stock: currentStock,
      },
      1
    );
    setAddedId(p.product_id);
    setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 space-y-5">
      {/* Luxury Editorial Liquid Glass Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-stone-800 bg-stone-950 p-7 text-stone-50 shadow-lg sm:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-amber-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-stone-700/30 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <BadgeCheck className="h-3.5 w-3.5" />
              Curated Marketplace • Atomic Stock • Instant Wallet Refunds
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Curated Quality, Verified at Every Step
            </h1>
            <p className="text-sm leading-relaxed text-stone-300">
              Every review comes from a delivered order, every flash-sale drop is protected by
              database-level locking, and every return is tracked transparently.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-medium text-stone-200">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 backdrop-blur-md">
                <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" />
                Delivered-Only Reviews
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 backdrop-blur-md">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                Real-Time Stock Lock
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 backdrop-blur-md">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                7-Day Wallet Refunds
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-xl lg:items-end">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                <Zap className="h-3.5 w-3.5" />
                Flash Sale
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-stone-950/70 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
                <Clock className="h-3.5 w-3.5" />
                {formatTimer(secondsLeft)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFlashSaleOnly((f) => !f)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                flashSaleOnly
                  ? "bg-white text-stone-950 hover:bg-stone-100"
                  : "bg-amber-700 text-white hover:bg-amber-600"
              }`}
            >
              {flashSaleOnly ? "Showing Flash Deals ✓" : "Explore Flash Deals →"}
            </button>
          </div>
        </div>
      </section>

      {/* Clean Search Header with Live Auto-Suggest */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggest(true);
              }}
              placeholder='Smart fuzzy search (try "earbuds", "smasung", or "organic")...'
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-[#F85606] focus:bg-white focus:outline-none"
            />

            {showSuggest && query.trim().length > 1 && products.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Instant Suggestions
                </p>
                {products.slice(0, 5).map((sp) => (
                  <Link
                    key={sp.product_id}
                    href={`/products/${sp.product_id}`}
                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs hover:bg-orange-50"
                  >
                    <span className="font-medium text-slate-800">{sp.product_name}</span>
                    <span className="font-bold text-[#F85606]">
                      BDT {sp.effectivePrice.toLocaleString()}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 focus:border-[#F85606] focus:outline-none"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </div>
        </div>

        {/* Category Quick-Tabs (Smooth Horizontal Scroll) */}
        {categories.length > 0 && (
          <div className="mt-3 flex snap-x gap-2 overflow-x-auto border-t border-slate-100 pt-3 pb-1">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === ""
                  ? "bg-stone-900 text-white shadow-xs"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200"
              }`}
            >
              All Products
            </button>
            {categories.map((c) => (
              <button
                key={c.category_id}
                type="button"
                onClick={() => setCategory(c.category_name)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  category === c.category_name
                    ? "bg-stone-900 text-white shadow-xs"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                {c.category_name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Filter Sidebar */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-[#F85606]" />
              Filters
            </h2>
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#F85606]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-[#F85606] focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_name}>
                    {c.category_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Brand
              </label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-[#F85606] focus:outline-none"
              >
                <option value="">All Brands</option>
                {brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Price Range (BDT)
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-[#F85606] focus:outline-none"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm focus:border-[#F85606] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Minimum Rating
              </label>
              <select
                value={minRating}
                onChange={(e) => setMinRating(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-[#F85606] focus:outline-none"
              >
                <option value="">Any Rating</option>
                <option value="4">4★ & above</option>
                <option value="3">3★ & above</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center gap-2 pt-1">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => setInStock(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#F85606]"
              />
              <span className="text-sm font-medium text-slate-700">In Stock Only</span>
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <section className="lg:col-span-3">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
              <p className="text-base font-semibold text-slate-800">No matching products found</p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing filters or using a broader keyword.
              </p>
              <button
                onClick={resetFilters}
                className="mt-4 rounded-lg bg-[#F85606] px-4 py-2 text-sm font-semibold text-white"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p) => {
                const currentStock = liveStock[p.product_id] ?? p.stock_quantity;
                const outOfStock = currentStock <= 0;

                return (
                  <div
                    key={p.product_id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition-all duration-300 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-[0_12px_28px_rgba(0,0,0,0.08)]"
                  >
                    <div>
                      <div className="relative overflow-hidden bg-slate-50">
                        <Link href={`/products/${p.product_id}`} className="block overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.image_url || "/api/product-image"}
                            alt={p.product_name}
                            className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </Link>
                        {p.is_flash_sale && (
                          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-[#F85606] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            <Zap className="h-3 w-3" />
                            Flash Sale
                          </span>
                        )}
                        {user && (
                          <button
                            type="button"
                            onClick={() => toggleWishlist(p.product_id)}
                            title={
                              savedIds.has(p.product_id) ? "Remove from Wishlist" : "Save to Wishlist"
                            }
                            className="absolute right-2.5 top-2.5 rounded-full bg-white/90 p-1.5 shadow-sm hover:bg-white"
                          >
                            <Heart
                              className={`h-4 w-4 ${
                                savedIds.has(p.product_id)
                                  ? "fill-[#F85606] text-[#F85606]"
                                  : "text-slate-400"
                              }`}
                            />
                          </button>
                        )}
                      </div>

                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {p.brand || p.category_name}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              outOfStock
                                ? "bg-red-50 text-red-700"
                                : currentStock <= 3
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {outOfStock ? "Out of Stock" : `${currentStock} in stock`}
                          </span>
                        </div>

                        <Link
                          href={`/products/${p.product_id}`}
                          className="mt-1.5 block line-clamp-2 text-sm font-semibold text-slate-900 hover:text-[#F85606]"
                        >
                          {p.product_name}
                        </Link>

                        <Link
                          href={`/shop/${p.seller_id}`}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#F85606]"
                        >
                          <Store className="h-3 w-3" />
                          <span>{p.shop_name}</span>
                          {p.seller_verified && (
                            <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                          )}
                        </Link>

                        <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            <span className="font-semibold text-slate-700">
                              {p.avgRating > 0 ? p.avgRating : "New"}
                            </span>
                            <span>({p.reviewCount})</span>
                          </span>
                          {p.variantCount > 0 && (
                            <span className="text-[11px] text-slate-400">
                              {p.variantCount} options
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                      <div>
                        <span className="text-base font-bold text-slate-900">
                          BDT {p.effectivePrice.toLocaleString()}
                        </span>
                        {p.is_flash_sale && p.flash_sale_price && (
                          <span className="ml-1.5 text-xs text-slate-400 line-through">
                            {p.price.toLocaleString()}
                          </span>
                        )}
                      </div>

                      {p.variantCount > 0 ? (
                        <Link
                          href={`/products/${p.product_id}`}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-[#F85606] hover:text-[#F85606]"
                        >
                          Select Option
                        </Link>
                      ) : (
                        (() => {
                          const cartItem = cart.find(
                            (c) => c.product_id === p.product_id && !c.variant_id
                          );
                          if (cartItem && !outOfStock) {
                            return (
                              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQty(p.product_id, cartItem.quantity - 1, null)
                                  }
                                  className="rounded-l-lg px-2 py-1 text-slate-600 hover:bg-slate-200"
                                  aria-label="Decrease quantity"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="min-w-7 text-center text-xs font-bold text-slate-900">
                                  {cartItem.quantity}
                                </span>
                                <button
                                  type="button"
                                  disabled={cartItem.quantity >= currentStock}
                                  onClick={() =>
                                    updateQty(p.product_id, cartItem.quantity + 1, null)
                                  }
                                  className="rounded-r-lg px-2 py-1 text-slate-600 hover:bg-slate-200 disabled:opacity-40"
                                  aria-label="Increase quantity"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            );
                          }
                          return (
                            <button
                              disabled={outOfStock}
                              onClick={() => handleAdd(p, currentStock)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500"
                            >
                              {addedId === p.product_id ? (
                                <>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Added
                                </>
                              ) : (
                                <>
                                  <ShoppingCart className="h-3.5 w-3.5" />
                                  Add
                                </>
                              )}
                            </button>
                          );
                        })()
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Platform Trust & Guarantees Showcase */}
      <section className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "Verified Purchases Only",
            desc: "Reviews are unlocked only after order delivery — zero fake ratings.",
          },
          {
            title: "Atomic Stock Locking",
            desc: "Concurrent flash-sale checkouts never oversell inventory.",
          },
          {
            title: "Transparent Refunds",
            desc: "Track returns step by step with instant NextGen Wallet credits.",
          },
          {
            title: "Unified Support Desk",
            desc: "Dedicated support agents for both buyers and verified sellers.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <h3 className="text-xs font-extrabold text-emerald-700">{item.title}</h3>
            <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
