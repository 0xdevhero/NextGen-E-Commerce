import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Seller access required." }, { status: 403 });
    }

    const seller = await prisma.seller.findUnique({ where: { user_id: session.userId } });
    if (!seller) {
      return NextResponse.json({ error: "Seller profile not found." }, { status: 404 });
    }

    const { id } = await context.params;
    const questionId = Number(id);
    const body = await req.json();
    const answer = String(body.answer ?? "").trim();

    if (!answer) {
      return NextResponse.json({ error: "Answer cannot be empty." }, { status: 400 });
    }

    const q = await prisma.productQuestion.findUnique({
      where: { question_id: questionId },
      include: { product: true },
    });

    if (!q || q.product.seller_id !== seller.seller_id) {
      return NextResponse.json({ error: "Question not found or forbidden." }, { status: 404 });
    }

    const updated = await prisma.productQuestion.update({
      where: { question_id: questionId },
      data: {
        answer,
        answered_by_seller_id: seller.seller_id,
        answered_at: new Date(),
      },
    });

    await prisma.notification.create({
      data: {
        user_id: q.user_id,
        title: "Seller Answered Your Question",
        message: `${seller.shop_name} replied to your question on ${q.product.product_name}.`,
        link: `/products/${q.product_id}`,
      },
    });

    return NextResponse.json({ question: updated });
  } catch (err) {
    console.error("PATCH /api/seller/questions/[id] error:", err);
    return NextResponse.json({ error: "Failed to answer question." }, { status: 500 });
  }
}
