import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code ?? "").trim().toUpperCase();
    const subtotal = Number(body.subtotal ?? 0);

    if (!code) {
      return NextResponse.json({ error: "Enter a voucher code." }, { status: 400 });
    }

    const voucher = await prisma.voucher.findUnique({ where: { code } });
    if (!voucher || !voucher.is_active) {
      return NextResponse.json({ error: "Invalid or inactive voucher code." }, { status: 404 });
    }

    if (voucher.expires_at < new Date()) {
      return NextResponse.json({ error: "This voucher has expired." }, { status: 400 });
    }

    if (voucher.used_count >= voucher.max_uses) {
      return NextResponse.json({ error: "Voucher usage limit reached." }, { status: 400 });
    }

    if (subtotal < voucher.min_order_amount) {
      return NextResponse.json(
        { error: `Minimum order BDT ${voucher.min_order_amount.toLocaleString()} required.` },
        { status: 400 }
      );
    }

    const discount =
      voucher.discount_type === "PERCENT"
        ? Math.round((subtotal * voucher.discount_value) / 100)
        : Math.min(voucher.discount_value, subtotal);

    return NextResponse.json({
      voucher: {
        code: voucher.code,
        discount_type: voucher.discount_type,
        discount_value: voucher.discount_value,
        discount,
      },
    });
  } catch (err) {
    console.error("POST /api/vouchers/validate error:", err);
    return NextResponse.json({ error: "Could not validate voucher." }, { status: 500 });
  }
}
