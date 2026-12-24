import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const vouchers = await prisma.voucher.findMany({ orderBy: { voucher_id: "desc" } });
  return NextResponse.json({ vouchers });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();
    const code = String(body.code ?? "").trim().toUpperCase();
    const discount_type = body.discount_type === "PERCENT" ? "PERCENT" : "FIXED";
    const discount_value = Number(body.discount_value);
    const min_order_amount = Number(body.min_order_amount || 0);
    const max_uses = Number(body.max_uses || 100);
    const days = Number(body.days || 30);

    if (!code || Number.isNaN(discount_value) || discount_value <= 0) {
      return NextResponse.json({ error: "Valid code and discount value required." }, { status: 400 });
    }

    const voucher = await prisma.voucher.create({
      data: {
        code,
        discount_type,
        discount_value,
        min_order_amount,
        max_uses,
        expires_at: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
      },
    });

    return NextResponse.json({ voucher }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/vouchers error:", err);
    return NextResponse.json({ error: "Failed to create voucher (code may already exist)." }, { status: 409 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();
    const voucherId = Number(body.voucher_id);
    const isActive = Boolean(body.is_active);

    const voucher = await prisma.voucher.update({
      where: { voucher_id: voucherId },
      data: { is_active: isActive },
    });

    return NextResponse.json({ voucher });
  } catch {
    return NextResponse.json({ error: "Failed to update voucher." }, { status: 500 });
  }
}
