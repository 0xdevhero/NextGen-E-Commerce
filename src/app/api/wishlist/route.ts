import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ items: [] });
  }

  const items = await prisma.wishlistItem.findMany({
    where: { user_id: session.userId },
    include: {
      product: {
        include: {
          category: true,
          seller: { select: { shop_name: true } },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to save items." }, { status: 401 });
    }

    const body = await req.json();
    const productId = Number(body.product_id);
    if (!Number.isInteger(productId) || productId <= 0) {
      return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
    }

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        user_id_product_id: {
          user_id: session.userId,
          product_id: productId,
        },
      },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { wishlist_id: existing.wishlist_id } });
      return NextResponse.json({ saved: false });
    }

    await prisma.wishlistItem.create({
      data: { user_id: session.userId, product_id: productId },
    });
    return NextResponse.json({ saved: true });
  } catch (err) {
    console.error("POST /api/wishlist error:", err);
    return NextResponse.json({ error: "Failed to update wishlist." }, { status: 500 });
  }
}
