import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const where = session.role === "admin" ? {} : { user_id: session.userId };
  const tickets = await prisma.supportTicket.findMany({
    where,
    include: {
      user: { select: { name: true, email: true, role: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json({ tickets });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to submit a ticket." }, { status: 401 });
    }

    const body = await req.json();
    const subject = String(body.subject ?? "").trim();
    const message = String(body.message ?? "").trim();
    const rawOrderId = body.order_id ? Number(body.order_id) : null;

    if (!subject || !message) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
    }

    let verifiedOrderId: number | null = null;
    if (rawOrderId !== null) {
      if (!Number.isInteger(rawOrderId) || rawOrderId <= 0) {
        return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
      }
      const ownedOrder = await prisma.order.findFirst({
        where: { order_id: rawOrderId, user_id: session.userId },
        select: { order_id: true },
      });
      if (!ownedOrder) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      verifiedOrderId = ownedOrder.order_id;
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        user_id: session.userId,
        order_id: verifiedOrderId,
        subject,
        message,
        status: "Open",
      },
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support error:", err);
    return NextResponse.json({ error: "Failed to create support ticket." }, { status: 500 });
  }
}
