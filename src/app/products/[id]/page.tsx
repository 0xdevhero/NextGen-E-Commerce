"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Flag,
  ShoppingCart,
  Star,
  Store,
  Minus,
  Plus,
  Heart,
  Truck,
  ShieldCheck,
  MessageCircleQuestion,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

interface VariantItem {
  variant_id: number;
  sku: string;
  label: string;
  price_delta: number;
  stock_quantity: number;
}

interface QuestionItem {
  question_id: number;
  question: string;
  answer: string | null;
  created_at: string;
  user: { name: string };
  seller: { shop_name: string } | null;
}

interface ReviewItem {
  review_id: number;
  rating: number;
  comment: string;
  verified_purchase: boolean;
  review_date: string;
  user: { name: string };
}

interface ProductDetail {
  product_id: number;
  product_name: string;
  brand: string | null;
  tags: string | null;
  description: string;
  price: number;
  flash_sale_price: number | null;
  is_flash_sale: boolean;
  stock_quantity: number;
  image_url: string | null;
  category_name: string;
  avgRating: number;
  reviewCount: number;
  ratingBreakdown: Array<{ star: number; count: number; pct: number }>;
  seller: { seller_id: number; shop_name: string; contact: string; is_verified: boolean };
  variants: VariantItem[];
  questions: QuestionItem[];
  reviews: ReviewItem[];
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { addToCart, liveStock, user } = useApp();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<
    Array<{ product_id: number; product_name: string; price: number; image_url: string | null }>
  >([]);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [questionText, setQuestionText] = useState("");
  const [qaMsg, setQaMsg] = useState("");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [addedMsg, setAddedMsg] = useState("");
  const [flagMsg, setFlagMsg] = useState("");

  useEffect(() => {
    fetch(`/api/products/${id}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const prod: ProductDetail | null = d.product ?? null;
        setProduct(prod);
        if (prod?.variants?.length) {
          setSelectedVariantId(prod.variants[0].variant_id);
        }
        if (prod?.category_name) {
          fetch(`/api/products?category=${encodeURIComponent(prod.category_name)}`, {
            cache: "no-store",
          })
            .then((r) => r.json())
            .then((rel) => {
              setRelated(
                (rel.products ?? [])
                  .filter((p: { product_id: number }) => p.product_id !== prod.product_id)
                  .slice(0, 3)
              );
            })
            .catch(() => {});
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="mx-auto max-w-5xl p-8 text-sm text-slate-500">Loading product...</div>;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-5xl p-8">
        <p className="text-slate-700">Product not found.</p>
        <Link href="/" className="mt-3 inline-block text-sm font-semibold text-[#F85606]">
          ← Back to Shop
        </Link>
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.variant_id === selectedVariantId) ?? null;

  const basePrice =
    product.is_flash_sale && product.flash_sale_price ? product.flash_sale_price : product.price;
  const displayPrice = basePrice + (activeVariant?.price_delta ?? 0);
  const currentStock = activeVariant
    ? activeVariant.stock_quantity
    : liveStock[product.product_id] ?? product.stock_quantity;
  const outOfStock = currentStock <= 0;

  const handleAdd = () => {
    if (outOfStock) return;
    addToCart(
      {
        product_id: product.product_id,
        variant_id: activeVariant?.variant_id ?? null,
        variant_label: activeVariant?.label ?? null,
        product_name: product.product_name,
        price: displayPrice,
        image_url: product.image_url,
        max_stock: currentStock,
      },
      qty
    );
    setAddedMsg("Added to cart!");
    setTimeout(() => setAddedMsg(""), 2000);
  };

  const toggleWishlist = async () => {
    if (!user) return;
    const res = await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: product.product_id }),
    });
    if (res.ok) {
      const data = await res.json();
      setSaved(Boolean(data.saved));
    }
  };

  const submitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setQaMsg("");
    const res = await fetch("/api/questions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: product.product_id, question: questionText }),
    });
    const data = await res.json();
    if (res.ok) {
      setProduct((prev) =>
        prev ? { ...prev, questions: [data.question, ...prev.questions] } : null
      );
      setQuestionText("");
      setQaMsg("Question posted! The seller will be notified.");
    } else {
      setQaMsg(data.error || "Failed to post question.");
    }
  };

  const handleFlagReview = async (reviewId: number) => {
    if (!user) {
      setFlagMsg("Please sign in to report a review.");
      return;
    }
    const res = await fetch(`/api/reviews/${reviewId}/flag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Flagged by customer for admin review" }),
    });
    if (res.ok) {
      setFlagMsg("Review reported for administrator moderation.");
    }
  };

  const visibleReviews = starFilter
    ? product.reviews.filter((r) => r.rating === starFilter)
    : product.reviews;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Shop
      </Link>

      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2">
        <div className="overflow-hidden rounded-xl bg-slate-50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={product.image_url || "/api/product-image"}
            alt={product.product_name}
            className="h-80 w-full object-cover"
          />
        </div>

        <div className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {product.category_name} {product.brand ? `• ${product.brand}` : ""}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  outOfStock
                    ? "bg-red-50 text-red-700"
                    : currentStock <= 3
                    ? "bg-amber-50 text-amber-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {outOfStock ? "Out of Stock" : `${currentStock} units live in stock`}
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-bold text-slate-900">{product.product_name}</h1>

            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {product.avgRating > 0 ? product.avgRating : "No ratings"}
              </span>
              <span className="text-slate-500">({product.reviewCount} verified reviews)</span>
              <Link
                href={`/shop/${product.seller.seller_id}`}
                className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:underline"
              >
                <Store className="h-3.5 w-3.5" />
                <span>{product.seller.shop_name}</span>
                {product.seller.is_verified && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <BadgeCheck className="h-3 w-3" />
                    Verified
                  </span>
                )}
              </Link>
            </div>

            <div className="mt-4 flex items-baseline gap-2.5">
              <p className="text-2xl font-bold text-[#F85606]">
                BDT {displayPrice.toLocaleString()}
              </p>
              {product.is_flash_sale && product.flash_sale_price && (
                <span className="text-sm text-slate-400 line-through">
                  BDT {(product.price + (activeVariant?.price_delta ?? 0)).toLocaleString()}
                </span>
              )}
            </div>

            {/* Product Variants Selector */}
            {product.variants.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Select Option ({activeVariant?.sku})
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      key={v.variant_id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantId(v.variant_id);
                        setQty(1);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        selectedVariantId === v.variant_id
                          ? "border-[#F85606] bg-orange-50 text-[#F85606]"
                          : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {v.label} ({v.stock_quantity} left)
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Delivery & Guarantee */}
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-slate-500" />
                <span>Dhaka 1–2 Days • Free Standard</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>7-Day Transparent Return</span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-5">
            <div className="inline-flex items-center rounded-xl border border-slate-300 bg-white">
              <button
                type="button"
                disabled={outOfStock || qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3 py-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-10 text-center text-sm font-semibold text-slate-900">
                {qty}
              </span>
              <button
                type="button"
                disabled={outOfStock || qty >= currentStock}
                onClick={() => setQty((q) => Math.min(currentStock, q + 1))}
                className="px-3 py-2.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              disabled={outOfStock}
              onClick={handleAdd}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F85606] px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:bg-slate-200 disabled:text-slate-500"
            >
              <ShoppingCart className="h-4 w-4" />
              {outOfStock ? "Out of Stock" : "Add to Cart"}
            </button>
            {user && (
              <button
                type="button"
                onClick={toggleWishlist}
                className="rounded-xl border border-slate-300 p-2.5 hover:bg-slate-50"
                title="Save to Wishlist"
              >
                <Heart
                  className={`h-5 w-5 ${saved ? "fill-[#F85606] text-[#F85606]" : "text-slate-400"}`}
                />
              </button>
            )}
          </div>
          {addedMsg && <p className="mt-2 text-xs font-semibold text-emerald-600">{addedMsg}</p>}

          {/* Prominent Seller Profile Card */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-[#F85606]">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900">
                    {product.seller.shop_name}
                  </span>
                  {product.seller.is_verified && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <BadgeCheck className="h-3 w-3" />
                      Verified Seller
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">Contact: {product.seller.contact}</p>
              </div>
            </div>
            <Link
              href={`/shop/${product.seller.seller_id}`}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-[#F85606] hover:text-[#F85606]"
            >
              Visit Seller Profile →
            </Link>
          </div>
        </div>
      </div>

      {/* Product Description Section (Before Q&A and Reviews) */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Product Description</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">{product.description}</p>
        {product.tags && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {product.tags.split(",").map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
              >
                #{tag.trim()}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Customer Q&A Section */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <MessageCircleQuestion className="h-5 w-5 text-[#F85606]" />
          <h2 className="text-lg font-bold text-slate-900">
            Questions & Answers ({product.questions.length})
          </h2>
        </div>

        {user ? (
          <form onSubmit={submitQuestion} className="mt-4 flex gap-2">
            <input
              type="text"
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Ask the seller about warranty, sizing, or delivery..."
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#F85606] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Ask Question
            </button>
          </form>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            <Link href="/login" className="font-semibold text-[#F85606] hover:underline">
              Sign in
            </Link>{" "}
            to ask a question about this product.
          </p>
        )}

        {qaMsg && <p className="mt-2 text-xs font-medium text-emerald-700">{qaMsg}</p>}

        <div className="mt-4 space-y-3">
          {product.questions.length === 0 ? (
            <p className="text-xs text-slate-500">No questions asked yet.</p>
          ) : (
            product.questions.map((q) => (
              <div key={q.question_id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm">
                <p className="font-semibold text-slate-900">
                  Q: {q.question}{" "}
                  <span className="text-xs font-normal text-slate-400">— {q.user.name}</span>
                </p>
                {q.answer ? (
                  <p className="mt-1.5 text-xs text-slate-700">
                    <span className="font-semibold text-blue-700">
                      A ({q.seller?.shop_name || "Seller"}):
                    </span>{" "}
                    {q.answer}
                  </p>
                ) : (
                  <p className="mt-1 text-xs italic text-slate-400">Awaiting seller response...</p>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Verified Reviews & Rating Breakdown Section */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Verified Customer Reviews</h2>
            <p className="text-xs text-slate-500">
              Only customers with Delivered orders can submit reviews.
            </p>
          </div>
          <Link
            href="/orders"
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Write Review from My Orders
          </Link>
        </div>

        {/* 5-Star Rating Breakdown Bar */}
        <div className="mt-5 grid grid-cols-1 gap-6 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
          <div className="flex flex-col justify-center">
            <p className="text-3xl font-bold text-slate-900">
              {product.avgRating > 0 ? product.avgRating : "0.0"}
              <span className="text-base font-normal text-slate-400"> / 5</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">{product.reviewCount} Verified Reviews</p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            {product.ratingBreakdown.map((rb) => (
              <button
                key={rb.star}
                type="button"
                onClick={() => setStarFilter(starFilter === rb.star ? null : rb.star)}
                className="flex w-full items-center gap-2 text-xs hover:opacity-80"
              >
                <span className="w-8 text-left font-semibold text-slate-700">{rb.star}★</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-amber-400"
                    style={{ width: `${rb.pct}%` }}
                  />
                </div>
                <span className="w-8 text-right text-slate-500">{rb.count}</span>
              </button>
            ))}
          </div>
        </div>

        {flagMsg && (
          <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
            {flagMsg}
          </div>
        )}

        <div className="mt-5 space-y-4">
          {visibleReviews.length === 0 ? (
            <p className="text-sm text-slate-500">No verified reviews matching this filter.</p>
          ) : (
            visibleReviews.map((r) => (
              <div key={r.review_id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{r.user.name}</span>
                    {r.verified_purchase && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                        <BadgeCheck className="h-3 w-3" />
                        Verified Purchase
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">
                      {new Date(r.review_date).toLocaleDateString()}
                    </span>
                    <button
                      onClick={() => handleFlagReview(r.review_id)}
                      className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-600"
                      title="Report suspicious review"
                    >
                      <Flag className="h-3 w-3" />
                      Flag
                    </button>
                  </div>
                </div>
                <div className="mt-1 flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < r.rating ? "fill-amber-400 text-amber-400" : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-2 text-sm text-slate-700">{r.comment}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Related Products</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {related.map((rp) => (
              <Link
                key={rp.product_id}
                href={`/products/${rp.product_id}`}
                className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition hover:shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={rp.image_url || "/api/product-image"}
                  alt={rp.product_name}
                  className="h-32 w-full object-cover"
                />
                <div className="bg-white p-3">
                  <p className="line-clamp-1 text-xs font-semibold text-slate-900">
                    {rp.product_name}
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#F85606]">
                    BDT {rp.price.toLocaleString()}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
