# Phase 6 Plan: Security, Testing & Verification Design

This document defines the security controls and verification test plan for **NextGen E-Commerce** (aligned with **Section 4: Testing & Verification** of the Project Proposal).

---

## 1. Security Checklist
1. **Password Security:** Hash all user passwords with `bcrypt` (salt rounds >= 10) before storing in `Users.password`. Never return password hashes in API responses.
2. **Session & Auth:** Use signed HTTP-only cookies (JWT) for authentication. Every protected API route verifies the session server-side.
3. **Role-Based Access Control (RBAC):**
   - Customer routes (`/api/checkout`, `/api/reviews`, `/api/returns`): require `role === 'customer'` (or authenticated owner).
   - Seller routes (`/api/seller/*`): require `role === 'seller'` and verify `product.seller_id === currentSeller.seller_id`.
   - Admin routes (`/api/admin/*`): require `role === 'admin'`.
4. **Server-Side Price & Total Calculation:** Never trust `price` or `total_amount` sent from the browser during checkout. Always fetch `Products.price` from the database inside the transaction.
5. **Input Validation & SQL Injection Protection:** Validate all request payloads and use Prisma parameterized queries.

---

## 2. Testing & Verification Plan

### A. Multi-Session Concurrency Test (Race Condition Proof)
- **Objective:** Prove that when `stock_quantity = 1`, simultaneous checkout requests cannot oversell.
- **Method:** Run `POST /api/demo/simulate-race` (or 5 parallel `fetch` requests) targeting a product with `stock_quantity = 1`.
- **Expected Result:**
  - Exactly **1** request returns `200 OK` (Order Confirmed).
  - Remaining **4** requests return `409 Conflict` (`Out of Stock`).
  - Final `Products.stock_quantity` in database is `0` (never negative).

### B. Database ACID & Rollback Verification
- **Objective:** Ensure failed checkouts or failed wallet payments never leave partial orders or deducted stock.
- **Method:** Attempt checkout with insufficient wallet balance or an out-of-stock second item in a multi-item cart.
- **Expected Result:** Entire transaction rolls back; neither `Orders`, `Order_Items`, nor `Products.stock_quantity` are modified.

### C. Verified Review & Auto-Flag Verification
- **Objective:** Ensure only `Delivered` buyers can review, and spam patterns are flagged.
- **Method:**
  1. Attempt review on a `Pending` order → Expect `403 Forbidden`.
  2. Submit review on a `Delivered` order → Expect `201 Created` with `verified_purchase = true`.
  3. Submit duplicate comment → Expect `is_flagged = true`, `moderation_status = 'flagged'` in Admin Queue.

### D. Return Lifecycle & Automated Wallet Verification
- **Objective:** Verify transparent status tracking and automatic wallet crediting.
- **Method:** Submit return → Admin advances status step-by-step to `Completed`.
- **Expected Result:** `Return_Status_History` records every step with timestamp, and `Users.wallet_balance` increases by `refund_amount`.

### E. UI Responsiveness & Clean UX Check
- **Objective:** Verify clean, clutter-free layout on Desktop (`1280px+`) and Mobile (`375px`).
- **Method:** Test Storefront, Single-Page Checkout, Order/Return Tracker, Seller Dashboard, and Admin Dashboard across breakpoints.
