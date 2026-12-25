# API & UI Route Blueprint

## 1. UI Routes (Pages)

### Public Storefront & Auth
- `/` — Product Catalog, Fuzzy Search, Filters, Flash Sale
- `/products/[id]` — Product Details, Variants, Verified Reviews, Q&A, Seller Profile Card
- `/shop/[id]` — Public Seller Profile & Storefront (Metrics, Search, Filter, Sort)
- `/checkout` — Single-Page Cart & Atomic Checkout
- `/login`, `/register` — Customer & Seller Auth

### Customer Portal (`/account/*`)
- `/account` — Overview (Active Orders, Wallet Balance, Recent Orders)
- `/account/orders` *(alias `/orders`)* — Order History, Cancel & Return Requests
- `/account/returns` — Return & Refund Lifecycle Tracker
- `/account/wallet` — Wallet Balance & Credit/Debit Ledger
- `/account/wishlist` *(alias `/wishlist`)* — Saved Products
- `/account/support` — Customer Support Tickets & Chat
- `/account/profile` *(alias `/profile`)* — Profile, Password & Saved Addresses

### Seller Portal (`/seller/*`)
- `/seller/login` — Seller Sign-In
- `/seller` — Analytics & Revenue Overview (Products, Units Sold, Gross/Net Revenue, Low Stock)
- `/seller/orders` — Item-Level Order Fulfillment (`Mark Packed`, Packing Slip)
- `/seller/products` — Product CRUD & Inline Stock/Price Editing
- `/seller/questions` — Customer Q&A Management
- `/seller/earnings` — Net Earnings & Payout Requests
- `/seller/support` — Seller Support Tickets
- `/seller/settings` — Public Shop Profile Settings

### Unified Support Portal (`/support/*`)
- `/support/login` — Support Team Sign-In
- `/support` — Unified Inbox (Customer + Seller Tickets, Internal Notes, Canned Replies, Approval Requests)
- `/support/me` — Agent Availability (`ONLINE`/`AWAY`/`OFFLINE`), Stats & Personal Activity Log
- `/support/team` — *(Support Lead)* Live Team Monitor, Refund Approvals, Agent Provisioning, CSV Export

### Admin Console (`/admin/*`)
- `/admin/login` — Admin Sign-In
- `/admin` — Command Center Overview & Action Queue
- `/admin/orders` — Platform-Wide Order Management
- `/admin/returns` — Return & Idempotent Wallet Refund Management
- `/admin/reviews` — Flagged Review Moderation
- `/admin/users` — User Management (Block / Unblock)
- `/admin/sellers` — Seller Verification, Commission %, Payout Approvals
- `/admin/vouchers` — Voucher Creation & Status Toggle
- `/admin/audit-log` — Immutable Admin Audit Log

---

## 2. Core API Endpoints (`/api/*`)
- **Auth:** `/api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `/api/auth/me`
- **Catalog & Shop:** `/api/products`, `/api/products/[id]`, `/api/shop/[id]`, `/api/questions`, `/api/reviews`, `/api/reviews/[id]/flag`
- **Customer:** `/api/checkout`, `/api/orders`, `/api/orders/[id]/cancel`, `/api/returns`, `/api/wallet`, `/api/wishlist`, `/api/addresses`, `/api/profile`, `/api/notifications`, `/api/vouchers/validate`
- **Seller:** `/api/seller/analytics`, `/api/seller/orders/[id]/pack`, `/api/seller/products`, `/api/seller/products/[id]`, `/api/seller/questions/[id]`, `/api/seller/earnings`, `/api/seller/settings`
- **Support:** `/api/support`, `/api/support/[id]`, `/api/support/approvals`, `/api/support/team`
- **Admin:** `/api/admin/overview`, `/api/admin/orders/[id]/status`, `/api/admin/returns/[id]/status`, `/api/admin/reviews`, `/api/admin/users`, `/api/admin/sellers`, `/api/admin/vouchers`, `/api/admin/audit-log`
