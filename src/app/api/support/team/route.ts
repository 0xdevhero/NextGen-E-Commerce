import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const SUPPORT_ROLES = new Set(["support_agent", "support_lead", "admin"]);
const LEAD_ROLES = new Set(["support_lead", "admin"]);

export async function GET() {
  const session = await getSession();
  if (!session || !SUPPORT_ROLES.has(session.role)) {
    return NextResponse.json({ error: "Support access required." }, { status: 403 });
  }

  const isLead = LEAD_ROLES.has(session.role);
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [myStatus, myActivities, myStats] = await Promise.all([
    prisma.agentStatus.findUnique({ where: { agent_id: session.userId } }),
    prisma.agentActivity.findMany({
      where: { agent_id: session.userId },
      include: { ticket: { select: { ticket_id: true, subject: true } } },
      orderBy: { created_at: "desc" },
      take: 40,
    }),
    Promise.all([
      prisma.supportTicket.count({
        where: { assigned_to: session.userId, status: { in: ["OPEN", "IN_PROGRESS"] } },
      }),
      prisma.supportTicket.count({
        where: {
          assigned_to: session.userId,
          status: { in: ["RESOLVED", "CLOSED"] },
          resolved_at: { gte: startOfDay },
        },
      }),
      prisma.supportTicket.aggregate({
        where: { assigned_to: session.userId, rating: { not: null } },
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]),
  ]);

  if (!isLead) {
    return NextResponse.json({
      myStatus: myStatus?.status ?? "OFFLINE",
      myActivities,
      myStats: {
        openCount: myStats[0],
        resolvedToday: myStats[1],
        avgRating: myStats[2]._avg.rating ? Number(myStats[2]._avg.rating.toFixed(1)) : 0,
        ratingCount: myStats[2]._count.rating,
      },
    });
  }

  const [agents, approvals, teamActivities] = await Promise.all([
    prisma.user.findMany({
      where: { role: { in: ["support_agent", "support_lead"] } },
      select: {
        user_id: true,
        name: true,
        email: true,
        role: true,
        is_banned: true,
        agent_status: true,
        assigned_tickets: {
          select: { status: true, resolved_at: true, rating: true },
        },
      },
      orderBy: { created_at: "asc" },
    }),
    prisma.supportApproval.findMany({
      include: {
        requester: { select: { name: true, email: true } },
        reviewer: { select: { name: true } },
        ticket: { select: { subject: true } },
      },
      orderBy: { created_at: "desc" },
      take: 50,
    }),
    prisma.agentActivity.findMany({
      include: {
        agent: { select: { name: true, email: true } },
        ticket: { select: { ticket_id: true, subject: true } },
      },
      orderBy: { created_at: "desc" },
      take: 80,
    }),
  ]);

  const teamMonitor = agents.map((a) => {
    const open = a.assigned_tickets.filter((t) =>
      ["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "WAITING_ON_SELLER"].includes(t.status)
    ).length;
    const resolvedToday = a.assigned_tickets.filter(
      (t) =>
        ["RESOLVED", "CLOSED"].includes(t.status) &&
        t.resolved_at &&
        new Date(t.resolved_at) >= startOfDay
    ).length;
    const rated = a.assigned_tickets.filter((t) => t.rating !== null);
    const avgRating =
      rated.length > 0
        ? Number((rated.reduce((s, t) => s + (t.rating ?? 0), 0) / rated.length).toFixed(1))
        : 0;
    return {
      user_id: a.user_id,
      name: a.name,
      email: a.email,
      role: a.role,
      is_banned: a.is_banned,
      status: a.agent_status?.status ?? "OFFLINE",
      openTickets: open,
      resolvedToday,
      avgRating,
    };
  });

  return NextResponse.json({
    myStatus: myStatus?.status ?? "OFFLINE",
    myActivities,
    myStats: {
      openCount: myStats[0],
      resolvedToday: myStats[1],
      avgRating: myStats[2]._avg.rating ? Number(myStats[2]._avg.rating.toFixed(1)) : 0,
      ratingCount: myStats[2]._count.rating,
    },
    teamMonitor,
    approvals,
    teamActivities,
  });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !SUPPORT_ROLES.has(session.role)) {
      return NextResponse.json({ error: "Support access required." }, { status: 403 });
    }

    const body = await req.json();
    const status = String(body.status ?? "");
    if (!["ONLINE", "AWAY", "OFFLINE"].includes(status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }

    const updated = await prisma.agentStatus.upsert({
      where: { agent_id: session.userId },
      update: { status, last_seen: new Date() },
      create: { agent_id: session.userId, status, last_seen: new Date() },
    });

    return NextResponse.json({ agentStatus: updated });
  } catch (err) {
    console.error("PATCH /api/support/team error:", err);
    return NextResponse.json({ error: "Failed to update status." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || !LEAD_ROLES.has(session.role)) {
      return NextResponse.json(
        { error: "Only Support Lead or Admin can create support agents." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const role = body.role === "support_lead" && session.role === "admin" ? "support_lead" : "support_agent";

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Name, email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already exists." }, { status: 409 });
    }

    const hash = await bcrypt.hash(password, 10);
    const agent = await prisma.user.create({
      data: {
        name,
        email,
        password: hash,
        role,
        must_change_password: true,
        agent_status: { create: { status: "OFFLINE" } },
      },
      select: { user_id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({ agent }, { status: 201 });
  } catch (err) {
    console.error("POST /api/support/team error:", err);
    return NextResponse.json({ error: "Failed to create support agent." }, { status: 500 });
  }
}
