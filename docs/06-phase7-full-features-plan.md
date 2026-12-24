# Phase 7: Full-Featured Platform Upgrade Plan

This document outlines the enhancements transforming **NextGen E-Commerce** from an MVP into a complete, production-grade academic marketplace while preserving a clean, clutter-free UI.

---

## 1. Clean Order Numbering & Rich Order Details
- **Sequence Reset:** Reset `sqlite_sequence` in `prisma/seed.ts` so IDs start cleanly from `#1`.
- **Order Reference:** Display formatted order references (`NG-2026-0001`) alongside rich metadata: product thumbnail, brand, seller shop name, shipping address, payment method, payment status, and transaction ID.
- **Live Order Progress Bar:** `Pending` → `Confirmed` → `Shipped` → `Delivered`.
- **Atomic Order Cancellation:** Customers can cancel orders before `Shipped`; cancellation atomically restores `Products.stock_quantity`, broadcasts SSE live stock updates, and credits `Users.wallet_balance` for prepaid orders.
- **Printable Invoice:** Clean receipt/invoice view via `window.print()`.

## 2. Profile & Account Management (`/profile`)
- Accessible to all roles (`Customer`, `Seller`, `Admin`).
- Update `name`, `phone`, `address`, and change password (verified against current `bcrypt` hash).
- Sellers can update `shop_name` and `contact`.

## 3. Customer Support & Help Center (`/support`)
- New `Support_Tickets` table (`ticket_id`, `user_id`, `order_id`, `subject`, `message`, `status`, `admin_reply`, `created_at`, `updated_at`).
- Customers submit support tickets linked optionally to an order and track status (`Open` → `In Progress` → `Resolved`).
- Admins manage and reply to tickets from the Admin Console.

## 4. Enhanced Storefront & Shopping Experience
- **Category Quick-Tabs** below the search bar for one-click filtering.
- **Wishlist (`/wishlist`):** New `Wishlist_Items` table with heart toggle on product cards and product detail pages.
- **Related Products:** Display up to 3 related products in the same category on `/products/[id]`.

## 5. Admin Console Enhancements
- **Analytics Summary Cards:** Total Revenue, Total Orders, Active Products, Pending Returns, and Open Support Tickets.
- **Support Tickets Tab:** Reply and resolve customer issues.
- **Users & Sellers Directory Tab:** View all registered customers, sellers, and wallet balances.
