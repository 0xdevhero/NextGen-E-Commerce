import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const productId = Number(id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { product_id: productId },
      include: {
        category: true,
        seller: { select: { seller_id: true, shop_name: true, contact: true, is_verified: true } },
        variants: { orderBy: { variant_id: "asc" } },
        questions: {
          include: {
            user: { select: { name: true } },
            seller: { select: { shop_name: true } },
          },
          orderBy: { created_at: "desc" },
        },
        reviews: {
          where: { moderation_status: "approved" },
          include: {
            user: { select: { name: true } },
          },
          orderBy: { review_date: "desc" },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    const reviewCount = product.reviews.length;
    const avgRating =
      reviewCount > 0
        ? Number(
            (product.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1)
          )
        : 0;

    const ratingBreakdown = [5, 4, 3, 2, 1].map((star) => {
      const count = product.reviews.filter((r) => r.rating === star).length;
      const pct = reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
      return { star, count, pct };
    });

    return NextResponse.json({
      product: {
        ...product,
        category_name: product.category.category_name,
        avgRating,
        reviewCount,
        ratingBreakdown,
      },
    });
  } catch (err) {
    console.error("GET /api/products/[id] error:", err);
    return NextResponse.json({ error: "Failed to fetch product." }, { status: 500 });
  }
}
