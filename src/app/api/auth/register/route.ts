import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = checkRateLimit(`register:${ip}`, 5, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many registration attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
      );
    }
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    const phone = body.phone ? String(body.phone).trim() : null;
    const address = body.address ? String(body.address).trim() : null;
    const role = body.role === "seller" ? "seller" : "customer";
    const shopName = String(body.shop_name ?? "").trim();

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    if (role === "seller" && !shopName) {
      return NextResponse.json(
        { error: "Shop name is required for seller registration." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email is already registered." }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          phone,
          address,
          role,
        },
      });

      if (role === "seller") {
        await tx.seller.create({
          data: {
            user_id: created.user_id,
            shop_name: shopName,
            contact: phone || "01700-000000",
          },
        });
      }

      return created;
    });

    await setSessionCookie({
      userId: user.user_id,
      email: user.email,
      name: user.name,
      role: user.role as "customer" | "seller" | "admin",
    });

    return NextResponse.json(
      {
        user: {
          user_id: user.user_id,
          name: user.name,
          email: user.email,
          role: user.role,
          wallet_balance: user.wallet_balance,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Failed to register account." }, { status: 500 });
  }
}
