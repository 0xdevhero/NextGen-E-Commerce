import { prisma } from "@/lib/prisma";
import { broadcastStockUpdate } from "@/lib/stock-events";

export class CheckoutError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface CheckoutItemInput {
  product_id: number;
  variant_id?: number | null;
  quantity: number;
}

export async function executeAtomicCheckout(params: {
  userId: number;
  items: CheckoutItemInput[];
  shippingAddress: string;
  paymentMethod: "COD" | "bKash_Demo" | "Card_Demo" | "Wallet";
  voucherCode?: string | null;
  deliverySpeed?: "standard" | "express";
}) {
  const {
    userId,
    items,
    shippingAddress,
    paymentMethod,
    voucherCode,
    deliverySpeed = "standard",
  } = params;

  if (!items.length) {
    throw new CheckoutError("Cart is empty.", 400);
  }
  if (!shippingAddress.trim()) {
    throw new CheckoutError("Shipping address is required.", 400);
  }

  for (const item of items) {
    if (!Number.isInteger(item.product_id) || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new CheckoutError("Invalid cart item quantity.", 400);
    }
  }

  const result = await prisma.$transaction(async (tx) => {
    const updatedStocks: Array<{ productId: number; stockQuantity: number }> = [];
    const lineItems: Array<{
      product_id: number;
      variant_label: string | null;
      quantity: number;
      unit_price: number;
    }> = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await tx.product.findUnique({
        where: { product_id: item.product_id },
        select: {
          product_id: true,
          product_name: true,
          price: true,
          is_flash_sale: true,
          flash_sale_price: true,
        },
      });

      if (!product) {
        throw new CheckoutError(`Product #${item.product_id} not found.`, 404);
      }

      let unitPrice =
        product.is_flash_sale && product.flash_sale_price
          ? product.flash_sale_price
          : product.price;
      let variantLabel: string | null = null;

      if (item.variant_id) {
        const variant = await tx.productVariant.findUnique({
          where: { variant_id: item.variant_id },
        });
        if (!variant || variant.product_id !== item.product_id) {
          throw new CheckoutError("Selected product variant is invalid.", 400);
        }

        const variantAffected: number = await tx.$executeRaw`
          UPDATE "Product_Variants"
          SET stock_quantity = stock_quantity - ${item.quantity}
          WHERE variant_id = ${item.variant_id} AND stock_quantity >= ${item.quantity}
        `;
        if (variantAffected === 0) {
          throw new CheckoutError(
            `Insufficient stock for "${product.product_name} (${variant.label})".`,
            409
          );
        }

        unitPrice += variant.price_delta;
        variantLabel = variant.label;
      }

      // Atomic conditional stock deduction on Products to prevent race conditions
      const affected: number = await tx.$executeRaw`
        UPDATE "Products"
        SET stock_quantity = stock_quantity - ${item.quantity}
        WHERE product_id = ${item.product_id} AND stock_quantity >= ${item.quantity}
      `;

      if (affected === 0) {
        throw new CheckoutError(`Insufficient stock for "${product.product_name}".`, 409);
      }

      const afterUpdate = await tx.product.findUnique({
        where: { product_id: item.product_id },
        select: { stock_quantity: true },
      });

      updatedStocks.push({
        productId: item.product_id,
        stockQuantity: afterUpdate?.stock_quantity ?? 0,
      });

      subtotal += unitPrice * item.quantity;
      lineItems.push({
        product_id: item.product_id,
        variant_label: variantLabel,
        quantity: item.quantity,
        unit_price: unitPrice,
      });
    }

    // Apply voucher if provided
    let discountAmount = 0;
    let appliedCode: string | null = null;

    if (voucherCode && voucherCode.trim()) {
      const normalizedCode = voucherCode.trim().toUpperCase();
      const voucher = await tx.voucher.findUnique({ where: { code: normalizedCode } });
      if (!voucher || !voucher.is_active || voucher.expires_at < new Date()) {
        throw new CheckoutError("Voucher code is invalid or expired.", 400);
      }
      if (subtotal < voucher.min_order_amount) {
        throw new CheckoutError(
          `Voucher requires a minimum order of BDT ${voucher.min_order_amount}.`,
          400
        );
      }

      const voucherAffected: number = await tx.$executeRaw`
        UPDATE "Vouchers"
        SET used_count = used_count + 1
        WHERE voucher_id = ${voucher.voucher_id} AND used_count < max_uses
      `;
      if (voucherAffected === 0) {
        throw new CheckoutError("Voucher usage limit has been reached.", 409);
      }

      discountAmount =
        voucher.discount_type === "PERCENT"
          ? Math.round((subtotal * voucher.discount_value) / 100)
          : Math.min(voucher.discount_value, subtotal);
      appliedCode = normalizedCode;
    }

    const safeDeliveryFee = deliverySpeed === "express" ? 60 : 0;
    const totalAmount = Math.max(0, subtotal - discountAmount + safeDeliveryFee);

    if (paymentMethod === "Wallet") {
      const walletAffected: number = await tx.$executeRaw`
        UPDATE "Users"
        SET wallet_balance = wallet_balance - ${totalAmount}
        WHERE user_id = ${userId} AND wallet_balance >= ${totalAmount}
      `;

      if (walletAffected === 0) {
        throw new CheckoutError("Insufficient wallet balance for this order.", 409);
      }

      await tx.walletTransaction.create({
        data: {
          user_id: userId,
          type: "DEBIT",
          amount: totalAmount,
          description: "Payment for NextGen E-Commerce order",
        },
      });
    }

    const txnId = `TXN-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const paymentStatus = paymentMethod === "Wallet" ? "Paid" : "Pending";

    const order = await tx.order.create({
      data: {
        user_id: userId,
        total_amount: totalAmount,
        discount_amount: discountAmount,
        voucher_code: appliedCode,
        delivery_fee: safeDeliveryFee,
        shipping_address: shippingAddress.trim(),
        order_status: "Confirmed",
        order_items: {
          create: lineItems,
        },
        payments: {
          create: {
            payment_method: paymentMethod,
            amount: totalAmount,
            payment_status: paymentStatus,
            transaction_id: txnId,
          },
        },
      },
      include: {
        order_items: true,
        payments: true,
      },
    });

    await tx.notification.create({
      data: {
        user_id: userId,
        title: `Order #${order.order_id} Confirmed`,
        message: `Your order of BDT ${totalAmount.toLocaleString()} has been confirmed.`,
        link: "/orders",
      },
    });

    return { order, updatedStocks };
  });

  for (const s of result.updatedStocks) {
    broadcastStockUpdate(s.productId, s.stockQuantity);
  }

  return result.order;
}
