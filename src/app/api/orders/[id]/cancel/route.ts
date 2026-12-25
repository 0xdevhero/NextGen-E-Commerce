import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { broadcastStockUpdate } from "@/lib/stock-events";

class CancelError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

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
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { order_items: true, payments: true },
    });

    if (!order || (order.user_id !== session.userId && session.role !== "admin")) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const restoredStocks: Array<{ productId: number; stockQuantity: number }> = [];

    await prisma.$transaction(async (tx) => {
      const claimed = await tx.order.updateMany({
        where: {
          order_id: orderId,
          order_status: { in: ["Pending", "Confirmed"] },
        },
        data: { order_status: "Cancelled" },
      });

      if (claimed.count === 0) {
        throw new CancelError("Only Pending or Confirmed orders can be cancelled.", 409);
      }

      for (const item of order.order_items) {
        if (item.variant_label) {
          await tx.productVariant.updateMany({
            where: { product_id: item.product_id, label: item.variant_label },
            data: { stock_quantity: { increment: item.quantity } },
          });
        }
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
        await tx.walletTransaction.create({
          data: {
            user_id: order.user_id,
            type: "CREDIT",
            amount: paidAmount,
            description: `Refund for cancelled Order #${orderId}`,
          },
        });
      }
    });

    for (const s of restoredStocks) {
      broadcastStockUpdate(s.productId, s.stockQuantity);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof CancelError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/orders/[id]/cancel error:", err);
    return NextResponse.json({ error: "Failed to cancel order." }, { status: 500 });
  }
}
