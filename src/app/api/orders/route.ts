import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const where = session.role === "admin" ? {} : { user_id: session.userId };

  const orders = await prisma.order.findMany({
    where,
    include: {
      user: { select: { name: true, email: true } },
      payments: true,
      order_items: {
        include: {
          product: {
            select: {
              product_id: true,
              product_name: true,
              brand: true,
              image_url: true,
              seller: { select: { shop_name: true } },
            },
          },
          review: true,
          returns: {
            include: {
              history: { orderBy: { changed_at: "asc" } },
            },
          },
        },
      },
    },
    orderBy: { order_date: "desc" },
  });

  return NextResponse.json({ orders });
}
