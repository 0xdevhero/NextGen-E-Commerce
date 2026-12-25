import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const where = session.role === "admin" ? {} : { user_id: session.userId };

  const returns = await prisma.returnRequest.findMany({
    where,
    include: {
      user: { select: { name: true, email: true } },
      order_item: {
        include: {
          product: { select: { product_name: true, brand: true } },
          order: { select: { order_id: true, order_date: true } },
        },
      },
      history: { orderBy: { changed_at: "asc" } },
    },
    orderBy: { request_date: "desc" },
  });

  return NextResponse.json({ returns });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to request a return." }, { status: 401 });
    }

    const body = await req.json();
    const orderItemId = Number(body.order_item_id);
    const reason = String(body.reason ?? "").trim();

    if (!Number.isInteger(orderItemId) || !reason) {
      return NextResponse.json({ error: "Order item and reason are required." }, { status: 400 });
    }

    const orderItem = await prisma.orderItem.findUnique({
      where: { order_item_id: orderItemId },
      include: {
        order: { include: { order_items: true } },
        returns: true,
      },
    });

    if (!orderItem || orderItem.order.user_id !== session.userId) {
      return NextResponse.json({ error: "Order item not found." }, { status: 404 });
    }

    if (orderItem.order.order_status !== "Delivered") {
      return NextResponse.json(
        { error: "Returns can only be requested for Delivered orders." },
        { status: 400 }
      );
    }

    if (orderItem.returns) {
      return NextResponse.json(
        { error: "A return request already exists for this item." },
        { status: 409 }
      );
    }

    const itemGross = orderItem.unit_price * orderItem.quantity;
    const orderSubtotal = orderItem.order.order_items.reduce(
      (sum, oi) => sum + oi.unit_price * oi.quantity,
      0
    );
    const discountShare =
      orderItem.order.discount_amount > 0 && orderSubtotal > 0
        ? (itemGross / orderSubtotal) * orderItem.order.discount_amount
        : 0;
    const refundAmount = Math.max(0, Math.round(itemGross - discountShare));

    const created = await prisma.returnRequest.create({
      data: {
        order_item_id: orderItemId,
        user_id: session.userId,
        reason,
        return_status: "Request Submitted",
        refund_amount: refundAmount,
        history: {
          create: {
            status: "Request Submitted",
            note: "Return request submitted by customer.",
          },
        },
      },
      include: { history: true },
    });

    return NextResponse.json({ returnRequest: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/returns error:", err);
    return NextResponse.json({ error: "Failed to submit return request." }, { status: 500 });
  }
}
