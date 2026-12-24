import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "seller") {
    return NextResponse.json({ error: "Seller access required." }, { status: 403 });
  }

  const seller = await prisma.seller.findUnique({
    where: { user_id: session.userId },
  });

  if (!seller) {
    return NextResponse.json({ error: "Seller profile not found." }, { status: 404 });
  }

  const [products, categories, orderItems, questions] = await Promise.all([
    prisma.product.findMany({
      where: { seller_id: seller.seller_id },
      include: { category: true, variants: true },
      orderBy: { created_at: "desc" },
    }),
    prisma.category.findMany({ orderBy: { category_name: "asc" } }),
    prisma.orderItem.findMany({
      where: { product: { seller_id: seller.seller_id } },
      include: {
        product: { select: { product_name: true } },
        order: {
          select: {
            order_id: true,
            order_date: true,
            order_status: true,
            user: { select: { name: true } },
          },
        },
      },
      orderBy: { order_item_id: "desc" },
    }),
    prisma.productQuestion.findMany({
      where: { product: { seller_id: seller.seller_id } },
      include: {
        product: { select: { product_name: true } },
        user: { select: { name: true } },
      },
      orderBy: { created_at: "desc" },
    }),
  ]);

  return NextResponse.json({ seller, products, categories, orderItems, questions });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Seller access required." }, { status: 403 });
    }

    const seller = await prisma.seller.findUnique({
      where: { user_id: session.userId },
    });
    if (!seller) {
      return NextResponse.json({ error: "Seller profile not found." }, { status: 404 });
    }

    const body = await req.json();
    const product_name = String(body.product_name ?? "").trim();
    const brand = String(body.brand ?? "").trim() || null;
    const tags = String(body.tags ?? "").trim() || null;
    const description = String(body.description ?? "").trim();
    const category_id = Number(body.category_id);
    const price = Number(body.price);
    const stock_quantity = Number(body.stock_quantity);
    const is_flash_sale = Boolean(body.is_flash_sale);
    const flash_sale_price = body.flash_sale_price ? Number(body.flash_sale_price) : null;
    const variantLabel = String(body.variant_label ?? "").trim();

    if (
      !product_name ||
      !description ||
      !Number.isInteger(category_id) ||
      Number.isNaN(price) ||
      price < 0 ||
      !Number.isInteger(stock_quantity) ||
      stock_quantity < 0
    ) {
      return NextResponse.json({ error: "Invalid product details." }, { status: 400 });
    }

    const category = await prisma.category.findUnique({ where: { category_id } });
    if (!category) {
      return NextResponse.json({ error: "Category not found." }, { status: 404 });
    }

    const catShort = category.category_name.split(" ")[0];
    const image_url = `/api/product-image?title=${encodeURIComponent(
      product_name.slice(0, 22)
    )}&cat=${encodeURIComponent(catShort)}&brand=${encodeURIComponent(brand || seller.shop_name)}`;

    const product = await prisma.product.create({
      data: {
        seller_id: seller.seller_id,
        category_id,
        product_name,
        brand,
        tags,
        description,
        price,
        is_flash_sale,
        flash_sale_price,
        stock_quantity,
        image_url,
        ...(variantLabel
          ? {
              variants: {
                create: {
                  sku: `SKU-${Date.now().toString().slice(-6)}`,
                  label: variantLabel,
                  price_delta: 0,
                  stock_quantity,
                },
              },
            }
          : {}),
      },
      include: { category: true, variants: true },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err) {
    console.error("POST /api/seller/products error:", err);
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}
