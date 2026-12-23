# E-Commerce Initial Audit — Twiggy Genie

**Audit Date:** 2026-12-23  
**Git Baseline:** `d0ae699` (post-audit fixes verified live on `http://localhost:8080`)  
**Product Scope:** AI-powered food-ordering & MCP commerce platform (NOT a retail storefront with payment processing).

---

## 1. Architecture & Technology Stack
| Layer | Technology | Container / Runtime |
|---|---|---|
| Frontend | Next.js 15.5.31, React 19, TypeScript, Tailwind CSS, Framer Motion | `genie` (`node:22-alpine`, non-root `uid=1001`) |
| Backend Commerce API | FastAPI, SQLAlchemy ORM, Pydantic v2, LangGraph | `backend` (`python:3.12-slim`, non-root `uid=10001`) |
| Remote Tool Server | Official Python MCP SDK v2.4.0 (`MCPServer`, Streamable HTTP `/mcp`) | `mcp_server` (`python:3.12-slim`, non-root `uid=10001`) |
| Database | SQLite WAL (`PRAGMA foreign_keys=ON`, `busy_timeout=5000`) | Persistent volume `twiggy_data:/data/twiggy.db` |
| Reverse Proxy | Nginx 1.27 Alpine | `nginx` (host ports `8080:80`, `8443:443`) |
| Roles | Two strict roles only: `customer` and `admin` | Enforced via bcrypt + HS256 JWT |
| Payment / Shipping / Email | **NOT IMPLEMENTED** (simulated lifecycle, `delivery_fee: 0`) | External commercial integrations absent |

---

## 2. Severity-Classified Findings Summary

### Critical (Launch Blockers for Real-Money Commercial E-Commerce)
- **EC-01 (Critical):** No payment gateway, webhook signature verification, idempotent payment ledger, or refund/return workflow (`/api/payments/create`, `/api/orders/{id}/refund` return `404`).
- **EC-02 (Critical):** No tax/GST calculation or invoice generation (`tax_field_present: false` on order preview).
- **EC-03 (Critical):** No legal/compliance pages (`/privacy`, `/terms`, `/refund-policy`, `/contact` all return `404`), no Grievance Officer, no business identity/GSTIN disclosures.
- **EC-04 (Critical):** Public HTTPS/TLS is not active locally (`nginx/nginx.tls.conf.template` prepared; no domain/certificates mounted).

### High
- **EC-05 (High):** No transactional email/SMS confirmations or password-reset flow (`POST /api/auth/forgot-password` returns `404`).
- **EC-06 (High):** `localStorage` stores Bearer JWT (accessible to XSS if an XSS flaw occurred); no `Content-Security-Policy` header set yet on HTTP `:8080`.
- **EC-07 (High):** `npm audit --omit=dev` flags `postcss <=8.5.22` bundled via `next@15.5.31` (fix requires breaking upgrade to `next@16.5.3`).
- **EC-08 (High):** OpenRouter API key has `$0.00` limit (`403 openrouter_key_limit`); live LLM ordering is externally blocked (safe automatic fallback verified live).

### Medium
- **EC-09 (Medium):** `/profile` had 5 unlabeled form controls and lacked a **Delivery Address** field — **FIXED & RETESTED PASS**.
- **EC-10 (Medium):** `/genie` chat input lacked `aria-label` — **FIXED & RETESTED PASS**.
- **EC-11 (Medium):** Missing keyboard skip-to-content link in `DashboardShell` — **FIXED & RETESTED PASS**.
- **EC-12 (Medium):** No coupons/discounts (`/api/coupons` `404`), no guest checkout, no PIN-code validation, no abandoned-cart analytics.
- **EC-13 (Medium):** Process-local FastAPI rate limiting (`_rate_buckets`) is single-worker only (move to Redis when scaling horizontally).

### Low
- **EC-14 (Low):** Inline links on `/login`, `/`, and `/restaurants/[id]` were `< 24px` tall — **FIXED & RETESTED PASS**.
- **EC-15 (Low):** `pip-audit`, Firefox, Safari, Android/iOS browsers, axe-core/Lighthouse CLI, and manual screen-reader sessions were not executed in this environment.
- **EC-16 (Low):** Dish/restaurant cards use clean typography instead of dish photo galleries.

### Informational
- **EC-17 (Info):** Core food-ordering flow, atomic confirmation consumption (`[201, 400]` concurrent test), per-user isolation, all 4 diets, all 7 allergens, closed-restaurant rules, SSE order tracking, and non-root Docker runtime are verified working.
