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

    const products = seller.products.map((p) => {
      const reviewCount = p.reviews.length;
      const sum = p.reviews.reduce((s, r) => s + r.rating, 0);
      totalReviews += reviewCount;
      ratingSum += sum;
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
      };
    });

    return NextResponse.json({
      seller: {
        seller_id: seller.seller_id,
        shop_name: seller.shop_name,
        contact: seller.contact,
        description: seller.description,
        is_verified: seller.is_verified,
        avgRating: totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(1)) : 0,
        totalReviews,
      },
      products,
    });
  } catch (err) {
    console.error("GET /api/shop/[id] error:", err);
    return NextResponse.json({ error: "Failed to load storefront." }, { status: 500 });
  }
}
