import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const SUPPORT_ROLES = new Set(["support_agent", "support_lead", "admin"]);
const LEAD_ROLES = new Set(["support_lead", "admin"]);

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !SUPPORT_ROLES.has(session.role)) {
      return NextResponse.json({ error: "Support access required." }, { status: 403 });
    }

    const body = await req.json();
    const ticketId = Number(body.ticket_id);
    const orderId = Number(body.order_id);
    const actionType = String(body.action_type ?? "REFUND");
    const amount = body.amount !== undefined ? Number(body.amount) : null;
    const reason = String(body.reason ?? "").trim();

    if (
      !Number.isInteger(ticketId) ||
      !Number.isInteger(orderId) ||
      !["REFUND", "CANCEL_ORDER"].includes(actionType) ||
      !reason
    ) {
      return NextResponse.json({ error: "Valid ticket, order, action, and reason required." }, { status: 400 });
    }

    const order = await prisma.order.findUnique({ where: { order_id: orderId } });
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const approval = await prisma.$transaction(async (tx) => {
      const created = await tx.supportApproval.create({
        data: {
          ticket_id: ticketId,
          order_id: orderId,
          requested_by: session.userId,
          action_type: actionType,
          amount: amount && amount > 0 ? amount : order.total_amount,
          reason,
          status: "PENDING",
        },
      });

      await tx.agentActivity.create({
        data: {
          agent_id: session.userId,
          action: "REFUND_REQUESTED",
          ticket_id: ticketId,
          meta: { orderId, actionType, amount: created.amount },
        },
      });

      return created;
    });

    return NextResponse.json({ approval }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support/approvals error:", err);
    return NextResponse.json({ error: "Failed to submit approval request." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !LEAD_ROLES.has(session.role)) {
      return NextResponse.json(
        { error: "Only Support Lead or Admin can approve requests." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const approvalId = Number(body.id);
    const status = String(body.status ?? "");
    const reviewNote = String(body.review_note ?? "").trim();

    if (!Number.isInteger(approvalId) || !["APPROVED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Invalid approval action." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const claimed = await tx.supportApproval.updateMany({
        where: { id: approvalId, status: "PENDING" },
        data: {
          status,
          reviewed_by: session.userId,
          review_note: reviewNote || null,
          reviewed_at: new Date(),
        },
      });

      if (claimed.count === 0) {
        return null;
      }

      const approval = await tx.supportApproval.findUnique({ where: { id: approvalId } });
      if (!approval) return null;

      if (status === "APPROVED") {
        const order = await tx.order.findUnique({ where: { order_id: approval.order_id } });
        if (order) {
          if (approval.action_type === "CANCEL_ORDER") {
            await tx.order.update({
              where: { order_id: order.order_id },
              data: { order_status: "Cancelled" },
            });
          }
          if (approval.amount && approval.amount > 0) {
            await tx.user.update({
              where: { user_id: order.user_id },
              data: { wallet_balance: { increment: approval.amount } },
            });
            await tx.walletTransaction.create({
              data: {
                user_id: order.user_id,
                type: "CREDIT",
                amount: approval.amount,
                description: `Support approved ${approval.action_type} for Order #${order.order_id}`,
              },
            });
            await tx.notification.create({
              data: {
                user_id: order.user_id,
                title: `Refund Credited — Order #${order.order_id}`,
                message: `BDT ${approval.amount.toLocaleString()} has been credited to your NextGen Wallet.`,
                link: "/account/wallet",
              },
            });
          }
        }
      }

      await tx.agentActivity.create({
        data: {
          agent_id: session.userId,
          action: status === "APPROVED" ? "REFUND_APPROVED" : "REFUND_REJECTED",
          ticket_id: approval.ticket_id,
          meta: { approvalId, orderId: approval.order_id, amount: approval.amount },
        },
      });

      return approval;
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Approval request not found or already reviewed." },
        { status: 409 }
      );
    }

    return NextResponse.json({ approval: updated });
  } catch (err) {
    console.error("PATCH /api/support/approvals error:", err);
    return NextResponse.json({ error: "Failed to review approval." }, { status: 500 });
  }
}
