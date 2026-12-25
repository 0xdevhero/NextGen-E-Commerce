import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const SUPPORT_ROLES = new Set(["support_agent", "support_lead", "admin"]);
const HIGH_PRIORITY_CATEGORIES = new Set(["PAYMENT", "WALLET", "RETURN_REFUND"]);

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const isSupport = SUPPORT_ROLES.has(session.role);
  const { searchParams } = new URL(req.url);
  const tab = searchParams.get("tab") || "all";
  const requesterType = searchParams.get("requester_type") || "";
  const category = searchParams.get("category") || "";
  const priority = searchParams.get("priority") || "";
  const q = searchParams.get("q")?.trim().toLowerCase() || "";

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = isSupport ? {} : { user_id: session.userId };

  if (isSupport) {
    if (tab === "mine") where.assigned_to = session.userId;
    else if (tab === "unassigned") where.assigned_to = null;
    else if (tab === "waiting")
      where.status = { in: ["WAITING_ON_CUSTOMER", "WAITING_ON_SELLER"] };
    else if (tab === "resolved")
      where.status = { in: ["RESOLVED", "CLOSED"] };

    if (requesterType) where.requester_type = requesterType;
    if (category) where.category = category;
    if (priority) where.priority = priority;
  }

  const tickets = await prisma.supportTicket.findMany({
    where,
    include: {
      user: { select: { user_id: true, name: true, email: true, role: true } },
      assignee: { select: { user_id: true, name: true, email: true } },
      _count: { select: { messages: true } },
    },
    orderBy: [{ updated_at: "desc" }],
  });

  const filtered = q
    ? tickets.filter(
        (t) =>
          String(t.ticket_id).includes(q) ||
          t.subject.toLowerCase().includes(q) ||
          t.user.email.toLowerCase().includes(q) ||
          t.user.name.toLowerCase().includes(q) ||
          (t.order_id && String(t.order_id).includes(q))
      )
    : tickets;

  return NextResponse.json({ tickets: filtered });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Please sign in to submit a ticket." }, { status: 401 });
    }

    const body = await req.json();
    const subject = String(body.subject ?? "").trim();
    const message = String(body.message ?? "").trim();
    const category = String(body.category ?? "OTHER").toUpperCase();
    const rawOrderId = body.order_id ? Number(body.order_id) : null;

    if (!subject || !message) {
      return NextResponse.json({ error: "Subject and message are required." }, { status: 400 });
    }

    let verifiedOrderId: number | null = null;
    if (rawOrderId !== null) {
      if (!Number.isInteger(rawOrderId) || rawOrderId <= 0) {
        return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
      }
      const ownedOrder = await prisma.order.findFirst({
        where: { order_id: rawOrderId, user_id: session.userId },
        select: { order_id: true },
      });
      if (!ownedOrder) {
        return NextResponse.json({ error: "Order not found." }, { status: 404 });
      }
      verifiedOrderId = ownedOrder.order_id;
    }

    const requesterType = session.role === "seller" ? "seller" : "customer";
    const priority = HIGH_PRIORITY_CATEGORIES.has(category) ? "HIGH" : "NORMAL";

    // Auto-assign to online support_agent with fewest open tickets
    let assignedTo: number | null = null;
    const onlineAgents = await prisma.agentStatus.findMany({
      where: { status: "ONLINE" },
      include: {
        agent: {
          select: {
            user_id: true,
            role: true,
            is_banned: true,
            _count: {
              select: {
                assigned_tickets: {
                  where: { status: { in: ["OPEN", "IN_PROGRESS"] } },
                },
              },
            },
          },
        },
      },
    });

    const eligible = onlineAgents
      .filter((a) => !a.agent.is_banned && a.agent.role === "support_agent")
      .sort((a, b) => a.agent._count.assigned_tickets - b.agent._count.assigned_tickets);

    if (eligible.length > 0) {
      assignedTo = eligible[0].agent_id;
    }

    const ticket = await prisma.$transaction(async (tx) => {
      const created = await tx.supportTicket.create({
        data: {
          user_id: session.userId,
          requester_type: requesterType,
          order_id: verifiedOrderId,
          assigned_to: assignedTo,
          category,
          priority,
          subject,
          message,
          status: "OPEN",
        },
      });

      await tx.ticketMessage.create({
        data: {
          ticket_id: created.ticket_id,
          sender_id: session.userId,
          sender_role: session.role,
          body: message,
          is_internal: false,
        },
      });

      if (assignedTo) {
        await tx.agentActivity.create({
          data: {
            agent_id: assignedTo,
            action: "CLAIMED",
            ticket_id: created.ticket_id,
            meta: { autoAssigned: true },
          },
        });
      }

      return created;
    });

    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support error:", err);
    return NextResponse.json({ error: "Failed to create support ticket." }, { status: 500 });
  }
}
