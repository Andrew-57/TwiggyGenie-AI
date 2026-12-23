# E-Commerce Defect Tracker

**Date:** 2026-12-23 | **Baseline Commit:** `d0ae699` (+ uncommitted accessibility fixes & audit reports)

| Defect ID | Severity | Area | Root Cause / Description | Affected File(s) / Route(s) | Status | Retest / Notes |
|---|---|---|---|---|---|---|
| **EC-01** | **Critical** | Payments / Refunds | No payment gateway integration, webhook signature verification, idempotent payment ledger, or refund/return workflow. | Backend API (`POST /api/payments/create`, `POST /api/orders/{id}/refund` → `404`) | **OPEN** | Commercial launch blocker; out of sandbox prototype scope. |
| **EC-02** | **Critical** | Tax / GST | No GST/tax calculation, CGST/SGST breakdown, HSN/SAC codes, or downloadable tax invoices. | `backend/app/commerce.py`, order preview (`tax_field_present: false`) | **OPEN** | Requires tax advisor + backend schema/calc implementation. |
| **EC-03** | **Critical** | Legal & Compliance | Missing `/privacy`, `/terms`, `/refund-policy`, `/contact`, cookie/storage notice, shipping policy, entity identity, GSTIN, and Grievance Officer. | `genie/app/` (`404` on policy routes) | **OPEN** | Requires qualified legal drafting & review before public launch. |
| **EC-04** | **Critical** | Transport Security | Local runtime serves HTTP on `:8080`; public HTTPS/TLS certificate & HSTS header are not active. | `nginx/nginx.conf`, `nginx/nginx.tls.conf.template` | **BLOCKED** | TLS template ready; requires public domain and valid TLS certificates. |
| **EC-05** | **High** | Auth / Comms | No transactional email/SMS provider and no password-reset endpoint (`POST /api/auth/forgot-password` → `404`). | Backend auth & notification layer | **OPEN** | Integrate SMTP/SES/SMS + expiring signed reset tokens. |
| **EC-06** | **High** | Session / Headers | Bearer JWT stored in `localStorage` (XSS exposure risk if XSS occurs) and no `Content-Security-Policy` header on HTTP `:8080`. | `genie/`, `nginx/nginx.conf` | **OPEN** | Add strict CSP header; consider HttpOnly/Secure/SameSite cookie migration with CSRF protection for commercial launch. |
| **EC-07** | **High** | Supply Chain | `npm audit --omit=dev` flags 2 advisories (`1` moderate, `1` high) in `postcss <=8.5.22` bundled via `next@15.5.31`. | `genie/package.json`, `genie/package-lock.json` | **OPEN** | Non-breaking patch unavailable; requires planned major upgrade (`next@16.5.3`) + full regression pass. |
| **EC-08** | **High** | AI Provider | Active OpenRouter key authenticates (`200`) but has `$0.00` spending limit (`403 openrouter_key_limit`). | `.env` / external OpenRouter account | **BLOCKED** | Pre-tool automatic deterministic fallback verified live; fund/raise key limit externally to enable live LLM calls. |
| **EC-09** | **Medium** | Accessibility / UX | `/profile` had 5 unlabeled form controls and lacked a **Delivery Address** input; budget lacked `min={1}`. | `genie/app/profile/page.tsx` | **FIXED & RETESTED PASS** | Linked all labels via `htmlFor`/`id`, added `#profile-address`. Chrome & Edge verified `unlabeled: []`, `hasAddressField: true`. |
| **EC-10** | **Medium** | Accessibility | `/genie` chat input lacked an accessible name. | `genie/app/genie/page.tsx` | **FIXED & RETESTED PASS** | Added `aria-label="Message Genie"`. Chrome & Edge verified `unlabeled: []`. |
| **EC-11** | **Medium** | Accessibility | Authenticated layout lacked a keyboard skip-to-content link. | `genie/components/DashboardShell.tsx` | **FIXED & RETESTED PASS** | Added `sr-only focus:not-sr-only` link targeting `#main-content` (`tabIndex={-1}`). Chrome & Edge verified `hasSkip: true`. |
| **EC-12** | **Medium** | Storefront Features | Missing coupons/discounts (`GET /api/coupons` → `404`), guest checkout, billing address, PIN-code validation, sorting/pagination, and abandoned-cart recovery. | Backend & `genie/` | **OPEN** | Required only if commercial retail feature parity is needed. |
| **EC-13** | **Medium** | Scalability | FastAPI `_rate_buckets` rate limiter is process-local (in-memory) and SQLite WAL is single-node. | `backend/app/main.py`, DB layer | **OPEN** | Acceptable for single-node staging; move rate limits to Redis & DB to PostgreSQL for multi-replica scaling. |
| **EC-14** | **Low** | Accessibility | Inline controls/links on `/login`, `/`, and `/restaurants/[id]` were `< 24px` tall. | `genie/app/login/page.tsx`, `genie/app/page.tsx`, `genie/app/restaurants/[id]/page.tsx` | **FIXED & RETESTED PASS** | Enlarged eye toggles (`min-w-[32px] min-h-[32px]`) and inline links (`min-h-[28px]` / `py-1.5`). Visible controls clean on Chrome & Edge retest. |
| **EC-15** | **Low** | QA Coverage | `pip-audit`, Firefox, Safari, physical Android/iOS browsers, `axe-core`, Lighthouse CLI, and manual screen-reader checks were not executed. | QA tooling / environment | **OPEN** | Execute prior to public commercial release. |
| **EC-16** | **Low** | Merchandising / Media | Dish/restaurant cards use clean typography rather than dish photo galleries; `/images/indian-feast.jpg` is `282 KB` JPEG. | `genie/public/images/`, catalog cards | **OPEN** | Optional polish: add WebP/AVIF + responsive `next/image` and dish imagery. |
| **EC-17** | **Info** | Core Platform | Core food ordering, atomic confirmation consumption (`[201, 400]` concurrent test), RBAC (`customer`/`admin`), 4 diets, 7 allergens, closed-restaurant blocking, SSE tracking, and non-root Docker runtime all work. | Full stack | **PASS (baseline)** | Confirmed across backend tests, eval suite, live HTTP probes, and browser checks. |

---

## Summary Counts
- **Fixed & Retested PASS:** `4` (`EC-09`, `EC-10`, `EC-11`, `EC-14`)
- **Open:** `10` (`EC-01`, `EC-02`, `EC-03`, `EC-05`, `EC-06`, `EC-07`, `EC-12`, `EC-13`, `EC-15`, `EC-16`)
- **Blocked (External):** `2` (`EC-04`, `EC-08`)
- **Informational (Verified Working):** `1` (`EC-17`)
