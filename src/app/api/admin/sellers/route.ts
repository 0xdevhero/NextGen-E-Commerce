import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const [sellers, payouts] = await Promise.all([
    prisma.seller.findMany({
      include: {
        user: { select: { name: true, email: true } },
        _count: { select: { products: true } },
      },
      orderBy: { created_at: "desc" },
    }),
    prisma.sellerPayout.findMany({
      include: { seller: { select: { shop_name: true } } },
      orderBy: { requested_at: "desc" },
    }),
  ]);

  return NextResponse.json({ sellers, payouts });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();

    if (body.payout_id) {
      const payoutId = Number(body.payout_id);
      const status = String(body.status ?? "");
      if (!["PAID", "REJECTED"].includes(status)) {
        return NextResponse.json({ error: "Invalid payout status." }, { status: 400 });
      }
      const payout = await prisma.$transaction(async (tx) => {
        const p = await tx.sellerPayout.update({
          where: { payout_id: payoutId },
          data: { status, paid_at: status === "PAID" ? new Date() : null },
        });
        await tx.adminAuditLog.create({
          data: {
            admin_id: session.userId,
            action: `PAYOUT_${status}`,
            target_type: "SellerPayout",
            target_id: String(payoutId),
            meta: { amount: p.amount, sellerId: p.seller_id },
          },
        });
        return p;
      });
      return NextResponse.json({ payout });
    }

    const sellerId = Number(body.seller_id);
    if (!Number.isInteger(sellerId) || sellerId <= 0) {
      return NextResponse.json({ error: "Invalid seller ID." }, { status: 400 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = {};
    if (typeof body.is_verified === "boolean") data.is_verified = body.is_verified;
    if (body.commission_rate !== undefined) {
      const rate = Number(body.commission_rate);
      if (Number.isFinite(rate) && rate >= 0 && rate <= 0.5) {
        data.commission_rate = rate;
      }
    }

    const seller = await prisma.$transaction(async (tx) => {
      const s = await tx.seller.update({
        where: { seller_id: sellerId },
        data,
      });
      await tx.adminAuditLog.create({
        data: {
          admin_id: session.userId,
          action: "SELLER_UPDATED",
          target_type: "Seller",
          target_id: String(sellerId),
          meta: data,
        },
      });
      return s;
    });

    return NextResponse.json({ seller });
  } catch (err) {
    console.error("PATCH /api/admin/sellers error:", err);
    return NextResponse.json({ error: "Failed to update seller." }, { status: 500 });
  }
}
