import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastStockUpdate } from "@/lib/stock-events";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    const orderId = Number(id);

    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { order_items: true, payments: true },
    });

    if (!order || (order.user_id !== session.userId && session.role !== "admin")) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    if (!["Pending", "Confirmed"].includes(order.order_status)) {
      return NextResponse.json(
        { error: "Only Pending or Confirmed orders can be cancelled." },
        { status: 400 }
      );
    }

    const restoredStocks: Array<{ productId: number; stockQuantity: number }> = [];

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { order_id: orderId },
        data: { order_status: "Cancelled" },
      });

      for (const item of order.order_items) {
        const updatedProduct = await tx.product.update({
          where: { product_id: item.product_id },
          data: { stock_quantity: { increment: item.quantity } },
          select: { product_id: true, stock_quantity: true },
        });
        restoredStocks.push({
          productId: updatedProduct.product_id,
          stockQuantity: updatedProduct.stock_quantity,
        });
      }

      const paidAmount = order.payments
        .filter((p) => p.payment_status === "Paid")
        .reduce((sum, p) => sum + p.amount, 0);

      if (paidAmount > 0) {
        await tx.payment.updateMany({
          where: { order_id: orderId, payment_status: "Paid" },
          data: { payment_status: "Refunded" },
        });
        await tx.user.update({
          where: { user_id: order.user_id },
          data: { wallet_balance: { increment: paidAmount } },
        });
      }
    });

    for (const s of restoredStocks) {
      broadcastStockUpdate(s.productId, s.stockQuantity);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("POST /api/orders/[id]/cancel error:", err);
    return NextResponse.json({ error: "Failed to cancel order." }, { status: 500 });
  }
}
