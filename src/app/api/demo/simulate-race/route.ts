import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CheckoutError, executeAtomicCheckout } from "@/lib/checkout";
import { broadcastStockUpdate } from "@/lib/stock-events";

export async function POST(req: NextRequest) {
  try {
    if (process.env.NODE_ENV === "production" && process.env.ENABLE_DEMO_LOGIN !== "true") {
      return NextResponse.json(
        { error: "Race simulation is disabled in production." },
        { status: 403 }
      );
    }

    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const requestedId = Number(body.product_id || 0);
    const concurrentRequests = Math.min(Math.max(Number(body.concurrency || 5), 2), 10);

    const targetProduct =
      (requestedId > 0
        ? await prisma.product.findUnique({ where: { product_id: requestedId } })
        : null) ?? (await prisma.product.findFirst({ orderBy: { product_id: "asc" } }));

    if (!targetProduct) {
      return NextResponse.json({ error: "No product found for simulation." }, { status: 404 });
    }

    const productId = targetProduct.product_id;

    // Reset target product to 1 unit in stock for a clean race condition test
    const product = await prisma.product.update({
      where: { product_id: productId },
      data: { stock_quantity: 1 },
    });
    broadcastStockUpdate(product.product_id, 1);

    const testCustomer = await prisma.user.findFirst({
      where: { role: "customer" },
      select: { user_id: true },
    });

    if (!testCustomer) {
      return NextResponse.json({ error: "No customer account found." }, { status: 404 });
    }

    // Fire N parallel checkout requests simultaneously
    const attempts = Array.from({ length: concurrentRequests }, (_, idx) =>
      executeAtomicCheckout({
        userId: testCustomer.user_id,
        items: [{ product_id: productId, quantity: 1 }],
        shippingAddress: `Concurrency Test Session #${idx + 1}`,
        paymentMethod: "COD",
      })
        .then((order) => ({
          session: idx + 1,
          status: "SUCCESS" as const,
          orderId: order.order_id,
          message: "200 OK — Stock locked & order confirmed",
        }))
        .catch((err) => ({
          session: idx + 1,
          status: "REJECTED" as const,
          orderId: null,
          message:
            err instanceof CheckoutError
              ? `409 Conflict — ${err.message}`
              : "Transaction rolled back",
        }))
    );

    const results = await Promise.all(attempts);
    const finalProduct = await prisma.product.findUnique({
      where: { product_id: productId },
      select: { stock_quantity: true, product_name: true },
    });

    const succeeded = results.filter((r) => r.status === "SUCCESS").length;
    const rejected = results.filter((r) => r.status === "REJECTED").length;

    return NextResponse.json({
      productName: finalProduct?.product_name ?? product.product_name,
      initialStock: 1,
      concurrentRequests,
      succeeded,
      rejected,
      finalStock: finalProduct?.stock_quantity ?? 0,
      results,
    });
  } catch (err) {
    console.error("POST /api/demo/simulate-race error:", err);
    return NextResponse.json({ error: "Simulation failed." }, { status: 500 });
  }
}
