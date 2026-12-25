import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { scoreProductMatch } from "@/lib/search";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() ?? "";
    const category = searchParams.get("category")?.trim() ?? "";
    const brand = searchParams.get("brand")?.trim() ?? "";
    const minPrice = Number(searchParams.get("minPrice") || 0);
    const maxPrice = Number(searchParams.get("maxPrice") || 0);
    const minRating = Number(searchParams.get("minRating") || 0);
    const inStock = searchParams.get("inStock") === "true";
    const flashSale = searchParams.get("flashSale") === "true";
    const sort = searchParams.get("sort") || "relevance";

    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        include: {
          category: true,
          seller: { select: { seller_id: true, shop_name: true, is_verified: true } },
          variants: true,
          reviews: {
            where: { moderation_status: "approved" },
            select: { rating: true },
          },
        },
        orderBy: { created_at: "desc" },
      }),
      prisma.category.findMany({ orderBy: { category_name: "asc" } }),
    ]);

    const brands = Array.from(
      new Set(products.map((p) => p.brand).filter((b): b is string => Boolean(b)))
    ).sort();

    let enriched = products.map((p) => {
      const reviewCount = p.reviews.length;
      const avgRating =
        reviewCount > 0
          ? Number((p.reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount).toFixed(1))
          : 0;
      const relevanceScore = q
        ? scoreProductMatch(q, {
            product_name: p.product_name,
            brand: p.brand,
            tags: p.tags,
            description: p.description,
            categoryName: p.category.category_name,
          })
        : 1;

      const effectivePrice =
        p.is_flash_sale && p.flash_sale_price ? p.flash_sale_price : p.price;

      return {
        product_id: p.product_id,
        product_name: p.product_name,
        brand: p.brand,
        tags: p.tags,
        description: p.description,
        price: p.price,
        flash_sale_price: p.flash_sale_price,
        is_flash_sale: p.is_flash_sale,
        effectivePrice,
        stock_quantity: p.stock_quantity,
        image_url: p.image_url,
        category_id: p.category_id,
        category_name: p.category.category_name,
        seller_id: p.seller.seller_id,
        shop_name: p.seller.shop_name,
        seller_verified: p.seller.is_verified,
        variantCount: p.variants.length,
        avgRating,
        reviewCount,
        relevanceScore,
      };
    });

    if (q) {
      enriched = enriched.filter((p) => p.relevanceScore > 0);
    }
    if (category) {
      enriched = enriched.filter(
        (p) => p.category_name.toLowerCase() === category.toLowerCase()
      );
    }
    if (brand) {
      enriched = enriched.filter(
        (p) => (p.brand ?? "").toLowerCase() === brand.toLowerCase()
      );
    }
    if (minPrice > 0) {
      enriched = enriched.filter((p) => p.effectivePrice >= minPrice);
    }
    if (maxPrice > 0) {
      enriched = enriched.filter((p) => p.effectivePrice <= maxPrice);
    }
    if (minRating > 0) {
      enriched = enriched.filter((p) => p.avgRating >= minRating);
    }
    if (inStock) {
      enriched = enriched.filter((p) => p.stock_quantity > 0);
    }
    if (flashSale) {
      enriched = enriched.filter((p) => p.is_flash_sale);
    }

    if (sort === "price_asc") {
      enriched.sort((a, b) => a.effectivePrice - b.effectivePrice);
    } else if (sort === "price_desc") {
      enriched.sort((a, b) => b.effectivePrice - a.effectivePrice);
    } else if (sort === "rating") {
      enriched.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
    } else if (q) {
      enriched.sort((a, b) => b.relevanceScore - a.relevanceScore);
    }

    return NextResponse.json({
      products: enriched,
      categories,
      brands,
    });
  } catch (err) {
    console.error("GET /api/products error:", err);
    return NextResponse.json({ error: "Failed to load products." }, { status: 500 });
  }
}
