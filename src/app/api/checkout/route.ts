import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { CheckoutError, executeAtomicCheckout } from "@/lib/checkout";

const ALLOWED_METHODS = new Set(["COD", "bKash_Demo", "Card_Demo", "Wallet"]);

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to place an order." }, { status: 401 });
    }

    const body = await req.json();
    const items = Array.isArray(body.items) ? body.items : [];
    const shippingAddress = String(body.shipping_address ?? "");
    const paymentMethod = String(body.payment_method ?? "COD");
    const voucherCode = body.voucher_code ? String(body.voucher_code) : null;
    const deliverySpeed = body.delivery_speed === "express" ? "express" : "standard";

    if (!ALLOWED_METHODS.has(paymentMethod)) {
      return NextResponse.json({ error: "Unsupported payment method." }, { status: 400 });
    }

    const order = await executeAtomicCheckout({
      userId: session.userId,
      items: items.map((i: { product_id: unknown; variant_id?: unknown; quantity: unknown }) => ({
        product_id: Number(i.product_id),
        variant_id: i.variant_id ? Number(i.variant_id) : null,
        quantity: Number(i.quantity),
      })),
      shippingAddress,
      paymentMethod: paymentMethod as "COD" | "bKash_Demo" | "Card_Demo" | "Wallet",
      voucherCode,
      deliverySpeed,
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    if (err instanceof CheckoutError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/checkout error:", err);
    return NextResponse.json({ error: "Checkout failed. Please try again." }, { status: 500 });
  }
}
