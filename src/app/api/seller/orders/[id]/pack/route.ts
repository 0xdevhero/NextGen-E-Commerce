import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Seller access required." }, { status: 403 });
    }

    const seller = await prisma.seller.findUnique({ where: { user_id: session.userId } });
    if (!seller) {
      return NextResponse.json({ error: "Seller not found." }, { status: 404 });
    }

    const { id } = await context.params;
    const orderId = Number(id);

    const order = await prisma.order.findUnique({
      where: { order_id: orderId },
      include: { order_items: { include: { product: true } } },
    });

    const sellerItems = order?.order_items.filter((oi) => oi.product.seller_id === seller.seller_id) ?? [];
    if (!order || sellerItems.length === 0) {
      return NextResponse.json({ error: "Order not found for your shop." }, { status: 404 });
    }

    if (order.order_status !== "Confirmed") {
      return NextResponse.json(
        { error: "Only Confirmed orders can be marked as Packed." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.orderItem.updateMany({
        where: {
          order_id: orderId,
          order_item_id: { in: sellerItems.map((i) => i.order_item_id) },
        },
        data: { item_status: "Packed" },
      });

      const remainingUnpacked = await tx.orderItem.count({
        where: { order_id: orderId, item_status: { not: "Packed" } },
      });

      const nextOrder =
        remainingUnpacked === 0
          ? await tx.order.update({
              where: { order_id: orderId },
              data: { order_status: "Packed" },
            })
          : order;

      await tx.notification.create({
        data: {
          user_id: order.user_id,
          title: `Order #${orderId} Packed`,
          message: `${seller.shop_name} has packed your items and they are ready for courier pickup.`,
          link: "/account/orders",
        },
      });

      return nextOrder;
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("PATCH /api/seller/orders/[id]/pack error:", err);
    return NextResponse.json({ error: "Failed to pack order." }, { status: 500 });
  }
}
