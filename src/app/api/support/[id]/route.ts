import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const SUPPORT_ROLES = new Set(["support_agent", "support_lead", "admin"]);
const VALID_STATUSES = new Set([
  "OPEN",
  "IN_PROGRESS",
  "WAITING_ON_CUSTOMER",
  "WAITING_ON_SELLER",
  "RESOLVED",
  "CLOSED",
]);
const VALID_PRIORITIES = new Set(["LOW", "NORMAL", "HIGH", "URGENT"]);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { id } = await context.params;
  const ticketId = Number(id);
  if (!Number.isInteger(ticketId) || ticketId <= 0) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const isSupport = SUPPORT_ROLES.has(session.role);

  const ticket = await prisma.supportTicket.findUnique({
    where: { ticket_id: ticketId },
    include: {
      user: {
        select: {
          user_id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          wallet_balance: true,
          seller: { select: { seller_id: true, shop_name: true, is_verified: true } },
          _count: { select: { orders: true, tickets: true } },
        },
      },
      assignee: { select: { user_id: true, name: true, email: true } },
      messages: {
        where: isSupport ? {} : { is_internal: false },
        include: {
          sender: { select: { name: true, role: true } },
        },
        orderBy: { created_at: "asc" },
      },
      approvals: {
        include: {
          requester: { select: { name: true } },
          reviewer: { select: { name: true } },
        },
        orderBy: { created_at: "desc" },
      },
    },
  });

  if (!ticket || (!isSupport && ticket.user_id !== session.userId)) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  let order = null;
  if (ticket.order_id) {
    order = await prisma.order.findUnique({
      where: { order_id: ticket.order_id },
      include: {
        order_items: { include: { product: { select: { product_name: true } } } },
        payments: true,
      },
    });
  }

  return NextResponse.json({ ticket, order });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    const ticketId = Number(id);
    const body = await req.json();
    const isSupport = SUPPORT_ROLES.has(session.role);

    const existing = await prisma.supportTicket.findUnique({
      where: { ticket_id: ticketId },
    });

    if (!existing || (!isSupport && existing.user_id !== session.userId)) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    // Handle rating submission by requester
    if (body.rating !== undefined && !isSupport) {
      const rating = Number(body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return NextResponse.json({ error: "Rating must be 1 to 5." }, { status: 400 });
      }
      const updated = await prisma.supportTicket.update({
        where: { ticket_id: ticketId },
        data: { rating },
      });
      return NextResponse.json({ ticket: updated });
    }

    const text = String(body.body ?? "").trim();
    const isInternal = isSupport && Boolean(body.is_internal);

    if (!text) {
      return NextResponse.json({ error: "Message body is required." }, { status: 400 });
    }

    const nextStatus = isInternal
      ? existing.status
      : isSupport
        ? existing.requester_type === "seller"
          ? "WAITING_ON_SELLER"
          : "WAITING_ON_CUSTOMER"
        : "OPEN";

    const msg = await prisma.$transaction(async (tx) => {
      const created = await tx.ticketMessage.create({
        data: {
          ticket_id: ticketId,
          sender_id: session.userId,
          sender_role: session.role,
          body: text,
          is_internal: isInternal,
        },
        include: { sender: { select: { name: true, role: true } } },
      });

      await tx.supportTicket.update({
        where: { ticket_id: ticketId },
        data: {
          status: nextStatus,
          ...(!isInternal && isSupport ? { admin_reply: text } : {}),
          ...(!isInternal && isSupport && !existing.first_response_at
            ? { first_response_at: new Date() }
            : {}),
        },
      });

      if (isSupport) {
        await tx.agentActivity.create({
          data: {
            agent_id: session.userId,
            action: isInternal ? "INTERNAL_NOTE" : "REPLIED",
            ticket_id: ticketId,
          },
        });
      } else if (existing.assigned_to) {
        await tx.notification.create({
          data: {
            user_id: existing.assigned_to,
            title: `Ticket #${ticketId} New Reply`,
            message: text.slice(0, 100),
            link: "/support",
          },
        });
      }

      if (isSupport && !isInternal) {
        await tx.notification.create({
          data: {
            user_id: existing.user_id,
            title: `Support Replied on Ticket #${ticketId}`,
            message: text.slice(0, 100),
            link: existing.requester_type === "seller" ? "/seller/support" : "/account/support",
          },
        });
      }

      return created;
    });

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support/[id] error:", err);
    return NextResponse.json({ error: "Failed to send message." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || !SUPPORT_ROLES.has(session.role)) {
      return NextResponse.json({ error: "Support access required." }, { status: 403 });
    }

    const { id } = await context.params;
    const ticketId = Number(id);
    const body = await req.json();

    const existing = await prisma.supportTicket.findUnique({
      where: { ticket_id: ticketId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = {};
    const activities: Array<{ action: string; meta?: Record<string, unknown> }> = [];

    if (body.status !== undefined) {
      const s = String(body.status);
      if (!VALID_STATUSES.has(s)) {
        return NextResponse.json({ error: "Invalid status." }, { status: 400 });
      }
      data.status = s;
      if (s === "RESOLVED" && !existing.resolved_at) {
        data.resolved_at = new Date();
      }
      activities.push({
        action: "STATUS_CHANGED",
        meta: { from: existing.status, to: s },
      });
    }

    if (body.priority !== undefined) {
      const p = String(body.priority);
      if (!VALID_PRIORITIES.has(p)) {
        return NextResponse.json({ error: "Invalid priority." }, { status: 400 });
      }
      data.priority = p;
    }

    if (body.assigned_to !== undefined) {
      const nextAssignee = body.assigned_to === null ? null : Number(body.assigned_to);
      if (
        nextAssignee !== session.userId &&
        session.role !== "support_lead" &&
        session.role !== "admin"
      ) {
        return NextResponse.json(
          { error: "Only a Support Lead can assign tickets to other agents." },
          { status: 403 }
        );
      }
      data.assigned_to = nextAssignee;
      activities.push({
        action: nextAssignee === session.userId ? "CLAIMED" : "ASSIGNED",
        meta: { assigned_to: nextAssignee },
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const t = await tx.supportTicket.update({
        where: { ticket_id: ticketId },
        data,
        include: {
          assignee: { select: { user_id: true, name: true, email: true } },
        },
      });

      for (const act of activities) {
        await tx.agentActivity.create({
          data: {
            agent_id: session.userId,
            action: act.action,
            ticket_id: ticketId,
            meta: act.meta as never,
          },
        });
      }

      return t;
    });

    return NextResponse.json({ ticket: updated });
  } catch (err) {
    console.error("PATCH /api/support/[id] error:", err);
    return NextResponse.json({ error: "Failed to update ticket." }, { status: 500 });
  }
}
