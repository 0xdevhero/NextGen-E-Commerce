import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to report a review." }, { status: 401 });
    }

    const { id } = await context.params;
    const reviewId = Number(id);
    const body = await req.json().catch(() => ({}));
    const reason = String(body.reason ?? "Reported by customer as suspicious").trim();

    const updated = await prisma.review.update({
      where: { review_id: reviewId },
      data: {
        is_flagged: true,
        flag_reason: reason,
        moderation_status: "flagged",
      },
    });

    return NextResponse.json({ review: updated });
  } catch (err) {
    console.error("POST /api/reviews/[id]/flag error:", err);
    return NextResponse.json({ error: "Failed to flag review." }, { status: 500 });
  }
}
