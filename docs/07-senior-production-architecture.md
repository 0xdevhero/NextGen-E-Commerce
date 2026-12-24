# Phase 8: Senior Production Marketplace Architecture

This document specifies the production-grade multi-vendor marketplace architecture for **NextGen E-Commerce**, upgrading the platform from an academic MVP to an enterprise-aligned system.

---

## 1. Multi-Portal Authentication & Access Separation
1. **Buyer Portal (`/login`, `/register`):** Customer authentication, Saved Address Book, Wishlist, Orders, Wallet Ledger, Q&A, and Support Desk.
2. **Seller Center (`/seller/login`, `/seller`):** Dedicated Seller authentication, Product & Variant SKU management, Order Fulfillment (`Confirmed` → `Packed` → `Shipped`), and Customer Q&A responses.
3. **Admin Operations Console (`/admin/login`, `/admin`):** Dedicated Admin authentication, Voucher & Flash Sale management, Order & Logistics control, Flagged Review Moderation, Return/Refund Escalations, Support Desk, User Directory, and Concurrency Simulator.

---

## 2. Extended Production Data Model
- **`Product_Variants`:** Per-SKU options (Color, Size, Edition) with `price_delta` and independent `stock_quantity`.
- **`Product_Questions`:** Pre-purchase customer Q&A answered by verified sellers.
- **`Vouchers`:** Promo codes (`PERCENT` or `FIXED`) with minimum order threshold, expiry, and atomic usage limits.
- **`Saved_Addresses`:** Multi-address customer address book (`Home`, `Office`) with default selection.
- **`Notifications`:** Real-time bell notifications triggered on order placement, shipping, Q&A replies, return updates, and support responses.
- **`Wallet_Transactions`:** Immutable `CREDIT` / `DEBIT` ledger for refund credits, cancellations, and wallet checkouts.
