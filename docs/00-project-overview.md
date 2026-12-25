# NextGen E-Commerce — Project Overview & Requirements

**Course:** CSE346.17 — Information System Design & Software Engineering Lab (Southeast University)  
**Case Study:** Daraz Bangladesh Limited  
**Project Title:** *NextGen E-Commerce: Designing & Implementing an Optimized Platform*  
**Live Deployment:** https://nextgenecommercebd.vercel.app

**Team Members:**
- Md. Hussainur Rahman Hero (`2022200000061`)
- Dipika Mondal (`2023100000475`)
- Umme Salma (`2024000000358`)
- Maksuduer Rahman Shrabon (`2023200000624`)

---

## 1. Core Problems & Implemented Solutions

| # | Problem Identified | Implemented Solution |
|---|---|---|
| 1 | **Manipulated & Fake Product Reviews** | Only verified buyers with `Delivered` orders can submit reviews. Users can report suspicious reviews to an Admin moderation queue (`is_flagged`), preventing malicious instant hiding. |
| 2 | **Cluttered User Interface (UI)** | Clean, responsive layout with a top branding bar, collapsible left sidebar, single-page checkout, and strictly separated role portals (`/account`, `/seller`, `/support`, `/admin`). |
| 3 | **Inefficient Search & Filtering** | Typo-tolerant fuzzy search (Levenshtein distance + weighted brand/tag/category scoring) with price, rating, availability, and flash-sale filters. |
| 4 | **Inventory Race Conditions** | Atomic PostgreSQL conditional updates (`UPDATE ... WHERE stock_quantity >= qty`) inside Prisma `$transaction` for products, variants, vouchers, and wallet balances. |
| 5 | **Opaque Return & Support Workflows** | Order-linked return lifecycle with voucher-adjusted idempotent wallet refunds, plus a dedicated Unified Support Portal for both Customers and Sellers with full agent activity tracking. |

---

## 2. System Roles (5-Role RBAC)

1. **Customer (`customer`):** Storefront browsing, cart/checkout, order tracking, returns, wallet ledger, wishlist, and support tickets.
2. **Seller (`seller`):** Public storefront (`/shop/[id]`), revenue & sales analytics, item-level order fulfillment, product/stock management, Q&A replies, earnings & payout requests, and seller support tickets.
3. **Support Agent (`support_agent`):** Unified Inbox handling Customer & Seller tickets, internal team notes, canned replies, availability status, personal activity log, and submitting refund/cancel approval requests.
4. **Support Lead (`support_lead`):** Live team monitoring, approving/rejecting refund & cancel requests, provisioning new `support_agent` accounts, and exporting team activity logs.
5. **Admin (`admin`):** Platform GMV command center, order management, return refunds, review moderation, user block/unblock, seller verification/commission/payouts, vouchers, and immutable audit logs.
