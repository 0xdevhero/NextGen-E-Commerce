# Security & Verification Summary

## 1. Authentication & Session Security
- **JWT Signing:** HS256 via `jose` (`src/lib/jwt.ts`); `JWT_SECRET` is required from environment variables with no hardcoded fallback.
- **Cookie Flags:** `httpOnly: true`, `sameSite: "lax"`, `secure: true` in production (`src/lib/auth.ts`).
- **Real-Time Ban Enforcement:** `getSession()` verifies `is_banned` and current `role` against PostgreSQL on every authenticated API request.
- **Edge Route Protection:** `src/middleware.ts` enforces role access on `/account/*`, `/seller/*`, `/support/*`, and `/admin/*` before page rendering.

## 2. Abuse & Brute-Force Protection
- **Rate Limiting:** `src/lib/rate-limit.ts` limits `/api/auth/login` (10 req / 5 min per IP) and `/api/auth/register` (5 req / 10 min per IP) with `429` responses.
- **Production Demo Guard:** `/api/auth/demo-login` and `/api/demo/simulate-race` are disabled in production (`NODE_ENV === "production"`).
- **HTTP Security Headers:** `next.config.ts` sets `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.

## 3. Financial & Data Integrity
- **Atomic Checkout:** Stock, variant stock, voucher usage, and wallet deductions use conditional SQL `UPDATE ... WHERE ...` inside `prisma.$transaction`.
- **Server-Side Delivery Fee:** Checkout computes delivery fees server-side from `delivery_speed` (`standard` = 0, `express` = 60).
- **Idempotent Cancellations & Refunds:** Order cancellation uses atomic status claiming inside `$transaction`, restores both product and variant stock, and records `WalletTransaction` entries. Return completion checks existing refund transactions to prevent double-crediting.
- **Voucher-Adjusted Refunds:** Return refund amounts proportionally deduct order-level voucher discounts.
- **Review & Support Isolation:** Flagging a review marks `is_flagged: true` for Admin review without hiding it from the public; `is_internal` support notes are stripped from customer/seller responses; `order_id` ownership is verified server-side on ticket creation.
