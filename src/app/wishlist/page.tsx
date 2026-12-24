"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Heart, ShoppingCart, Trash2 } from "lucide-react";
import { useApp } from "@/context/AppContext";

interface WishlistRow {
  wishlist_id: number;
  product: {
    product_id: number;
    product_name: string;
    brand: string | null;
    price: number;
    stock_quantity: number;
    image_url: string | null;
    category: { category_name: string };
    seller: { shop_name: string };
  };
}

export default function WishlistPage() {
  const { user, addToCart, liveStock } = useApp();
  const [items, setItems] = useState<WishlistRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.user_id;
  useEffect(() => {
    if (userId) loadWishlist();
    else setLoading(false);
  }, [userId, loadWishlist]);

  const removeItem = async (productId: number) => {
    await fetch("/api/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ product_id: productId }),
    });
    setItems((prev) => prev.filter((i) => i.product.product_id !== productId));
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center">
        <p className="text-sm text-slate-600">Please sign in to view your saved wishlist.</p>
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
      <div className="flex items-center gap-2.5">
        <Heart className="h-6 w-6 text-[#F85606]" />
        <h1 className="text-2xl font-bold text-slate-900">Saved Wishlist ({items.length})</h1>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-slate-500">Loading saved items...</p>
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-slate-700">No items saved in your wishlist yet.</p>
          <Link href="/" className="mt-3 inline-block text-sm font-semibold text-[#F85606]">
            Explore Products →
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ wishlist_id, product }) => {
            const stock = liveStock[product.product_id] ?? product.stock_quantity;
            return (
              <div
                key={wishlist_id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                <div>
                  <Link href={`/products/${product.product_id}`} className="block bg-slate-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={product.image_url || "/api/product-image"}
                      alt={product.product_name}
                      className="h-44 w-full object-cover"
                    />
                  </Link>
                  <div className="p-4">
                    <p className="text-xs text-slate-400">{product.brand || product.category.category_name}</p>
                    <Link
                      href={`/products/${product.product_id}`}
                      className="mt-1 block font-semibold text-slate-900 hover:text-[#F85606]"
                    >
                      {product.product_name}
                    </Link>
                    <p className="mt-2 text-base font-bold text-slate-900">
                      BDT {product.price.toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                  <button
                    disabled={stock <= 0}
                    onClick={() =>
                      addToCart({
                        product_id: product.product_id,
                        product_name: product.product_name,
                        price: product.price,
                        image_url: product.image_url,
                        max_stock: stock,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F85606] px-3 py-1.5 text-xs font-semibold text-white disabled:bg-slate-200 disabled:text-slate-500"
                  >
                    <ShoppingCart className="h-3.5 w-3.5" />
                    {stock <= 0 ? "Out of Stock" : "Add to Cart"}
                  </button>
                  <button
                    onClick={() => removeItem(product.product_id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Remove from Wishlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
