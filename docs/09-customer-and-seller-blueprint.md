# 09 — Customer & Seller Blueprint (Resolved)

## 1. Customer Dashboard — `/account/*`
Layout: Standard storefront Navbar + left Account Sidebar (top tabs on mobile).

- **`/account` (Overview):** Active orders tracker (`Confirmed → Packed → Shipped → Delivered`), Wallet balance, Unread notifications, Pending reviews count, Recent 3 orders with quick Track / Reorder.
- **`/account/orders` & `/account/orders/[id]`:**
  - Filter tabs: `All` | `Active` | `Delivered` | `Cancelled` + search.
  - Item-level multi-seller status visibility, price & voucher breakdown, server-calculated delivery fee, Cancel button (`Pending`/`Confirmed` only, atomic refund + `WalletTransaction`), Printable Invoice, and **"Need Help?"** link to `/account/support?orderId=...`.
- **`/account/returns`:** Return requests for `Delivered` items (within return window), voucher-adjusted proportional refund calculation, step-by-step timeline.
- **`/account/wallet`:** Balance + full Credit/Debit `WalletTransaction` ledger.
- **`/account/addresses`:** Multiple saved addresses + default address (drives server-side delivery fee).
- **`/account/wishlist`:** Saved items with live stock & "Move to Cart".
- **`/account/reviews`:** `To Review` (delivered & unreviewed) + `Submitted Reviews`.
- **`/account/support`:** Ticket list, New Ticket (Category + owned Order dropdown + attachments), Chat view, 1–5 ⭐ rating on `RESOLVED`.
- **`/account/profile`:** Profile info & password change.

---

## 2. Public Seller Profile & Storefront — `/shop/[id]`
Accessible directly from every **Product Details page (`/products/[id]`)** via a rich Seller Card ("Visit Storefront").

- **Shop Header & Trust Signals:**
  - Shop Banner & Logo/Avatar (`logo_url`, `banner_url`)
  - Shop Name + **Verified Seller Badge** (`is_verified`)
  - Shop Bio / Description, Location/City, Contact, Member Since (`created_at`)
  - **Live Store Metrics:** Average Rating + Total Reviews, Total Products, Total Units Sold, Q&A Response Rate
- **Storefront Catalog (Inside `/shop/[id]`):**
  - Search bar & Category filter scoped to this seller's products
  - Sort by: `Newest` | `Best Selling` | `Price: Low to High` | `Top Rated`
  - Flash Sale badge & live stock indicator on each product card

---

## 3. Seller Dashboard — `/seller/*`
Layout: Dedicated Seller Sidebar (Shop name, Verified badge, `"View My Public Profile (/shop/[id])"` link, `"Switch to Buyer Account"` toggle).

### A. Seller Analytics & Revenue Overview (`/seller`)
- **KPI Summary Cards:**
  - **Total Products** (Active / Out of Stock breakdown)
  - **Total Units Sold** (Lifetime + This Month)
  - **Total Revenue** (Gross Sales vs Net Earnings after Platform Commission)
  - **Pending Orders to Pack** (Urgent action queue)
  - **Average Rating & Unanswered Q&A**
- **Revenue & Sales Charts:**
  - Daily / Weekly / Monthly Revenue & Order Count chart
  - **Top Selling Products** table (Units sold, Revenue generated, Remaining stock)
- **Low Stock Alerts:** Products/variants with `stock <= 5`

### B. Other Seller Pages
- **`/seller/orders`:** Item-level (sub-order) fulfillment (`To Pack` | `Packed` | `Shipped` | `Delivered` | `Cancelled`) + Printable Packing Slip.
- **`/seller/products`, `new`, `[id]/edit`:** Product CRUD, Image upload, Variant stock (single source of truth), Inline price/stock edit, Flash Sale toggle.
- **`/seller/questions`:** Unanswered customer Q&A + instant reply with notification.
- **`/seller/reviews`:** Product reviews & Report-to-Support option.
- **`/seller/earnings`:** Gross sales − Platform Commission = Net Payable, Payout requests & history.
- **`/seller/support`:** Direct tickets to Unified Support Team (`/support`).
- **`/seller/settings`:** Public profile settings (`shop_name`, `description`, `contact`, `city`, `logo_url`, `banner_url`) + verification status.

---

## 4. Schema Additions for Seller Profile & Analytics
- `Seller`: add `logo_url`, `banner_url`, `city`, `commission_rate` (default `0.05` / `0.10`), `created_at`.
- `OrderItem`: add `item_status` (`Confirmed | Packed | Shipped | Delivered | Cancelled`) for multi-seller fulfillment isolation.
- `SellerPayout`: `payout_id`, `seller_id`, `amount`, `status`, `requested_at`, `paid_at`.
