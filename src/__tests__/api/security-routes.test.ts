import { describe, expect, it, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const { mockPrisma, mockGetSession } = vi.hoisted(() => ({
  mockPrisma: {
    order: { findUnique: vi.fn(), findFirst: vi.fn() },
    orderItem: { findUnique: vi.fn() },
    returnRequest: { create: vi.fn() },
    supportTicket: { create: vi.fn() },
    ticketMessage: { create: vi.fn() },
    agentStatus: { findMany: vi.fn() },
    $transaction: vi.fn(),
  },
  mockGetSession: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/auth", () => ({
  getSession: mockGetSession,
  setSessionCookie: vi.fn(),
}));
vi.mock("@/lib/stock-events", () => ({ broadcastStockUpdate: vi.fn() }));

import { POST as demoLoginPOST } from "@/app/api/auth/demo-login/route";
import { POST as cancelOrderPOST } from "@/app/api/orders/[id]/cancel/route";
import { POST as createReturnPOST } from "@/app/api/returns/route";
import { POST as createSupportPOST } from "@/app/api/support/route";

describe("Security & Financial API Routes (Integration)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks /api/auth/demo-login in production", async () => {
    const prevEnv = process.env.NODE_ENV;
    vi.stubEnv("NODE_ENV", "production");
    delete process.env.ENABLE_DEMO_LOGIN;

    const req = new NextRequest("http://localhost/api/auth/demo-login", {
      method: "POST",
      body: JSON.stringify({ role: "admin" }),
    });
    const res = await demoLoginPOST(req);
    expect(res.status).toBe(403);

    vi.stubEnv("NODE_ENV", prevEnv || "test");
  });

  it("prevents double-refund race condition on /api/orders/[id]/cancel (409)", async () => {
    mockGetSession.mockResolvedValue({ userId: 1, role: "customer" });
    mockPrisma.order.findUnique.mockResolvedValue({
      order_id: 50,
      user_id: 1,
      order_status: "Confirmed",
      order_items: [],
      payments: [],
    });
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        order: {
          updateMany: vi.fn().mockResolvedValue({ count: 0 }),
        },
      };
      return cb(tx);
    });

    const req = new NextRequest("http://localhost/api/orders/50/cancel", { method: "POST" });
    const res = await cancelOrderPOST(req, { params: Promise.resolve({ id: "50" }) });
    expect(res.status).toBe(409);
  });

  it("calculates voucher-adjusted proportional refund on /api/returns", async () => {
    mockGetSession.mockResolvedValue({ userId: 1, role: "customer" });
    mockPrisma.orderItem.findUnique.mockResolvedValue({
      order_item_id: 10,
      unit_price: 1000,
      quantity: 1,
      returns: null,
      order: {
        user_id: 1,
        order_status: "Delivered",
        discount_amount: 200,
        order_items: [{ unit_price: 1000, quantity: 1 }],
      },
    });
    mockPrisma.returnRequest.create.mockImplementation(async ({ data }) => data);

    const req = new NextRequest("http://localhost/api/returns", {
      method: "POST",
      body: JSON.stringify({ order_item_id: 10, reason: "Defective unit" }),
    });
    const res = await createReturnPOST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.returnRequest.refund_amount).toBe(800);
  });

  it("rejects support ticket creation for an unowned order_id (404)", async () => {
    mockGetSession.mockResolvedValue({ userId: 1, role: "customer" });
    mockPrisma.order.findFirst.mockResolvedValue(null);

    const req = new NextRequest("http://localhost/api/support", {
      method: "POST",
      body: JSON.stringify({
        subject: "Help",
        message: "Order issue",
        order_id: 999,
      }),
    });
    const res = await createSupportPOST(req);
    expect(res.status).toBe(404);
  });
});
