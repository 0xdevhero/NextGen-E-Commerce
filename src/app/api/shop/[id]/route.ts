import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const sellerId = Number(id);
    if (!Number.isInteger(sellerId) || sellerId <= 0) {
      return NextResponse.json({ error: "Invalid shop ID." }, { status: 400 });
    }

    const seller = await prisma.seller.findUnique({
      where: { seller_id: sellerId },
      include: {
        products: {
          include: {
            category: true,
            reviews: {
              where: { moderation_status: "approved" },
              select: { rating: true },
            },
            order_items: {
              where: { order: { order_status: { not: "Cancelled" } } },
              select: { quantity: true },
            },
            questions: {
              select: { answer: true },
            },
          },
          orderBy: { created_at: "desc" },
        },
      },
    });

    if (!seller) {
      return NextResponse.json({ error: "Storefront not found." }, { status: 404 });
    }

    let totalReviews = 0;
    let ratingSum = 0;
    let totalSold = 0;
    let totalQuestions = 0;
    let answeredQuestions = 0;

    const products = seller.products.map((p) => {
      const reviewCount = p.reviews.length;
      const sum = p.reviews.reduce((s, r) => s + r.rating, 0);
      const soldCount = p.order_items.reduce((s, oi) => s + oi.quantity, 0);
      totalReviews += reviewCount;
      ratingSum += sum;
      totalSold += soldCount;
      totalQuestions += p.questions.length;
      answeredQuestions += p.questions.filter((q) => Boolean(q.answer)).length;

      return {
        product_id: p.product_id,
        product_name: p.product_name,
        brand: p.brand,
        price: p.price,
        flash_sale_price: p.flash_sale_price,
        is_flash_sale: p.is_flash_sale,
        stock_quantity: p.stock_quantity,
        image_url: p.image_url,
        category_name: p.category.category_name,
        avgRating: reviewCount > 0 ? Number((sum / reviewCount).toFixed(1)) : 0,
        reviewCount,
        soldCount,
      };
    });

    const qaResponseRate =
      totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 100;

    return NextResponse.json({
      seller: {
        seller_id: seller.seller_id,
        shop_name: seller.shop_name,
        contact: seller.contact,
        description: seller.description,
        city: seller.city,
        logo_url: seller.logo_url,
        banner_url: seller.banner_url,
        is_verified: seller.is_verified,
        created_at: seller.created_at,
        avgRating: totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : 0,
        totalReviews,
        totalProducts: products.length,
        totalSold,
        qaResponseRate,
      },
      products,
    });
  } catch (err) {
    console.error("GET /api/shop/[id] error:", err);
    return NextResponse.json({ error: "Failed to load storefront." }, { status: 500 });
  }
}
