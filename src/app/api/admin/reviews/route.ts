import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const reviews = await prisma.review.findMany({
    where: {
      OR: [{ is_flagged: true }, { moderation_status: "flagged" }],
    },
    include: {
      user: { select: { name: true, email: true } },
      product: { select: { product_name: true } },
    },
    orderBy: { review_date: "desc" },
  });

  return NextResponse.json({ reviews });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();
    const reviewId = Number(body.review_id);
    const action = String(body.action ?? "");

    if (!Number.isInteger(reviewId) || !["approved", "hidden"].includes(action)) {
      return NextResponse.json({ error: "Invalid moderation action." }, { status: 400 });
    }

    const updated = await prisma.review.update({
      where: { review_id: reviewId },
      data: {
        moderation_status: action,
        is_flagged: action === "approved" ? false : true,
      },
    });

    return NextResponse.json({ review: updated });
  } catch (err) {
    console.error("PATCH /api/admin/reviews error:", err);
    return NextResponse.json({ error: "Failed to moderate review." }, { status: 500 });
  }
}
