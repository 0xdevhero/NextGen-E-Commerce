"use client";

import { useEffect, useState } from "react";
import { Check, EyeOff } from "lucide-react";

interface FlaggedReview {
  review_id: number;
  rating: number;
  comment: string;
  flag_reason: string | null;
  moderation_status: string;
  user: { name: string; email: string };
  product: { product_name: string };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<FlaggedReview[]>([]);

  const load = async () => {
    const res = await fetch("/api/admin/reviews", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setReviews(d.reviews || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const moderate = async (review_id: number, action: "approved" | "hidden") => {
    const res = await fetch("/api/admin/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ review_id, action }),
    });
    if (res.ok) load();
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h1 className="text-lg font-extrabold text-slate-900">Review Moderation Queue</h1>
        <p className="text-xs text-slate-500">
          Reported reviews stay visible until an admin explicitly hides them.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          No flagged reviews in queue.
        </div>
      ) : (
        reviews.map((r) => (
          <div
            key={r.review_id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-xs"
          >
            <div>
              <p className="font-bold text-slate-900">
                {r.product.product_name} — {r.rating} ⭐ ({r.moderation_status})
              </p>
              <p className="mt-1 text-slate-700">&ldquo;{r.comment}&rdquo;</p>
              <p className="mt-1 text-[11px] text-amber-700">
                By {r.user.name} • Flag reason: {r.flag_reason || "Reported"}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => moderate(r.review_id, "approved")}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                onClick={() => moderate(r.review_id, "hidden")}
                className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Hide
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
