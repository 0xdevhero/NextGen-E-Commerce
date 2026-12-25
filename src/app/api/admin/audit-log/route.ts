import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const logs = await prisma.adminAuditLog.findMany({
    include: { admin: { select: { name: true, email: true } } },
    orderBy: { created_at: "desc" },
    take: 100,
  });

  return NextResponse.json({ logs });
}
