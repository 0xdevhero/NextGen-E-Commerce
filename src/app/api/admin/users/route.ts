import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    select: {
      user_id: true,
      name: true,
      email: true,
      role: true,
      wallet_balance: true,
      is_banned: true,
      created_at: true,
      _count: { select: { orders: true, tickets: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return NextResponse.json({ users });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Admin access required." }, { status: 403 });
    }

    const body = await req.json();
    const userId = Number(body.user_id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    if (userId === session.userId && body.is_banned === true) {
      return NextResponse.json({ error: "Cannot ban your own admin account." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (typeof body.is_banned === "boolean") {
        const u = await tx.user.update({
          where: { user_id: userId },
          data: { is_banned: body.is_banned },
          select: { user_id: true, name: true, is_banned: true },
        });
        await tx.adminAuditLog.create({
          data: {
            admin_id: session.userId,
            action: body.is_banned ? "USER_BANNED" : "USER_UNBANNED",
            target_type: "User",
            target_id: String(userId),
          },
        });
        return u;
      }
      return null;
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("PATCH /api/admin/users error:", err);
    return NextResponse.json({ error: "Failed to update user." }, { status: 500 });
  }
}
