"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { BadgeCheck, Star, Store, Phone } from "lucide-react";

interface ShopData {
  seller: {
    seller_id: number;
    shop_name: string;
    contact: string;
    description: string | null;
    is_verified: boolean;
    avgRating: number;
    totalReviews: number;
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

  useEffect(() => {
    fetch(`/api/shop/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="mx-auto max-w-6xl p-8 text-sm text-slate-500">Loading storefront...</div>;
  }

  if (!data) {
    return <div className="mx-auto max-w-6xl p-8 text-sm text-slate-600">Storefront not found.</div>;
  }

  const { seller, products } = data;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Store className="h-7 w-7" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">{seller.shop_name}</h1>
                {seller.is_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified Seller
                  </span>
                )}
              </div>
              {seller.description && (
                <p className="mt-1 text-sm text-slate-600">{seller.description}</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {seller.avgRating > 0 ? `${seller.avgRating} (${seller.totalReviews} reviews)` : "New Shop"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" />
                  {seller.contact}
                </span>
                <span>{products.length} Products Listed</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <h2 className="mt-8 text-lg font-bold text-slate-900">Store Catalog</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => {
          const displayPrice =
            p.is_flash_sale && p.flash_sale_price ? p.flash_sale_price : p.price;
          return (
            <Link
              key={p.product_id}
              href={`/products/${p.product_id}`}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.image_url || "/api/product-image"}
                alt={p.product_name}
                className="h-40 w-full object-cover bg-slate-50"
              />
              <div className="p-4">
                <p className="text-[11px] font-semibold uppercase text-slate-400">
                  {p.brand || p.category_name}
                </p>
                <p className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900">
                  {p.product_name}
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-base font-bold text-[#F85606]">
                    BDT {displayPrice.toLocaleString()}
                  </span>
                  {p.is_flash_sale && p.flash_sale_price && (
                    <span className="text-xs text-slate-400 line-through">
                      BDT {p.price.toLocaleString()}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
