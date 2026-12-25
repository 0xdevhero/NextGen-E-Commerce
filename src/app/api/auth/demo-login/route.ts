import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

const DEMO_EMAILS: Record<string, string> = {
  customer: "customer@nextgen.bd",
  seller: "seller@nextgen.bd",
  admin: "admin@nextgen.bd",
};

export async function POST(req: NextRequest) {
  try {
    if (process.env.NODE_ENV === "production" && process.env.ENABLE_DEMO_LOGIN !== "true") {
      return NextResponse.json(
        { error: "Demo login is disabled in production." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const role = String(body.role ?? "customer");
    const email = DEMO_EMAILS[role];

    if (!email) {
      return NextResponse.json({ error: "Invalid demo role." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return NextResponse.json(
        { error: "Demo account not found. Please run database seed." },
        { status: 404 }
      );
    }

    await setSessionCookie({
      userId: user.user_id,
      email: user.email,
      name: user.name,
      role: user.role as "customer" | "seller" | "admin",
    });

    return NextResponse.json({
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role,
        wallet_balance: user.wallet_balance,
      },
    });
  } catch (err) {
    console.error("Demo login error:", err);
    return NextResponse.json({ error: "Failed to perform demo login." }, { status: 500 });
  }
}
