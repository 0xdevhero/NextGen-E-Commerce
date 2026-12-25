"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  TrendingUp,
  ShoppingBag,
  AlertTriangle,
  DollarSign,
  MessageSquare,
  Star,
  ArrowRight,
} from "lucide-react";

interface AnalyticsData {
  seller: {
    seller_id: number;
    shop_name: string;
    city: string;
    is_verified: boolean;
    commission_rate: number;
  };
  stats: {
    totalProducts: number;
    activeProducts: number;
    outOfStockProducts: number;
    totalUnitsSold: number;
    grossRevenue: number;
    netEarnings: number;
    ordersToPack: number;
    unansweredQuestions: number;
    avgRating: number;
    ratingCount: number;
  };
  lowStockProducts: Array<{ product_id: number; product_name: string; stock_quantity: number }>;
  topSellingProducts: Array<{
    product_id: number;
    product_name: string;
    unitsSold: number;
    revenue: number;
    stock_quantity: number;
  }>;
}

export default function SellerOverviewPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    fetch("/api/seller/analytics", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
  }, []);

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
        Loading seller analytics...
      </div>
    );
  }

  const { seller, stats, lowStockProducts, topSellingProducts } = data;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">
            {seller.shop_name} — Analytics & Revenue
          </h1>
          <p className="text-xs text-slate-500">
            {seller.city} • Platform Commission: {Math.round(seller.commission_rate * 100)}% •{" "}
            {seller.is_verified ? "Verified Store" : "Pending Verification"}
          </p>
        </div>
        <Link
          href={`/shop/${seller.seller_id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          View Public Storefront <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <DollarSign className="h-4 w-4 text-emerald-600" />
            Total Revenue (Gross)
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            BDT {stats.grossRevenue.toLocaleString()}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700 font-semibold">
            Net Earnings: BDT {stats.netEarnings.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            Total Units Sold
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.totalUnitsSold}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">Across all non-cancelled orders</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Package className="h-4 w-4 text-[#F85606]" />
            Total Products
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.totalProducts}</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {stats.activeProducts} Active • {stats.outOfStockProducts} Out of stock
          </p>
        </div>

        <Link
          href="/seller/orders"
          className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 shadow-sm hover:border-[#F85606]"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F85606]">
            <ShoppingBag className="h-4 w-4" />
            Orders to Pack
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{stats.ordersToPack}</p>
          <p className="mt-0.5 text-[11px] font-semibold text-[#F85606]">Go to fulfillment →</p>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/seller/questions"
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-[#F85606]"
        >
          <div className="flex items-center gap-3">
            <MessageSquare className="h-5 w-5 text-purple-600" />
            <div>
              <p className="text-xs font-bold text-slate-900">Unanswered Customer Questions</p>
              <p className="text-[11px] text-slate-500">Reply quickly to boost conversion</p>
            </div>
          </div>
          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-700">
            {stats.unansweredQuestions}
          </span>
        </Link>

        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
            <div>
              <p className="text-xs font-bold text-slate-900">Store Rating</p>
              <p className="text-[11px] text-slate-500">Based on {stats.ratingCount} verified reviews</p>
            </div>
          </div>
          <span className="text-lg font-extrabold text-slate-900">{stats.avgRating} / 5</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Top Selling Products */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Top Selling Products</h2>
            <Link href="/seller/products" className="text-xs font-semibold text-[#F85606] hover:underline">
              Manage Products
            </Link>
          </div>
          {topSellingProducts.length === 0 ? (
            <p className="text-xs text-slate-500">No sales recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {topSellingProducts.map((p) => (
                <div
                  key={p.product_id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{p.product_name}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.unitsSold} sold • {p.stock_quantity} left
                    </p>
                  </div>
                  <span className="font-bold text-slate-900">BDT {p.revenue.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Low Stock Alerts (≤ 5 left)
          </h2>
          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-slate-500">All products are well stocked.</p>
          ) : (
            <div className="space-y-2">
              {lowStockProducts.map((p) => (
                <div
                  key={p.product_id}
                  className="flex items-center justify-between rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-semibold text-slate-900">{p.product_name}</span>
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                    {p.stock_quantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
