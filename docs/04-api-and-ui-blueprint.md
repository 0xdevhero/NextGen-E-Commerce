# Phase 4: API Contract, Core Algorithms & UI/UX Blueprints

This document defines the REST API endpoints, core business logic algorithms, and UI/UX page blueprints for **NextGen E-Commerce**.

---

## 1. REST API Endpoint Map

### A. Authentication & Session
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new Customer or Seller account (`bcrypt` password hash) |
| `POST` | `/api/auth/login` | Public | Authenticate user and set HTTP-only session cookie |
| `POST` | `/api/auth/demo-login` | Public | One-click demo login for Customer, Seller, or Admin (for presentation) |
| `POST` | `/api/auth/logout` | Authenticated | Clear session cookie |
| `GET` | `/api/auth/me` | Authenticated | Return current user profile, role, and `wallet_balance` |

### B. Products, Smart Search & Live Stock
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | Smart search & filter (`q`, `category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `inStock`, `sort`) |
| `GET` | `/api/products/[id]` | Public | Product details, seller info, live stock, and approved verified reviews |
| `GET` | `/api/products/stream` | Public | Server-Sent Events (SSE) stream broadcasting real-time stock updates |
| `POST` | `/api/seller/products` | Seller | Create a new product listing |
| `PATCH` | `/api/seller/products/[id]` | Seller | Update product price, details, tags, or `stock_quantity` |
| `DELETE` | `/api/seller/products/[id]` | Seller | Remove a product listing |

### C. Checkout & Orders
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/checkout` | Customer | Atomic transaction: validate & lock stock, create Order/Order_Items/Payment, deduct Wallet if used, broadcast SSE stock update |
| `GET` | `/api/orders` | Customer / Seller / Admin | List orders scoped to user role |
| `GET` | `/api/orders/[id]` | Owner / Admin | View full order details, items, and payment status |
| `PATCH` | `/api/admin/orders/[id]/status` | Admin | Transition order status (`Pending` → `Confirmed` → `Shipped` → `Delivered` / `Cancelled`) |

### D. Verified Reviews & Moderation
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/reviews` | Customer | Submit review (allowed only if linked `Order` is `Delivered` and not yet reviewed); runs automated spam/duplicate check |
| `POST` | `/api/reviews/[id]/flag` | Customer | Flag a suspicious review for admin moderation |
| `GET` | `/api/admin/reviews/flagged` | Admin | List all flagged reviews |
| `PATCH` | `/api/admin/reviews/[id]/moderate` | Admin | Approve or hide a flagged review |

### E. Returns, Refund Tracker & Automated Wallet
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/returns` | Customer | Submit return request for a delivered `order_item_id` |
| `GET` | `/api/returns` | Customer / Admin | List return requests with full `Return_Status_History` timeline |
| `PATCH` | `/api/admin/returns/[id]/status` | Admin | Advance return lifecycle status; automatically credits `Users.wallet_balance` when status becomes `Completed` |

### F. Concurrency & ACID Verification Simulator
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/demo/simulate-race` | Admin / Demo | Fires parallel checkout requests against a 1-stock item and returns exact success vs. `409 Conflict` counts |

---

## 2. Core Algorithms

### 1. Smart Fuzzy Search & Tag Scoring
1. Tokenize the search query `q` into lowercase terms.
2. Score each product using:
   - **Exact / Prefix Match** on `product_name` and `brand` (highest weight)
   - **Fuzzy Similarity (Levenshtein distance)** to tolerate minor typos (e.g., `smasung` → `Samsung`)
   - **Tag Contextual Match** against comma-separated `tags` (e.g., `wireless`, `earbuds`, `gaming`)
3. Filter by `category`, `brand`, `minPrice`, `maxPrice`, `minRating`, and `inStock`.
4. Sort by relevance score, price (asc/desc), or average rating.

### 2. Race-Condition-Safe Atomic Stock Deduction
1. Wrap the entire checkout in `prisma.$transaction(...)`.
2. For each cart item, run a conditional atomic update:
   ```sql
   UPDATE Products
   SET stock_quantity = stock_quantity - :qty
   WHERE product_id = :id AND stock_quantity >= :qty;
   ```
3. If the affected row count is `0`, throw an insufficient-stock error so the transaction rolls back cleanly (`409 Conflict`).
4. If `payment_method === 'Wallet'`, verify and deduct `Users.wallet_balance` inside the same transaction.
5. After transaction commit, emit the updated `stock_quantity` over the SSE `/api/products/stream` channel.

### 3. Automated Spam/Fake Review Flagging
When `POST /api/reviews` receives a verified buyer's review:
1. **Duplicate Text Check:** Check if the exact normalized comment already exists on the same product.
2. **Burst Check:** Check if the same `user_id` submitted more than 3 reviews within the last 60 seconds.
3. If either rule triggers, store the review with `is_flagged = true`, `moderation_status = 'flagged'`, and `flag_reason`, surfacing it in the Admin Moderation Queue.

---

## 3. UI/UX Design System & 7 Core Pages
*(Aligned with Report **Figure 4.4(a)–(f)**)*

- **Design Principles:** Clean white/slate surfaces, subtle borders, generous whitespace, zero promotional pop-ups or cluttered banners, and a restrained warm orange accent (`#F85606`) for primary CTAs.
- **Core Pages:**
  1. **`/login` & `/register`:** Email/password forms + One-Click Demo Login buttons (Customer, Seller, Admin).
  2. **`/` (Storefront):** Sticky header with live-suggestion search bar, left filter sidebar (Category, Brand, Price Range, Rating, In-Stock), and responsive product grid with live stock badges.
  3. **`/products/[id]`:** Product gallery/details, real-time stock indicator, Add to Cart, and Verified Reviews section (`"Verified Purchase"` badges + Flag button).
  4. **`/checkout` (Single-Page Checkout):** Cart summary, shipping address form, payment method selector (`COD`, `bKash Demo`, `Card Demo`, `Wallet`), and Place Order button on one clean page.
  5. **`/orders` (Orders & Return Tracker):** Order history, `"Write Verified Review"` (unlocked on `Delivered`), Return Request modal, visual step-by-step Return/Refund Progress Tracker, and current Wallet Balance.
  6. **`/seller` (Seller Dashboard):** Add/Edit/Delete products, update stock & tags, and view incoming orders.
  7. **`/admin` (Admin Dashboard):** Order status management, Flagged Reviews moderation queue, Return lifecycle updater, and **"Simulate Flash Sale (Race Condition Test)"** panel.
