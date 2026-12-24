import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const VALID_TICKET_STATUSES = new Set(["Open", "In Progress", "Resolved"]);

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
    const ticketId = Number(id);
    const body = await req.json();
    const status = String(body.status ?? "");
    const adminReply = String(body.admin_reply ?? "").trim();

    if (!VALID_TICKET_STATUSES.has(status)) {
      return NextResponse.json({ error: "Invalid ticket status." }, { status: 400 });
    }

    const ticket = await prisma.supportTicket.update({
      where: { ticket_id: ticketId },
      data: {
        status,
        ...(adminReply ? { admin_reply: adminReply } : {}),
      },
    });

    await prisma.notification.create({
      data: {
        user_id: ticket.user_id,
        title: `Support Ticket #${ticketId} Updated`,
        message: adminReply
          ? `Support replied: "${adminReply.slice(0, 80)}"`
          : `Ticket status changed to ${status}.`,
        link: "/support",
      },
    });

    return NextResponse.json({ ticket });
  } catch (err) {
    console.error("PATCH /api/admin/support/[id] error:", err);
    return NextResponse.json({ error: "Failed to update support ticket." }, { status: 500 });
  }
}
