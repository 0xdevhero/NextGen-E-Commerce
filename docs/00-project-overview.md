# NextGen E-Commerce — Project Overview & Requirements

**Course:** CSE346.17 — Information System Design & Software Engineering Lab (Southeast University)  
**Case Study:** Daraz Bangladesh Limited  
**Project Title:** *NextGen E-Commerce: Designing & Implementing an Optimized Platform*  
**Team Members:**
- Md. Hussainur Rahman Hero (`2022200000061`)
- Dipika Mondal (`2023100000475`)
- Umme Salma (`2024000000358`)
- Maksuduer Rahman Shrabon (`2023200000624`)

---

## 1. Core Problems & Proposed Solutions (Report + Proposal)

| # | Problem Identified | Report + Proposal Solution | Extra Value-Add for Defense |
|---|---|---|---|
| 1 | **Manipulated & Fake Product Reviews** | Verified-purchase reviews only (`Delivered` orders), `"Verified Purchase"` badge, user report/flag option, admin moderation, **automated flag algorithm for repetitive/spam patterns**. | Automated duplicate/burst spam detector + Trust/Authenticity indicators. |
| 2 | **Cluttered User Interface (UI)** | Clean, minimal, responsive layout without excessive pop-ups or banners; **intuitive single-page checkout**. | Modern minimal storefront + One-Click Demo Login (Customer/Seller/Admin) for easy viva demo. |
| 3 | **Inefficient Search & Filtering** | Keyword search + filters (Category, Min/Max Price, Brand, Rating, Availability) + Sort & Reset; **tag-based contextual indexing & fuzzy query matching**. | Instant auto-suggestions dropdown + typo-tolerant fuzzy matching. |
| 4 | **Inventory Management & Race Conditions** | Atomic DB transactions (`stock_quantity >= 0` constraint) + **transaction locking & real-time socket/SSE stock sync** across sessions. | **"Simulate Flash Sale (Race Condition Test)"** button/script in Admin/Demo panel proving 1 item = max 1 successful concurrent order. |
| 5 | **Opaque Return & Refund Tracking** | Order-linked return request form + step-by-step lifecycle tracker (`Request Submitted` → `Under Review` → `Approved` → `Return in Progress` → `Refund Processing` → `Completed`) + **automated wallet updates**. | Usable Customer Wallet balance for future checkouts + full status history log. |

---

## 2. User Roles (3 Main Roles)
1. **Customer:** Register/Login, Search & Filter, Cart & Single-Page Checkout, Payment (COD / Demo Digital / Wallet), Order & Delivery Tracking, Verified Reviews, Return Requests & Refund Tracking.
2. **Seller:** Shop profile, Add/Edit/Delete products, Manage prices & stock quantities, View seller orders.
3. **Administrator:** Manage users & sellers, Manage products & orders, Moderate flagged reviews, Update return/refund statuses, Run/view Concurrency & ACID verification tests.

---

## 3. Baseline Database Entities (From Chapter 4.3 + Proposal Additions)
Original 9 tables from Report + 1 supporting history table:
1. `Users` (`user_id`, `name`, `email`, `password`, `phone`, `address`, `role`, `wallet_balance`, `created_at`)
2. `Sellers` (`seller_id`, `user_id`, `shop_name`, `contact`)
3. `Categories` (`category_id`, `category_name`)
4. `Products` (`product_id`, `seller_id`, `category_id`, `product_name`, `brand`, `tags`, `description`, `price`, `stock_quantity`, `image_url`, `created_at`)
5. `Orders` (`order_id`, `user_id`, `order_date`, `total_amount`, `shipping_address`, `order_status`)
6. `Order_Items` (`order_item_id`, `order_id`, `product_id`, `quantity`, `unit_price`)
7. `Payments` (`payment_id`, `order_id`, `payment_method`, `amount`, `payment_status`, `transaction_id`)
8. `Reviews` (`review_id`, `user_id`, `product_id`, `order_item_id`, `rating`, `comment`, `verified_purchase`, `is_flagged`, `flag_reason`, `moderation_status`, `review_date`)
9. `Returns` (`return_id`, `order_item_id`, `user_id`, `reason`, `return_status`, `refund_amount`, `request_date`)
10. `Return_Status_History` (`history_id`, `return_id`, `status`, `note`, `changed_at`)

---

## 4. Recommended Tech Stack (Phase 1 Decision)
- **Frontend & UI:** Next.js (App Router, React) + Tailwind CSS
- **Backend & API:** Next.js API Route Handlers (Node.js runtime)
- **Database & ORM:** SQLite (or PostgreSQL) + Prisma ORM (ACID transactions & row locking)
- **Real-Time Stock Sync:** Server-Sent Events (SSE)
- **Security:** `bcrypt` password hashing, HTTP-only cookie/JWT sessions, server-side price & stock validation
