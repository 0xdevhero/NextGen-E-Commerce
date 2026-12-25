import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || (session.role !== "seller" && session.role !== "admin")) {
    return NextResponse.json({ error: "Seller access required." }, { status: 403 });
  }
  const seller = await prisma.seller.findUnique({ where: { user_id: session.userId } });
  return NextResponse.json({ seller });
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "seller") {
      return NextResponse.json({ error: "Seller access required." }, { status: 403 });
    }

    const body = await req.json();
    const shop_name = String(body.shop_name ?? "").trim();
    const contact = String(body.contact ?? "").trim();
    const description = body.description !== undefined ? String(body.description).trim() : undefined;
    const city = body.city ? String(body.city).trim() : undefined;
    const logo_url = body.logo_url !== undefined ? String(body.logo_url).trim() || null : undefined;

    if (!shop_name || !contact) {
      return NextResponse.json({ error: "Shop name and contact are required." }, { status: 400 });
    }

    const seller = await prisma.seller.update({
      where: { user_id: session.userId },
      data: {
        shop_name,
        contact,
        ...(description !== undefined ? { description } : {}),
        ...(city !== undefined ? { city } : {}),
        ...(logo_url !== undefined ? { logo_url } : {}),
      },
    });

    return NextResponse.json({ seller });
  } catch (err) {
    console.error("PATCH /api/seller/settings error:", err);
    return NextResponse.json({ error: "Failed to update shop settings." }, { status: 500 });
  }
}
