import { describe, expect, it, vi, beforeEach } from "vitest";

const { mockPrisma, mockBroadcast } = vi.hoisted(() => ({
  mockPrisma: {
    $transaction: vi.fn(),
  },
  mockBroadcast: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));
vi.mock("@/lib/stock-events", () => ({ broadcastStockUpdate: mockBroadcast }));

import { CheckoutError, executeAtomicCheckout } from "@/lib/checkout";

describe("Atomic Checkout Engine (Integration)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects empty cart and missing address", async () => {
    await expect(
      executeAtomicCheckout({
        userId: 1,
        items: [],
        shippingAddress: "Dhaka",
        paymentMethod: "COD",
      })
    ).rejects.toThrow(CheckoutError);

    await expect(
      executeAtomicCheckout({
        userId: 1,
        items: [{ product_id: 1, quantity: 1 }],
        shippingAddress: "   ",
        paymentMethod: "COD",
      })
    ).rejects.toThrow("Shipping address is required.");
  });

  it("computes express delivery fee server-side and keeps demo payment Pending", async () => {
    const createOrderMock = vi.fn().mockResolvedValue({
      order_id: 101,
      total_amount: 1060,
      delivery_fee: 60,
      order_items: [],
      payments: [{ payment_method: "bKash_Demo", payment_status: "Pending" }],
    });

    mockPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        product: {
          findUnique: vi
            .fn()
            .mockResolvedValueOnce({
              product_id: 1,
              product_name: "Desk Lamp",
              price: 1000,
              is_flash_sale: false,
              flash_sale_price: null,
            })
            .mockResolvedValueOnce({ stock_quantity: 4 }),
        },
        $executeRaw: vi.fn().mockResolvedValue(1),
        order: { create: createOrderMock },
        notification: { create: vi.fn().mockResolvedValue({}) },
      };
      return cb(tx);
    });

    const order = await executeAtomicCheckout({
      userId: 1,
      items: [{ product_id: 1, quantity: 1 }],
      shippingAddress: "Tejgaon, Dhaka",
      paymentMethod: "bKash_Demo",
      deliverySpeed: "express",
    });

    expect(order.delivery_fee).toBe(60);
    expect(createOrderMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          total_amount: 1060,
          delivery_fee: 60,
          payments: {
            create: expect.objectContaining({
              payment_method: "bKash_Demo",
              payment_status: "Pending",
            }),
          },
        }),
      })
    );
    expect(mockBroadcast).toHaveBeenCalledWith(1, 4);
  });

  it("throws 409 Conflict when atomic stock update affects 0 rows", async () => {
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        product: {
          findUnique: vi.fn().mockResolvedValue({
            product_id: 1,
            product_name: "Limited Item",
            price: 500,
            is_flash_sale: false,
            flash_sale_price: null,
          }),
        },
        $executeRaw: vi.fn().mockResolvedValue(0),
      };
      return cb(tx);
    });

    await expect(
      executeAtomicCheckout({
        userId: 1,
        items: [{ product_id: 1, quantity: 1 }],
        shippingAddress: "Dhaka",
        paymentMethod: "COD",
      })
    ).rejects.toMatchObject({ status: 409 });
  });
});
