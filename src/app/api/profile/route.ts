import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getSession, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const phone = body.phone ? String(body.phone).trim() : null;
    const address = body.address ? String(body.address).trim() : null;
    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");
    const shopName = body.shop_name ? String(body.shop_name).trim() : "";
    const shopContact = body.shop_contact ? String(body.shop_contact).trim() : "";

    if (!name) {
      return NextResponse.json({ error: "Name is required." }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { user_id: session.userId } });
    if (!user) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    let updatedPasswordHash: string | undefined;
    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters." },
          { status: 400 }
        );
      }
      const valid = await bcrypt.compare(currentPassword, user.password);
      if (!valid) {
        return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
      }
      updatedPasswordHash = await bcrypt.hash(newPassword, 10);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { user_id: session.userId },
        data: {
          name,
          phone,
          address,
          ...(updatedPasswordHash ? { password: updatedPasswordHash } : {}),
        },
        select: {
          user_id: true,
          name: true,
          email: true,
          phone: true,
          address: true,
          role: true,
          wallet_balance: true,
        },
      });

      if (session.role === "seller" && shopName) {
        await tx.seller.updateMany({
          where: { user_id: session.userId },
          data: {
            shop_name: shopName,
            ...(shopContact ? { contact: shopContact } : {}),
          },
        });
      }

      return u;
    });

    await setSessionCookie({
      userId: updated.user_id,
      email: updated.email,
      name: updated.name,
      role: updated.role as "customer" | "seller" | "admin",
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("PATCH /api/profile error:", err);
    return NextResponse.json({ error: "Failed to update profile." }, { status: 500 });
  }
}
