import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ addresses: [] });
  }

  const addresses = await prisma.savedAddress.findMany({
    where: { user_id: session.userId },
    orderBy: [{ is_default: "desc" }, { address_id: "desc" }],
  });

  return NextResponse.json({ addresses });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const body = await req.json();
    const label = String(body.label ?? "Home").trim();
    const recipient_name = String(body.recipient_name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const address_line = String(body.address_line ?? "").trim();
    const city = String(body.city ?? "Dhaka").trim();
    const is_default = Boolean(body.is_default);

    if (!recipient_name || !phone || !address_line) {
      return NextResponse.json(
        { error: "Recipient name, phone, and address line are required." },
        { status: 400 }
      );
    }

    const address = await prisma.$transaction(async (tx) => {
      if (is_default) {
        await tx.savedAddress.updateMany({
          where: { user_id: session.userId },
          data: { is_default: false },
        });
      }
      return tx.savedAddress.create({
        data: {
          user_id: session.userId,
          label,
          recipient_name,
          phone,
          address_line,
          city,
          is_default,
        },
      });
    });

    return NextResponse.json({ address }, { status: 201 });
  } catch (err) {
    console.error("POST /api/addresses error:", err);
    return NextResponse.json({ error: "Failed to save address." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = Number(searchParams.get("id"));
    await prisma.savedAddress.deleteMany({
      where: { address_id: id, user_id: session.userId },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete address." }, { status: 500 });
  }
}
