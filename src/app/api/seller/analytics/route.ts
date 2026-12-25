import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "seller" && session.role !== "admin")) {
    return NextResponse.json({ error: "Seller access required." }, { status: 403 });
  }

  const seller = await prisma.seller.findUnique({
    where: { user_id: session.userId },
    include: {
      products: {
        include: {
          order_items: {
            include: {
              order: { select: { order_id: true, order_date: true, order_status: true } },
            },
          },
          questions: { where: { answer: null }, select: { question_id: true } },
          reviews: { where: { moderation_status: "approved" }, select: { rating: true } },
        },
      },
    },
  });

  if (!seller) {
    return NextResponse.json({ error: "Seller profile not found." }, { status: 404 });
  }

  const totalProducts = seller.products.length;
  const outOfStockProducts = seller.products.filter((p) => p.stock_quantity === 0).length;
  const activeProducts = totalProducts - outOfStockProducts;
  const lowStockProducts = seller.products
    .filter((p) => p.stock_quantity <= 5)
    .map((p) => ({
      product_id: p.product_id,
      product_name: p.product_name,
      stock_quantity: p.stock_quantity,
    }));

  let totalUnitsSold = 0;
  let grossRevenue = 0;
  let ratingSum = 0;
  let ratingCount = 0;
  let unansweredQuestions = 0;
  const packOrderIds = new Set<number>();

  const productPerf = seller.products.map((p) => {
    let units = 0;
    let rev = 0;
    for (const oi of p.order_items) {
      if (oi.order.order_status !== "Cancelled" && oi.item_status !== "Cancelled") {
        units += oi.quantity;
        rev += oi.quantity * oi.unit_price;
      }
      if (oi.order.order_status === "Confirmed" && oi.item_status === "Confirmed") {
        packOrderIds.add(oi.order.order_id);
      }
    }
    totalUnitsSold += units;
    grossRevenue += rev;
    unansweredQuestions += p.questions.length;
    for (const r of p.reviews) {
      ratingSum += r.rating;
      ratingCount += 1;
    }

    return {
      product_id: p.product_id,
      product_name: p.product_name,
      unitsSold: units,
      revenue: rev,
      stock_quantity: p.stock_quantity,
    };
  });

  const topSellingProducts = productPerf
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  const commissionRate = seller.commission_rate ?? 0.05;
  const netEarnings = Math.round(grossRevenue * (1 - commissionRate));

  return NextResponse.json({
    seller: {
      seller_id: seller.seller_id,
      shop_name: seller.shop_name,
      city: seller.city,
      is_verified: seller.is_verified,
      commission_rate: commissionRate,
    },
    stats: {
      totalProducts,
      activeProducts,
      outOfStockProducts,
      totalUnitsSold,
      grossRevenue,
      netEarnings,
      ordersToPack: packOrderIds.size,
      unansweredQuestions,
      avgRating: ratingCount > 0 ? Number((ratingSum / ratingCount).toFixed(1)) : 0,
      ratingCount,
    },
    lowStockProducts,
    topSellingProducts,
  });
}
