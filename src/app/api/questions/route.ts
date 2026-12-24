import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to ask a question." }, { status: 401 });
    }

    const body = await req.json();
    const productId = Number(body.product_id);
    const question = String(body.question ?? "").trim();

    if (!Number.isInteger(productId) || productId <= 0 || !question) {
      return NextResponse.json({ error: "Product and question are required." }, { status: 400 });
    }

    const created = await prisma.productQuestion.create({
      data: {
        product_id: productId,
        user_id: session.userId,
        question,
      },
      include: {
        user: { select: { name: true } },
      },
    });

    return NextResponse.json({ question: created }, { status: 201 });
  } catch (err) {
    console.error("POST /api/questions error:", err);
    return NextResponse.json({ error: "Failed to submit question." }, { status: 500 });
  }
}
