import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const [user, transactions] = await Promise.all([
    prisma.user.findUnique({
      where: { user_id: session.userId },
      select: { wallet_balance: true },
    }),
    prisma.walletTransaction.findMany({
      where: { user_id: session.userId },
      orderBy: { created_at: "desc" },
    }),
  ]);

  return NextResponse.json({
    wallet_balance: user?.wallet_balance ?? 0,
    transactions,
  });
}
