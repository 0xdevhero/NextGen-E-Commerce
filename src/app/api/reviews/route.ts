import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to submit a review." }, { status: 401 });
    }

    const body = await req.json();
    const orderItemId = Number(body.order_item_id);
    const rating = Number(body.rating);
    const comment = String(body.comment ?? "").trim();

    if (!Number.isInteger(orderItemId) || !Number.isInteger(rating) || rating < 1 || rating > 5 || !comment) {
      return NextResponse.json(
        { error: "Valid order item, rating (1-5), and comment are required." },
        { status: 400 }
      );
    }

    const orderItem = await prisma.orderItem.findUnique({
      where: { order_item_id: orderItemId },
      include: { order: true, review: true },
    });

    if (!orderItem || orderItem.order.user_id !== session.userId) {
      return NextResponse.json({ error: "Order item not found." }, { status: 404 });
    }

    if (orderItem.order.order_status !== "Delivered") {
      return NextResponse.json(
        { error: "Only verified buyers with Delivered orders can submit reviews." },
        { status: 403 }
      );
    }

    if (orderItem.review) {
      return NextResponse.json(
        { error: "You have already reviewed this purchased item." },
        { status: 409 }
      );
    }

    // Automated Spam & Repetitive Pattern Detection
    const normalizedComment = comment.toLowerCase();
    const [duplicateReview, recentBurstCount] = await Promise.all([
      prisma.review.findFirst({
        where: {
          product_id: orderItem.product_id,
          comment: { equals: comment },
        },
      }),
      prisma.review.count({
        where: {
          user_id: session.userId,
          review_date: { gte: new Date(Date.now() - 60 * 1000) },
        },
      }),
    ]);

    let isFlagged = false;
    let flagReason: string | null = null;
    let moderationStatus = "approved";

    if (duplicateReview || normalizedComment.includes("buy now") && normalizedComment.includes("discount")) {
      isFlagged = true;
      flagReason = "Automated Flag: Repetitive or promotional spam pattern detected";
      moderationStatus = "flagged";
    } else if (recentBurstCount >= 3) {
      isFlagged = true;
      flagReason = "Automated Flag: High-frequency review burst detected";
      moderationStatus = "flagged";
    }

    const review = await prisma.review.create({
      data: {
        user_id: session.userId,
        product_id: orderItem.product_id,
        order_item_id: orderItemId,
        rating,
        comment,
        verified_purchase: true,
        is_flagged: isFlagged,
        flag_reason: flagReason,
        moderation_status: moderationStatus,
      },
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    console.error("POST /api/reviews error:", err);
    return NextResponse.json({ error: "Failed to submit review." }, { status: 500 });
  }
}
