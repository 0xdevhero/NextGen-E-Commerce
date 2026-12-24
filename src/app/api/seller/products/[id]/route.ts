import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastStockUpdate } from "@/lib/stock-events";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Seller access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const productId = Number(id);
    const seller = await prisma.seller.findUnique({ where: { user_id: session.userId } });
    if (!seller) {
      return NextResponse.json({ error: "Seller not found." }, { status: 404 });
    }

    const existing = await prisma.product.findUnique({ where: { product_id: productId } });
    if (!existing || existing.seller_id !== seller.seller_id) {
      return NextResponse.json({ error: "Product not found or forbidden." }, { status: 404 });
    }

    const body = await req.json();
    const data: {
      price?: number;
      stock_quantity?: number;
      product_name?: string;
      tags?: string;
    } = {};

    if (body.price !== undefined) {
      const p = Number(body.price);
      if (Number.isNaN(p) || p < 0) {
        return NextResponse.json({ error: "Invalid price." }, { status: 400 });
      }
      data.price = p;
    }

    if (body.stock_quantity !== undefined) {
      const s = Number(body.stock_quantity);
      if (!Number.isInteger(s) || s < 0) {
        return NextResponse.json({ error: "Stock must be a non-negative integer." }, { status: 400 });
      }
      data.stock_quantity = s;
    }

    if (body.product_name !== undefined) {
      data.product_name = String(body.product_name).trim();
    }
    if (body.tags !== undefined) {
      data.tags = String(body.tags).trim();
    }

    const updated = await prisma.product.update({
      where: { product_id: productId },
      data,
    });

    if (data.stock_quantity !== undefined) {
      broadcastStockUpdate(updated.product_id, updated.stock_quantity);
    }

    return NextResponse.json({ product: updated });
  } catch (err) {
    console.error("PATCH /api/seller/products/[id] error:", err);
    return NextResponse.json({ error: "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Seller access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const productId = Number(id);
    const seller = await prisma.seller.findUnique({ where: { user_id: session.userId } });
    if (!seller) {
      return NextResponse.json({ error: "Seller not found." }, { status: 404 });
    }

    const existing = await prisma.product.findUnique({ where: { product_id: productId } });
    if (!existing || existing.seller_id !== seller.seller_id) {
      return NextResponse.json({ error: "Product not found or forbidden." }, { status: 404 });
    }

    await prisma.product.delete({ where: { product_id: productId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/seller/products/[id] error:", err);
    return NextResponse.json(
      { error: "Cannot delete product with existing order history." },
      { status: 409 }
    );
  }
}
