# 10 — Admin Dashboard Blueprint (`/admin/*`)

## 1. Core Concept & Layout
- **Layout:** Dedicated dark/high-contrast Admin Sidebar + Global Top Search Bar (search by Order ID, User Email, Product Name, or Ticket ID).
- **Access Control:** Strict `admin` role enforcement in `middleware.ts` and every `/api/admin/*` route.
- **Login (`/admin/login`):** Dedicated admin sign-in (demo bypass disabled in production).

---

## 2. Admin Pages (`/admin/*`)

### A. Command Center Overview (`/admin`)
- **KPI Cards:** Total GMV, Total Orders (Today / 30d), Platform Commission Earned, Active Customers & Sellers.
- **Action Queue (Needs Attention):**
  - Flagged Reviews awaiting moderation
  - Pending Return / Refund requests
  - Unverified Sellers awaiting approval
  - Escalated Support / Refund Approvals
- **Charts & Feeds:** Revenue & Order Volume trend + Latest Orders.

### B. Orders (`/admin/orders` & `/admin/orders/[id]`)
- Filter by status (`Pending` | `Confirmed` | `Packed` | `Shipped` | `Delivered` | `Cancelled`), date range, payment method, or seller.
- View multi-seller item-level statuses (`OrderItem.item_status`).
- Override status or Force Cancel (atomic transaction: restores stock, logs `WalletTransaction` if paid, records `AdminAuditLog`).

### C. Returns & Refunds (`/admin/returns`)
- Review return requests with reason, order details, and voucher-adjusted refund amount.
- Transition status safely via state machine (`Request Submitted → Under Review → Approved → Return in Progress → Refund Processing → Completed / Rejected`).
- **Idempotent Refund Guard:** `refunded_at` timestamp ensures a wallet refund can never be credited twice.

### D. Review Moderation (`/admin/reviews`)
- Queue of customer/seller-flagged reviews (`ReviewReport` details showing who flagged and why).
- Actions: **Approve (Restore)** | **Hide** | **Delete** (all logged in `AdminAuditLog`).

### E. Users (`/admin/users`)
- Searchable customer list with order count, wallet balance, and account status.
- User detail drawer/page: order history, wallet ledger, returns, tickets.
- Actions: **Block / Unblock user** (`is_banned`), manual wallet adjustment (with mandatory reason logged).

### F. Sellers & Payouts (`/admin/sellers`)
- **Verification Queue:** Approve (`is_verified = true`), reject, or suspend seller shops.
- **Commission Settings:** Configure default or per-seller commission rate.
- **Payout Queue:** Review and mark seller payout requests as `PAID`.

### G. Catalog & Categories (`/admin/catalog`)
- Category CRUD (`Categories` table).
- View all marketplace products across sellers; disable/remove policy-violating listings.

### H. Vouchers & Campaigns (`/admin/vouchers`)
- Create & toggle vouchers (`PERCENT` / `FIXED`, `min_order_amount`, `max_uses`, `expires_at`, per-user redemption limit).

### I. Support Oversight (`/support` & `/support/team`)
- Direct sidebar link to the Unified Support Portal & Team Lead Dashboard (since `admin` has full `support_lead` capabilities: manage `support_agent` accounts, view SLA, approve refunds).

### J. Reports & Export (`/admin/reports`)
- Date-range Sales Summary, Top Sellers, Top Products, Return Rate %, Category Breakdown, and **CSV Export**.

### K. System Audit Log (`/admin/audit-log`)
- Immutable log of all sensitive admin actions (`actor_id`, `action`, `target_type`, `target_id`, `meta`, `created_at`).

---

## 3. Database Schema Additions for Admin
- `User`: add `is_banned Boolean @default(false)`
- `ReviewReport`: `report_id`, `review_id`, `reporter_id`, `reason`, `created_at` (replaces instant-hiding on single flag)
- `ReturnRequest`: add `refunded_at DateTime?`
- `VoucherRedemption`: `id`, `voucher_id`, `user_id`, `order_id`, `redeemed_at` (`@@unique([voucher_id, user_id])`)
- `AdminAuditLog`: `log_id`, `admin_id`, `action`, `target_type`, `target_id`, `meta`, `created_at`
