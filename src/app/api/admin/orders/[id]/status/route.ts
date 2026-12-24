import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_STATUSES = new Set([
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Delivered",
  "Cancelled",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const orderId = Number(id);
    const body = await req.json();
    const status = String(body.order_status ?? "");

    if (!VALID_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid order status." }, { status: 400 });
    }

    const updated = await prisma.order.update({
      where: { order_id: orderId },
      data: { order_status: status },
    });

    await prisma.notification.create({
      data: {
        user_id: updated.user_id,
        title: `Order #${orderId} is now ${status}`,
        message: `Your order status was updated to ${status}.`,
        link: "/orders",
      },
    });

    return NextResponse.json({ order: updated });
  } catch (err) {
    console.error("PATCH /api/admin/orders/[id]/status error:", err);
    return NextResponse.json({ error: "Failed to update order status." }, { status: 500 });
  }
}
