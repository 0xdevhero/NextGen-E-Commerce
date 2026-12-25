# NextGen E-Commerce — Optimized Multi-Vendor Marketplace

**Live Production URL:** https://nextgenecommercebd.vercel.app  
**Course:** CSE346.17 — Information System Design & Software Engineering Lab (Southeast University)  
**Case Study:** Daraz Bangladesh Limited

---

## Lead Developer & Architect

- **Developed & Engineered By:** **Md. Hussainur Rahman Hero** (`2022200000061`)
  - Full-Stack Next.js 15 Architecture, Neon PostgreSQL + Prisma Schema, Role-Based Dashboards (`/account`, `/seller`, `/support`, `/admin`), Security Hardening, UI/UX Design System, Automated Vitest TDD Suite & Vercel Production Deployment.

## Team Members

| Name | Student ID |
|---|---|
| Md. Hussainur Rahman Hero *(Lead Developer)* | `2022200000061` |
| Dipika Mondal | `2023100000475` |
| Umme Salma | `2024000000358` |
| Maksuduer Rahman Shrabon | `2023200000624` |

---

## Key Problems Solved

1. **Manipulated & Fake Reviews:** Only customers with `Delivered` orders can submit reviews (`Verified Purchase`). Reported reviews go to an Admin moderation queue without immediately hiding genuine reviews.
2. **Cluttered UI & Navigation:** Clean, responsive UI with a top branding bar, collapsible left sidebar, and dedicated role-based portals for Customers, Sellers, Support Team, and Admins.
3. **Inefficient Search & Filtering:** Typo-tolerant fuzzy search (Levenshtein distance + tag/brand/category weighting) with price, rating, stock, and flash-sale filters.
4. **Inventory Race Conditions:** Atomic PostgreSQL `UPDATE ... WHERE stock_quantity >= qty` inside Prisma `$transaction`, preventing overselling under concurrent flash-sale traffic.
5. **Opaque Returns & Support:** Step-by-step return lifecycle (`Request Submitted` → `Completed`) with idempotent automated wallet refunds, plus a dedicated Unified Support Portal for both Customers and Sellers with agent activity tracking.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, TypeScript, Edge Middleware)
- **Styling:** Tailwind CSS v4 + Lucide Icons
- **Database & ORM:** Neon Serverless PostgreSQL + Prisma ORM
- **Authentication & Security:** JWT (`jose`) in `httpOnly` + `Secure` + `SameSite=Lax` cookies, `bcryptjs` password hashing, IP rate limiting, HTTP security headers, and real-time ban enforcement.
- **Deployment:** Vercel (CI/CD auto-deploy from GitHub `main`)

---

## Portals & Roles

| Role | Entry Route | Capabilities |
|---|---|---|
| **Customer** | `/account` | Storefront shopping, cart/checkout, order tracking, returns, wallet ledger, wishlist, support tickets |
| **Seller** | `/seller` | Revenue & sales analytics, item-level order fulfillment, product & stock management, Q&A, earnings/payouts, public storefront (`/shop/[id]`) |
| **Support Agent** | `/support` | Unified Inbox (Customer + Seller tickets), internal notes, canned replies, agent stats & activity log, refund/cancel approval requests |
| **Support Lead** | `/support/team` | Live team monitor, approve/reject refund & cancel requests, provision new support agents, CSV activity export |
| **Admin** | `/admin` | Platform GMV command center, order management, return refunds, review moderation, user block/unblock, seller verification & payouts, vouchers, audit log |

---

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables (`.env.local`):**
   ```env
   DATABASE_URL="postgresql://..."
   DATABASE_URL_UNPOOLED="postgresql://..."
   JWT_SECRET="your-strong-random-secret"
   ```
3. **Push Prisma schema & seed database:**
   ```bash
   npx prisma db push
   npm run db:seed
   ```
4. **Run development server:**
   ```bash
   npm run dev
   ```

---

## Demo Accounts (Seeded Password: `password123`)

- **Customer:** `customer@nextgen.bd` (`/login`)
- **Seller:** `seller@nextgen.bd` (`/seller/login`)
- **Support Lead:** `support.lead@nextgen.bd` (`/support/login`)
- **Support Agent:** `karim.support@nextgen.bd` (`/support/login`)
- **Admin:** `admin@nextgen.bd` (`/admin/login`)

---

## Documentation Index

- [00 — Project Overview](docs/00-project-overview.md)
- [01 — Architecture & Feature Roadmap](docs/01-master-roadmap.md)
- [02 — Database Design & ERD](docs/02-database-design.md)
- [03 — System & Process Diagrams](docs/03-system-diagrams.md)
- [04 — API & UI Blueprint](docs/04-api-and-ui-blueprint.md)
- [05 — Security & Testing Plan](docs/05-security-and-testing-plan.md)
- [08 — Unified Support Portal](docs/08-support-portal-blueprint.md)
- [09 — Customer & Seller Blueprint](docs/09-customer-and-seller-blueprint.md)
- [10 — Admin Command Center](docs/10-admin-dashboard-blueprint.md)
