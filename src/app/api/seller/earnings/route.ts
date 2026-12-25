import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "seller" && session.role !== "admin")) {
    return NextResponse.json({ error: "Seller access required." }, { status: 403 });
  }

  const seller = await prisma.seller.findUnique({
    where: { user_id: session.userId },
    include: {
      products: {
        include: {
          order_items: {
            include: { order: { select: { order_status: true } } },
          },
        },
      },
      payouts: { orderBy: { requested_at: "desc" } },
    },
  });

  if (!seller) {
    return NextResponse.json({ error: "Seller not found." }, { status: 404 });
  }

  let grossRevenue = 0;
  for (const p of seller.products) {
    for (const oi of p.order_items) {
      if (oi.order.order_status === "Delivered") {
        grossRevenue += oi.quantity * oi.unit_price;
      }
    }
  }

  const commissionRate = seller.commission_rate ?? 0.05;
  const netEarnings = Math.round(grossRevenue * (1 - commissionRate));
  const totalRequestedOrPaid = seller.payouts
    .filter((p) => p.status !== "REJECTED")
    .reduce((sum, p) => sum + p.amount, 0);
  const availableBalance = Math.max(0, netEarnings - totalRequestedOrPaid);

  return NextResponse.json({
    grossRevenue,
    commissionRate,
    netEarnings,
    availableBalance,
    payouts: seller.payouts,
  });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Seller access required." }, { status: 403 });
    }

    const seller = await prisma.seller.findUnique({
      where: { user_id: session.userId },
      include: {
        products: {
          include: {
            order_items: { include: { order: { select: { order_status: true } } } },
          },
        },
        payouts: true,
      },
    });
    if (!seller) {
      return NextResponse.json({ error: "Seller not found." }, { status: 404 });
    }

    const body = await req.json();
    const amount = Number(body.amount);
    const note = String(body.note ?? "").trim();

    let grossRevenue = 0;
    for (const p of seller.products) {
      for (const oi of p.order_items) {
        if (oi.order.order_status === "Delivered") {
          grossRevenue += oi.quantity * oi.unit_price;
        }
      }
    }
    const netEarnings = Math.round(grossRevenue * (1 - (seller.commission_rate ?? 0.05)));
    const used = seller.payouts
      .filter((p) => p.status !== "REJECTED")
      .reduce((sum, p) => sum + p.amount, 0);
    const available = Math.max(0, netEarnings - used);

    if (!Number.isFinite(amount) || amount <= 0 || amount > available) {
      return NextResponse.json(
        { error: `Amount must be between 1 and BDT ${available.toLocaleString()}.` },
        { status: 400 }
      );
    }

    const payout = await prisma.sellerPayout.create({
      data: {
        seller_id: seller.seller_id,
        amount,
        status: "PENDING",
        note: note || "Seller payout request",
      },
    });

    return NextResponse.json({ payout }, { status: 201 });
  } catch (err) {
    console.error("POST /api/seller/earnings error:", err);
    return NextResponse.json({ error: "Failed to request payout." }, { status: 500 });
  }
}
