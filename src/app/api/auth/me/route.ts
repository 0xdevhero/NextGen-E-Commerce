import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const user = await prisma.user.findUnique({
    where: { user_id: session.userId },
    select: {
      user_id: true,
      name: true,
      email: true,
      phone: true,
      address: true,
      role: true,
      wallet_balance: true,
      must_change_password: true,
      seller: {
        select: {
          seller_id: true,
          shop_name: true,
          contact: true,
        },
      },
    },
  });

  return NextResponse.json({ user });
}
