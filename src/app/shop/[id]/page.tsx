"use client";

import { useEffect, useMemo, useState, use } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Star,
  Store,
  Phone,
  MapPin,
  Package,
  ShoppingBag,
  MessageSquare,
  Search,
} from "lucide-react";

interface ShopData {
  seller: {
    seller_id: number;
    shop_name: string;
    contact: string;
    description: string | null;
    city: string;
    logo_url: string | null;
    banner_url: string | null;
    is_verified: boolean;
    created_at: string;
    avgRating: number;
    totalReviews: number;
    totalProducts: number;
    totalSold: number;
    qaResponseRate: number;
  };
  products: Array<{
    product_id: number;
    product_name: string;
    brand: string | null;
    price: number;
    flash_sale_price: number | null;
    is_flash_sale: boolean;
    stock_quantity: number;
    image_url: string | null;
    category_name: string;
    avgRating: number;
    reviewCount: number;
    soldCount: number;
  }>;
}

export default function SellerStorefrontPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [data, setData] = useState<ShopData | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<"newest" | "best_selling" | "price_asc" | "top_rated">("newest");

  useEffect(() => {
    fetch(`/api/shop/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [id]);

  const categories = useMemo(() => {
    if (!data) return [];
    return Array.from(new Set(data.products.map((p) => p.category_name))).sort();
  }, [data]);

  const filteredProducts = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const list = data.products.filter((p) => {
      if (category !== "all" && p.category_name !== category) return false;
      if (q && !p.product_name.toLowerCase().includes(q) && !(p.brand || "").toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sort === "best_selling") list.sort((a, b) => b.soldCount - a.soldCount);
    else if (sort === "price_asc") {
      list.sort(
        (a, b) =>
          (a.is_flash_sale && a.flash_sale_price ? a.flash_sale_price : a.price) -
          (b.is_flash_sale && b.flash_sale_price ? b.flash_sale_price : b.price)
      );
    } else if (sort === "top_rated") list.sort((a, b) => b.avgRating - a.avgRating);

    return list;
  }, [data, query, category, sort]);

  if (loading) {
    return <div className="mx-auto max-w-6xl p-8 text-sm text-slate-500">Loading seller profile...</div>;
  }

  if (!data) {
    return <div className="mx-auto max-w-6xl p-8 text-sm text-slate-600">Storefront not found.</div>;
  }

  const { seller } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      {/* Seller Profile Header Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-28 bg-gradient-to-r from-slate-900 via-slate-800 to-[#F85606]" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-orange-50 text-[#F85606] shadow-md">
                {seller.logo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={seller.logo_url}
                    alt={seller.shop_name}
                    className="h-full w-full rounded-xl object-cover"
                  />
                ) : (
                  <Store className="h-9 w-9" />
                )}
              </div>
              <div className="pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900">{seller.shop_name}</h1>
                  {seller.is_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified Seller
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {seller.description || "Official verified storefront on NextGen E-Commerce."}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {seller.city}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5" />
                    {seller.contact}
                  </span>
                  <span>
                    Member since {new Date(seller.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Store Metrics */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                Store Rating
              </div>
              <p className="mt-1 text-lg font-extrabold text-slate-900">
                {seller.avgRating} / 5{" "}
                <span className="text-xs font-normal text-slate-400">
                  ({seller.totalReviews})
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Package className="h-3.5 w-3.5 text-blue-600" />
                Products
              </div>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{seller.totalProducts}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <ShoppingBag className="h-3.5 w-3.5 text-emerald-600" />
                Units Sold
              </div>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{seller.totalSold}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <MessageSquare className="h-3.5 w-3.5 text-purple-600" />
                Q&A Response
              </div>
              <p className="mt-1 text-lg font-extrabold text-slate-900">{seller.qaResponseRate}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Storefront Search & Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-52">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search in ${seller.shop_name}...`}
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-[#F85606] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as "newest" | "best_selling" | "price_asc" | "top_rated")
            }
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium"
          >
            <option value="newest">Newest</option>
            <option value="best_selling">Best Selling</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="top_rated">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Seller Products Grid */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Products from {seller.shop_name} ({filteredProducts.length})
        </h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((p) => {
            const effective = p.is_flash_sale && p.flash_sale_price ? p.flash_sale_price : p.price;
            return (
              <Link
                key={p.product_id}
                href={`/products/${p.product_id}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-[#F85606]"
              >
                <div className="relative h-44 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.image_url || "/api/product-image"}
                    alt={p.product_name}
                    className="h-full w-full object-cover"
                  />
                  {p.is_flash_sale && (
                    <span className="absolute left-3 top-3 rounded-full bg-[#F85606] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      FLASH SALE
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{p.brand || p.category_name}</span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {p.avgRating} ({p.reviewCount})
                    </span>
                  </div>
                  <h3 className="mt-1 font-bold text-slate-900 group-hover:text-[#F85606]">
                    {p.product_name}
                  </h3>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-base font-extrabold text-[#F85606]">
                      BDT {effective.toLocaleString()}
                    </span>
                    <span className="text-xs text-slate-500">
                      {p.stock_quantity > 0 ? `${p.stock_quantity} in stock` : "Out of stock"}
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
