import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_RETURN_STATUSES = new Set([
  "Request Submitted",
  "Under Review",
  "Approved",
  "Return in Progress",
  "Refund Processing",
  "Completed",
  "Rejected",
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const returnId = Number(id);
    const body = await req.json();
    const nextStatus = String(body.return_status ?? "");
    const note = String(body.note ?? "").trim() || `Status updated to ${nextStatus}`;

    if (!VALID_RETURN_STATUSES.has(nextStatus)) {
      return NextResponse.json({ error: "Invalid return status." }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.returnRequest.findUnique({
        where: { return_id: returnId },
      });

      if (!existing) {
        return null;
      }

      const wasCompleted = existing.return_status === "Completed";
      const refundDescription = `Refund credited for Return #${returnId}`;
      const existingRefundTx = await tx.walletTransaction.findFirst({
        where: {
          user_id: existing.user_id,
          type: "CREDIT",
          description: refundDescription,
        },
      });
      const shouldCreditRefund =
        nextStatus === "Completed" && !wasCompleted && !existingRefundTx;

      const updated = await tx.returnRequest.update({
        where: { return_id: returnId },
        data: {
          return_status: nextStatus,
          history: {
            create: {
              status: nextStatus,
              note,
            },
          },
        },
        include: {
          history: { orderBy: { changed_at: "asc" } },
        },
      });

      if (shouldCreditRefund) {
        await tx.user.update({
          where: { user_id: existing.user_id },
          data: {
            wallet_balance: { increment: existing.refund_amount },
          },
        });
        await tx.walletTransaction.create({
          data: {
            user_id: existing.user_id,
            type: "CREDIT",
            amount: existing.refund_amount,
            description: refundDescription,
          },
        });
      }

      await tx.notification.create({
        data: {
          user_id: existing.user_id,
          title: `Return #${returnId}: ${nextStatus}`,
          message: shouldCreditRefund
            ? `BDT ${existing.refund_amount.toLocaleString()} has been credited to your NextGen Wallet.`
            : `Your return request status updated to ${nextStatus}.`,
          link: "/orders",
        },
      });

      return updated;
    });

    if (!result) {
      return NextResponse.json({ error: "Return request not found." }, { status: 404 });
    }

    return NextResponse.json({ returnRequest: result });
  } catch (err) {
    console.error("PATCH /api/admin/returns/[id]/status error:", err);
    return NextResponse.json({ error: "Failed to update return status." }, { status: 500 });
  }
}
