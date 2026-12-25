import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const [orders, productCount, pendingReturns, openTickets, flaggedReviews, users] =
    await Promise.all([
      prisma.order.findMany({
        where: { order_status: { not: "Cancelled" } },
        select: { total_amount: true },
      }),
      prisma.product.count(),
      prisma.returnRequest.count({
        where: { return_status: { notIn: ["Completed", "Rejected"] } },
      }),
      prisma.supportTicket.count({
        where: { status: { notIn: ["Resolved", "RESOLVED", "CLOSED"] } },
      }),
      prisma.review.count({
        where: { OR: [{ is_flagged: true }, { moderation_status: "flagged" }] },
      }),
      prisma.user.findMany({
        select: {
          user_id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          wallet_balance: true,
          created_at: true,
          seller: { select: { shop_name: true } },
        },
        orderBy: { user_id: "asc" },
      }),
    ]);

  const totalRevenue = orders.reduce((sum, o) => sum + o.total_amount, 0);

  return NextResponse.json({
    metrics: {
      gmv: totalRevenue,
      totalOrders: orders.length,
      totalUsers: users.length,
      flaggedReviews,
      pendingReturns,
      openTickets,
    },
    stats: {
      totalRevenue,
      totalOrders: orders.length,
      productCount,
      pendingReturns,
      openTickets,
    },
    users,
  });
}
