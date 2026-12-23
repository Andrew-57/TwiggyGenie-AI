# Twiggy Genie — Consolidated E-Commerce Quality, Security & Launch Compliance Audit

**Audit Date:** 2026-12-23  
**Git Baseline:** `6cc9160` (combines all 12 individual `docs/ECOMMERCE_*.md` reports verbatim)  
**Target Runtime:** `http://localhost:8080` (local Docker Compose stack via Nginx)  
**Commercial Launch Decision:** **NOT READY — CRITICAL ISSUES REMAIN** *(for real-money commercial retail/food-delivery launch)*  
**Sandbox / Competition Prototype:** **CORE PASS** *(two-role `customer` / `admin` ordering, MCP `/mcp`, guardrails, deterministic fallback, and Chrome/Edge WCAG 2.2 AA DOM checks verified live)*

---

## Table of Contents

- [1. Executive Launch Acceptance](#1-executive-launch-acceptance) (`ECOMMERCE_FINAL_LAUNCH_ACCEPTANCE_REPORT.md`)
- [2. Initial Audit](#2-initial-audit) (`ECOMMERCE_INITIAL_AUDIT.md`)
- [3. Functional Test Report](#3-functional-test-report) (`ECOMMERCE_FUNCTIONAL_TEST_REPORT.md`)
- [4. Security Audit](#4-security-audit) (`ECOMMERCE_SECURITY_AUDIT.md`)
- [5. Privacy & Legal Compliance Report](#5-privacy-legal-compliance-report) (`ECOMMERCE_PRIVACY_COMPLIANCE_REPORT.md`)
- [6. Accessibility Report (WCAG 2.2 AA)](#6-accessibility-report-wcag-22-aa) (`ECOMMERCE_ACCESSIBILITY_REPORT.md`)
- [7. Performance Report](#7-performance-report) (`ECOMMERCE_PERFORMANCE_REPORT.md`)
- [8. Browser & Device Compatibility Report](#8-browser-device-compatibility-report) (`ECOMMERCE_BROWSER_COMPATIBILITY_REPORT.md`)
- [9. Business Readiness Report](#9-business-readiness-report) (`ECOMMERCE_BUSINESS_READINESS_REPORT.md`)
- [10. Defect Tracker](#10-defect-tracker) (`ECOMMERCE_DEFECT_TRACKER.md`)
- [11. Regression Test Report](#11-regression-test-report) (`ECOMMERCE_REGRESSION_TEST_REPORT.md`)
- [12. Production Deployment Checklist](#12-production-deployment-checklist) (`ECOMMERCE_PRODUCTION_DEPLOYMENT_CHECKLIST.md`)

---

## 1. Executive Launch Acceptance

*Source: `ECOMMERCE_FINAL_LAUNCH_ACCEPTANCE_REPORT.md`*

**Audit Date:** 2026-12-23  
**Git Baseline:** `d0ae699` (+ accessibility fixes & 12 e-commerce audit reports)

---

### Launch Decision

> ### **NOT READY — CRITICAL ISSUES REMAIN** *(for real-money commercial retail/food-delivery launch)*
>
> **Important scope distinction:**  
> - **Commercial e-commerce launch (accepting real customer money publicly):** **NOT READY** due to missing payment gateway/refunds (`EC-01`), GST/tax invoices (`EC-02`), mandatory legal/policy pages & disclosures (`EC-03`), inactive public HTTPS/TLS (`EC-04`), missing password reset/transactional emails (`EC-05`), missing CSP & `localStorage` JWT trade-off (`EC-06`), and unpatched `postcss <=8.5.22` advisories in `next@15.5.31` (`EC-07`).  
> - **Competition / sandbox AI-ordering MCP prototype:** **CORE PASS** — two-role (`customer`/`admin`) food ordering, 120 restaurants & 3,000 dishes across 6 cities, diet/allergen/budget/closed-restaurant guardrails, atomic order confirmation (`[201, 400]`), Streamable HTTP MCP (`/mcp`), SSE tracking, deterministic evals, non-root Docker stack, and Chrome/Edge accessibility fixes are all built and verified live. Live OpenRouter LLM ordering remains externally blocked by the `$0.00` API key limit (`EC-08`).

---

### 1. Completed & Verified Checks (PASS)
- **Commerce & Guardrails:** Browse/filter 120 restaurants & 3,000 dishes; strict `veg`/`jain`/`eggetarian`/`nonveg` & 7-allergen enforcement; closed-restaurant blocking; exact subtotal math; single-use atomic `CONF-*` confirmation (`[201, 400]` concurrent double-submit); SSE order tracking; owner cancellation & double-cancel guard (`400`).
- **Auth & Security:** Bcrypt + HS256 JWT; strict two-role RBAC (`customer` / `admin`; `"staff"` → `422`); signup forces `customer`; `ENVIRONMENT=production` blocks privileged `/api/eval/token`; cross-account isolation (`empty` cart, `400` conf, `404` track/cancel); parameterized SQLi defense (`0` rows); explicit CORS; rate limiting (single-node); non-root containers (`10001`/`1001`); port isolation via Nginx; zero leaked secrets.
- **Accessibility Fixes Applied & Retested:** Linked all 5 `/profile` labels + added `#profile-address` **Delivery Address** field; added `aria-label="Message Genie"` on `/genie`; added keyboard skip-to-content link in `DashboardShell`; enlarged touch targets on `/login`, `/`, and `/restaurants/[id]`. Retested PASS in Chrome (4 viewports) & Edge (`1440×900`): `unlabeled: []`, `badButtons: 0`, `hasSkip: true`, `hasAddressField: true`, `0px` horizontal overflow.
- **Regression & Performance:** `pytest tests/ -v` (`17 passed in 28.23s`), `next build` (`11/11` routes, `TSC_EXIT=0`), local `/images/indian-feast.jpg` (`1400px`, zero demo buttons on `/login`), sequential API latency `4.1–7.4 ms` avg, burst `20/20` HTTP `200` (`25.6 ms` avg).
- **Eval Framework:** `40/40 (100.0%)` sample intents (`vacuous_count: 1`, `0` violations) + `10/10` extended scenarios (verified in `evals/reports/latest.json`; see `ECOMMERCE_REGRESSION_TEST_REPORT.md` for exact recalculated totals).

---

### 2. Failed / Missing Items (Commercial Launch Blockers)
- **EC-01 (Critical):** No payment gateway, webhook verification, payment idempotency, or refund/return workflow.
- **EC-02 (Critical):** No GST/tax calculation or invoice generation.
- **EC-03 (Critical):** Missing `/privacy`, `/terms`, `/refund-policy`, `/contact`, cookie/storage notice, shipping policy, entity identity, GSTIN, and Grievance Officer.
- **EC-05 (High):** No transactional email/SMS provider or password-reset flow (`404`).
- **EC-06 (High):** No `Content-Security-Policy` header on HTTP `:8080`; JWT stored in `localStorage` instead of `HttpOnly; Secure; SameSite` cookies.
- **EC-07 (High):** `npm audit --omit=dev` flags 2 advisories in `postcss <=8.5.22` bundled via `next@15.5.31` (upgrade path: `next@16.5.3`).
- **EC-12 / EC-13 (Medium):** No coupons/guest checkout/PIN validation/analytics; in-memory rate limiting & SQLite WAL are single-node only.

---

### 3. Externally Blocked Items
- **EC-04 (Critical):** Public HTTPS/TLS certificates & domain not provisioned (Nginx TLS template prepared).
- **EC-08 (High):** OpenRouter API key has `$0.00` spending limit (`403 openrouter_key_limit`); automatic deterministic fallback works live.

---

### 4. Not Tested Items
- **Browsers & Devices:** Firefox, Safari (WebKit), physical Android Chrome, physical iOS Safari.
- **Accessibility Tooling:** `axe-core`, Lighthouse CLI, manual screen-reader (NVDA/JAWS/VoiceOver) sessions.
- **Security & Ops:** `pip-audit`, encrypted off-host backups, Core Web Vitals (LCP/INP/CLS), sustained k6 load testing, external monitoring/alerting.
- **Legal:** Formal DPDP Act, Consumer Protection (E-Commerce) Rules, Legal Metrology, GST, and RBI/PCI review.

---

### 5. Required Actions Before Commercial Launch
1. **Legal & Compliance:** Draft and have counsel approve Privacy Policy, Terms, Cookie/Storage notice, Delivery Policy, Cancellation/Refund Policy, entity/GSTIN/FSSAI disclosures, Grievance Officer contact, and DPDP data deletion/export workflows.
2. **Payments & Tax:** Integrate a sandbox-first PCI-compliant Indian payment aggregator (e.g., Razorpay/PayU/Stripe India) with signed webhooks, idempotency keys, full/partial refunds, and GST calculation/invoicing.
3. **Communications & Security:** Configure SMTP/SES + SMS for receipts & password reset; add strict CSP header; migrate auth session to `HttpOnly; Secure; SameSite` cookies (+ CSRF token) if desired; upgrade `next` past `postcss <=8.5.22` with full regression pass; run `pip-audit`.
4. **Infrastructure & AI:** Provision domain + TLS certificates (activate `nginx.tls.conf.template` + HSTS); add scheduled encrypted off-host backups & monitoring; migrate SQLite → PostgreSQL + Redis rate limiting for multi-replica scale; raise/fund OpenRouter key limit externally to unlock live LLM ordering (and verify live tool calling).
5. **Cross-Browser / QA Sign-off:** Run Firefox, Safari, physical Android/iOS, `axe-core`, Lighthouse, NVDA/VoiceOver, and sustained load tests before opening to the public.
6. **Repository Publishing:** Push to a public GitHub repository only when approved by the project owner.

---

### 6. Report Index (`docs/ECOMMERCE_*.md`)
1. `ECOMMERCE_INITIAL_AUDIT.md`
2. `ECOMMERCE_FUNCTIONAL_TEST_REPORT.md`
3. `ECOMMERCE_SECURITY_AUDIT.md`
4. `ECOMMERCE_PRIVACY_COMPLIANCE_REPORT.md`
5. `ECOMMERCE_ACCESSIBILITY_REPORT.md`
6. `ECOMMERCE_PERFORMANCE_REPORT.md`
7. `ECOMMERCE_BROWSER_COMPATIBILITY_REPORT.md`
8. `ECOMMERCE_BUSINESS_READINESS_REPORT.md`
9. `ECOMMERCE_DEFECT_TRACKER.md`
10. `ECOMMERCE_REGRESSION_TEST_REPORT.md`
11. `ECOMMERCE_PRODUCTION_DEPLOYMENT_CHECKLIST.md`
12. `ECOMMERCE_FINAL_LAUNCH_ACCEPTANCE_REPORT.md` *(this document)*

---

## 2. Initial Audit

*Source: `ECOMMERCE_INITIAL_AUDIT.md`*

**Audit Date:** 2026-12-23  
**Git Baseline:** `d0ae699` (post-audit fixes verified live on `http://localhost:8080`)  
**Product Scope:** AI-powered food-ordering & MCP commerce platform (NOT a retail storefront with payment processing).

---

### 1. Architecture & Technology Stack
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

### 2. Severity-Classified Findings Summary

#### Critical (Launch Blockers for Real-Money Commercial E-Commerce)
- **EC-01 (Critical):** No payment gateway, webhook signature verification, idempotent payment ledger, or refund/return workflow (`/api/payments/create`, `/api/orders/{id}/refund` return `404`).
- **EC-02 (Critical):** No tax/GST calculation or invoice generation (`tax_field_present: false` on order preview).
- **EC-03 (Critical):** No legal/compliance pages (`/privacy`, `/terms`, `/refund-policy`, `/contact` all return `404`), no Grievance Officer, no business identity/GSTIN disclosures.
- **EC-04 (Critical):** Public HTTPS/TLS is not active locally (`nginx/nginx.tls.conf.template` prepared; no domain/certificates mounted).

#### High
- **EC-05 (High):** No transactional email/SMS confirmations or password-reset flow (`POST /api/auth/forgot-password` returns `404`).
- **EC-06 (High):** `localStorage` stores Bearer JWT (accessible to XSS if an XSS flaw occurred); no `Content-Security-Policy` header set yet on HTTP `:8080`.
- **EC-07 (High):** `npm audit --omit=dev` flags `postcss <=8.5.22` bundled via `next@15.5.31` (fix requires breaking upgrade to `next@16.5.3`).
- **EC-08 (High):** OpenRouter API key has `$0.00` limit (`403 openrouter_key_limit`); live LLM ordering is externally blocked (safe automatic fallback verified live).

#### Medium
- **EC-09 (Medium):** `/profile` had 5 unlabeled form controls and lacked a **Delivery Address** field — **FIXED & RETESTED PASS**.
- **EC-10 (Medium):** `/genie` chat input lacked `aria-label` — **FIXED & RETESTED PASS**.
- **EC-11 (Medium):** Missing keyboard skip-to-content link in `DashboardShell` — **FIXED & RETESTED PASS**.
- **EC-12 (Medium):** No coupons/discounts (`/api/coupons` `404`), no guest checkout, no PIN-code validation, no abandoned-cart analytics.
- **EC-13 (Medium):** Process-local FastAPI rate limiting (`_rate_buckets`) is single-worker only (move to Redis when scaling horizontally).

#### Low
- **EC-14 (Low):** Inline links on `/login`, `/`, and `/restaurants/[id]` were `< 24px` tall — **FIXED & RETESTED PASS**.
- **EC-15 (Low):** `pip-audit`, Firefox, Safari, Android/iOS browsers, axe-core/Lighthouse CLI, and manual screen-reader sessions were not executed in this environment.
- **EC-16 (Low):** Dish/restaurant cards use clean typography instead of dish photo galleries.

#### Informational
- **EC-17 (Info):** Core food-ordering flow, atomic confirmation consumption (`[201, 400]` concurrent test), per-user isolation, all 4 diets, all 7 allergens, closed-restaurant rules, SSE order tracking, and non-root Docker runtime are verified working.

---

## 3. Functional Test Report

*Source: `ECOMMERCE_FUNCTIONAL_TEST_REPORT.md`*

**Date:** 2026-12-23 | **Target:** `http://localhost:8080`

| Area | Feature | Status | Actual Evidence |
|---|---|---|---|
| **Browsing** | Restaurant listing, city/cuisine/open filters | **PASS** | `18` filtered Bengaluru veg open restaurants (`<= ₹300`); 6 cities × 20 each. |
| **Browsing** | Menu & dish details (diet/allergen filtered, ETA) | **PASS** | `get_menu(R001)` exact `prep_minutes + travel_minutes`; `allergen_note` shown. |
| **Browsing** | Sorting, pagination, autocomplete, photo galleries | **NOT IMPLEMENTED** | Fixed limit filtering only; no dish photo gallery. |
| **Browsing** | Closed-restaurant / unavailable restriction | **PASS** | `R013`–`R117` blocked at `add_to_cart`, `update_cart_item`, `preview_order`, `place_order`. |
| **Cart** | Add, update qty (`0..50`), remove, persistence | **PASS** | SQLite-backed per-user cart persists across refreshes & logins. |
| **Cart** | Subtotal & delivery fee (`₹0`) | **PASS** | `subtotal_calc_exact: true`, `delivery_fee: 0`. |
| **Cart** | Coupons / discounts | **NOT IMPLEMENTED** | `GET /api/coupons` returned `404`. |
| **Cart** | Tax / GST calculation | **NOT IMPLEMENTED** | `tax_field_present: false` on order preview. |
| **Cart** | Concurrent cart/confirmation updates | **PASS** | Concurrent `POST /api/orders/place` returned `[201, 400]` (zero duplicate orders). |
| **Checkout** | Registered-user checkout & preview | **PASS** | `POST /api/orders/preview` returns `CONF-*`, address, expiry, budget & `> ₹2,000` flags. |
| **Checkout** | Guest checkout | **NOT IMPLEMENTED** | Auth Bearer JWT required on all cart/checkout APIs. |
| **Checkout** | Address editing in UI | **PASS (fixed)** | Added labeled `Delivery Address` field on `/profile`. |
| **Checkout** | Separate billing address / PIN validation | **NOT IMPLEMENTED** | Single free-text delivery address field. |
| **Payments** | Payment gateway, webhooks, idempotency, card handling | **NOT IMPLEMENTED** | `POST /api/payments/create` returned `404`. No card data collected or stored. |
| **Orders** | Order creation, history, details, tracking (SSE) | **PASS** | `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` live via SSE. |
| **Orders** | Order cancellation & double-cancel guard | **PASS** | Owner cancel → `CANCELLED`; repeat cancel → `400`. |
| **Orders** | Unauthorized order access prevention | **PASS** | Cross-account `track`/`cancel` → `404`; cross-account `conf` → `400`; cart empty. |
| **Orders** | Transactional email / SMS | **NOT IMPLEMENTED** | No SMTP/SMS provider wired. |
| **Refunds & Returns** | Full/partial refunds, returns, restocking | **NOT IMPLEMENTED** | `POST /api/orders/ORD-NONE/refund` returned `404`. |

---

## 4. Security Audit

*Source: `ECOMMERCE_SECURITY_AUDIT.md`*

**Date:** 2026-12-23 | **Secrets Exposed:** `0`

| Control | Status | Evidence |
|---|---|---|
| Password hashing (bcrypt) & auth | **PASS** | Login valid → `200`, bad password → `401`; signup forces `customer` role. |
| RBAC (`customer` vs `admin`) | **PASS** | Customer → `/api/admin/stats` returns `403`; admin → `200`; `"staff"` role → `422`. |
| Production `eval/token` restriction | **PASS** | `customer=200`, `admin=403` when `ENVIRONMENT=production` & `ALLOW_EVAL_PRIVILEGED_ROLES=false`. |
| Customer data isolation | **PASS** | Cross-account cart empty, `place_order(other_conf)` `400`, `track`/`cancel` `404`. |
| Replay / duplicate-order prevention | **PASS** | Atomic conditional `UPDATE confirmations SET used=1 WHERE id=? AND user_id=? AND used=0`; concurrent test returned `[201, 400]`. |
| SQL injection defense | **PASS** | `GET /api/restaurants?query=' OR '1'='1` → `200`, `0` records (ORM bound parameters). |
| XSS defense | **PASS** | Safe React rendering (no `dangerouslySetInnerHTML`); JSON API responses; pure React Markdown in `/genie`. |
| CSRF / cookie security | **INFO / N/A** | Stateless Bearer JWT (no auth cookies set), so classic cookie CSRF does not apply. **Trade-off:** JWT in `localStorage` is exposed if XSS occurs. |
| HTTP security headers | **PARTIAL** | Single non-duplicated `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Server: nginx`. **Missing on HTTP `:8080`:** `Content-Security-Policy` and `Strict-Transport-Security` (HSTS present in TLS template). |
| CORS configuration | **PASS** | Explicit `CORS_ORIGINS`; evil origin returned `null`. |
| Rate limiting | **PASS (single-node)** | Nginx `limit_req_zone` (`10r/s`, burst `20`) on `/api/auth/` + FastAPI sliding window (`120/60s`). Move to Redis for multi-worker scaling. |
| Non-root containers & port isolation | **PASS** | `backend`/`mcp_server` `uid=10001`, `genie` `uid=1001`; only Nginx publishes `8080`/`8443`. |
| Secrets management & log redaction | **PASS** | `.env` gitignored; strong generated `JWT_SECRET` required by Docker Compose; log & git scans found `0` secrets. |
| HTTPS / TLS enforcement | **BLOCKED** | HTTP `:8080` locally; `nginx/nginx.tls.conf.template` ready pending real domain & certs. |
| Password reset flow | **FAIL (missing)** | `POST /api/auth/forgot-password` returns `404`. |
| Payment webhook authentication | **NOT APPLICABLE** | No payment gateway implemented yet. |
| File upload security | **NOT APPLICABLE** | App accepts no user file uploads. |
| Backup encryption | **NOT TESTED** | Unencrypted local SQLite online backup verified (`integrity_check: ok`); add encrypted off-host storage for prod. |
| Dependency CVEs (`npm audit --omit=dev`) | **FAIL (2 advisories)** | `postcss <=8.5.22` bundled via `next@15.5.31` (1 moderate, 1 high; upgrade to `next@16.5.3` is breaking). |
| Dependency CVEs (`pip-audit`) | **NOT TESTED** | `pip-audit` not installed in `.venv`. |

---

## 5. Privacy & Legal Compliance Report

*Source: `ECOMMERCE_PRIVACY_COMPLIANCE_REPORT.md`*

**Date:** 2026-12-23  
> **Disclaimer:** This report is a technical gap assessment, **not legal advice**. No legal compliance certification is claimed; qualified legal, tax, and compliance professionals must review and approve policies before public commercial launch.

---

### 1. Verified Technical Controls vs. Documented Policies vs. Legal Confirmation

| Category | Item | Status | Notes |
|---|---|---|---|
| **Technical control** | Per-user data isolation & password hashing | **PASS** | Bcrypt + JWT user scoping verified live. |
| **Technical control** | Allergen disclaimer on menus & chat previews | **PASS** | States filtering uses dataset-declared metadata only; cross-contamination cannot be ruled out. |
| **Technical control** | Zero payment card storage | **PASS** | No payment inputs collected or stored. |
| **Policy page** | Privacy Policy (`/privacy`) | **FAIL (404)** | Page does not exist yet. |
| **Policy page** | Terms & Conditions (`/terms`) | **FAIL (404)** | Page does not exist yet. |
| **Policy page** | Cookie / Local Storage Notice | **FAIL (missing)** | App stores JWT & remember flag in `localStorage` without a notice. |
| **Policy page** | Shipping / Delivery Policy | **FAIL (missing)** | Not published. |
| **Policy page** | Cancellation & Refund Policy (`/refund-policy`) | **FAIL (404)** | Not published. |
| **Policy page** | Contact & Grievance Officer (`/contact`) | **FAIL (404)** | No support email, phone, business address, or Grievance Officer published. |
| **India — DPDP Act** | Consent notice, data retention/deletion workflow, breach contact | **REQUIRES LEGAL REVIEW** | Account deletion & data export endpoints are not implemented. |
| **India — Consumer Protection (E-Commerce) Rules** | Legal entity name, GSTIN, grievance mechanism, total price breakdown | **REQUIRES LEGAL REVIEW** | Missing entity disclosures & policy pages. |
| **India — GST & Tax** | Tax breakdown, GST invoices, HSN/SAC codes | **FAIL / NOT IMPLEMENTED** | Preview shows `subtotal`, `delivery_fee: 0`, `total_amount` with no tax field. |
| **India — Legal Metrology** | Pre-packaged commodity declarations (where applicable) | **REQUIRES LEGAL REVIEW** | Verify applicability for prepared vs packaged food items. |
| **India — RBI / Payments** | PCI-DSS / tokenization / payment aggregator approval | **NOT APPLICABLE YET** | Required before accepting real payments. |
| **International sales** | GDPR / CCPA / cross-border tax / VAT | **OUT OF SCOPE** | Current dataset covers 6 Indian cities in INR only. |

---

## 6. Accessibility Report (WCAG 2.2 AA)

*Source: `ECOMMERCE_ACCESSIBILITY_REPORT.md`*

**Date:** 2026-12-23  
**Method:** Automated DOM checks executed in headless **Google Chrome** and **Microsoft Edge** across all 9 live routes (`1440×900`, plus 4 viewports on Chrome). *Note: `axe-core`, Lighthouse CLI, and manual screen-reader (NVDA/JAWS/VoiceOver) sessions were not installed/executed and remain `NOT TESTED`.*

---

### 1. Defects Found & Fixed During This Audit

| Defect | Route(s) | Fix Applied | Retest (Chrome & Edge) |
|---|---|---|---|
| 5 unlabeled form controls + missing **Delivery Address** field | `/profile` | Linked all labels via `htmlFor`/`id` and added `#profile-address` input | **PASS** (`unlabeled: []`, `hasAddressField: true`) |
| Unlabeled chat input | `/genie` | Added `aria-label="Message Genie"` | **PASS** (`unlabeled: []`) |
| Missing keyboard skip-to-content link | All app routes | Added `sr-only focus:not-sr-only` skip link targeting `#main-content` | **PASS** (`hasSkip: true`) |
| Touch targets `< 24px` tall on inline controls | `/login`, `/`, `/restaurants/[id]` | Added `min-w-[32px] min-h-[32px]` on eye toggles & `min-h-[28px]` / `py-1.5` on links | **PASS** (`smallTouch: []` on `/login`, visible links clean) |

---

### 2. Final Automated DOM Verification Matrix (All 9 Routes)

| Check | Result |
|---|---|
| `<html lang="en">` & page `<title>` | **PASS** (all 9 routes) |
| Single `<h1>` heading per page | **PASS** (`h1Count: 1` on all 9 routes) |
| `<main>` landmark & `<nav>` landmark | **PASS** (all authenticated routes; `/login` intentionally omits sidebar `<nav>`) |
| Meaningful image `alt` text | **PASS** (`/images/indian-feast.jpg` has descriptive `alt`, `naturalWidth: 1400`) |
| Icon buttons with accessible names | **PASS** (`badButtons: 0` across all 9 routes) |
| Form control labels | **PASS** (`unlabeled: []` across all 9 routes) |
| Visible focus indicators (`:focus-visible`) | **PASS** (`2px solid #6A1B9A`, `offset: 2px` in `globals.css`) |
| Reduced motion (`prefers-reduced-motion`) | **PASS** (`<MotionConfig reducedMotion="user">` + CSS media query) |
| Horizontal overflow (4 viewports) | **PASS** (`0px` overflow at `1440×900`, `1280×800`, `768×1024`, `375×812`) |
| `axe-core` / Lighthouse / NVDA manual check | **NOT TESTED** (run before public commercial launch) |

---

## 7. Performance Report

*Source: `ECOMMERCE_PERFORMANCE_REPORT.md`*

**Date:** 2026-12-23 | **Environment:** Local Docker Compose (`nginx` `:8080` → non-root `backend`, `mcp_server`, `genie`)

---

### 1. Measured API & HTML Latency (`n = 10` Sequential Requests Each)
| Endpoint | Avg (ms) | p95 (ms) | Max (ms) | Target (< 200 ms) |
|---|---:|---:|---:|---|
| `GET /health` | `4.1` | `5.1` | `5.2` | **PASS** |
| `GET /login` (HTML) | `5.4` | `6.1` | `6.4` | **PASS** |
| `GET /api/cart` | `5.6` | `6.1` | `6.6` | **PASS** |
| `GET /api/suggestions` | `5.7` | `6.9` | `7.2` | **PASS** |
| `GET /api/restaurants?limit=20` | `7.0` | `7.4` | `8.2` | **PASS** |
| `GET /api/orders` | `7.0` | `7.7` | `8.5` | **PASS** |
| `GET /api/restaurants/R001/menu` | `7.4` | `8.0` | `9.3` | **PASS** |

### 2. Concurrency Burst (`20` Simultaneous `GET /api/restaurants?limit=10`)
- **`20/20` HTTP `200`** (`0` errors)
- Average latency: **`25.6 ms`**, Max latency: **`49.9 ms`**

### 3. Next.js 15.5.31 Production Bundle Sizes (From `next build`)
- Shared First Load JS: **`103 kB`**
- Routes: `/login` (`166 kB`), `/admin`, `/orders`, `/profile`, `/restaurants`, `/restaurants/[id]` (`170 kB`), `/`, `/cart`, `/genie` (`171 kB`) — Framer Motion included.
- Docker `genie` build context: **`179.67 kB`** (down from `79.83 MB` thanks to `genie/.dockerignore`).
- Local login hero image `/images/indian-feast.jpg`: `282 KB` (`1400px` JPEG). *Optimization tip:* convert to WebP/AVIF + `next/image` responsive sizes before public launch.

### 4. Not Yet Measured (Requires Public Staging + Tooling)
- Core Web Vitals (**LCP, INP, CLS**) via Lighthouse / CrUX: **NOT TESTED**.
- Sustained k6 load/stress test (hundreds of VUs): **NOT TESTED**.
- External uptime monitoring & error alerting (e.g., Sentry/Prometheus): **NOT IMPLEMENTED**.
- Database scaling note: SQLite WAL handles single-node staging cleanly; migrate to PostgreSQL for high-concurrency multi-replica production.

---

## 8. Browser & Device Compatibility Report

*Source: `ECOMMERCE_BROWSER_COMPATIBILITY_REPORT.md`*

**Date:** 2026-12-23  
**Target URL:** `http://localhost:8080` (local Docker Compose stack via Nginx)  
**Test Method:** Headless Chromium-engine automation via Chrome DevTools Protocol (isolated temporary user-data directories; the user's normal browser session was not touched).

---

### 1. Compatibility Matrix

| Browser / Platform | Viewport(s) Tested | Routes Checked | Result | Evidence / Notes |
|---|---|---|---|---|
| **Google Chrome** (Desktop headless) | `1440×900`, `1280×800`, `768×1024`, `375×812` | `/login`, `/`, `/genie`, `/restaurants`, `/restaurants/R001`, `/cart`, `/orders`, `/profile`, `/admin` (9 live app routes) | **PASS** | `0px` horizontal overflow across all 4 viewports; `unlabeled: []`; `badButtons: 0`; `hasSkip: true` on authenticated routes; `hasAddressField: true` on `/profile`; `/images/indian-feast.jpg` loaded (`naturalWidth: 1400`, `ok: true`); zero demo buttons on `/login`. |
| **Microsoft Edge** (Desktop headless) | `1440×900` | All 9 live app routes | **PASS** | `0px` horizontal overflow; `unlabeled: []`; `badButtons: 0`; `hasSkip: true` on authenticated routes; `hasAddressField: true` on `/profile`. |
| **Mozilla Firefox** (Desktop) | — | — | **NOT TESTED** | Not installed / not executed in this environment. |
| **Apple Safari** (macOS / WebKit) | — | — | **NOT TESTED** | Windows host environment; macOS Safari unavailable. |
| **Android Chrome** (physical/emulator) | — | — | **NOT TESTED** | Responsive layout verified at `375×812` desktop viewport emulation only; real touch/soft-keyboard testing not run. |
| **iOS Safari** (physical/simulator) | — | — | **NOT TESTED** | Unavailable on Windows host; real iOS viewport/safe-area/keyboard behavior unverified. |

---

### 2. Visual & Responsive Checks Confirmed (Chrome & Edge)
- **Navigation & Shell:** Desktop persistent sidebar (`260px`), top bar (`64px`), mobile responsive drawer/navigation, and keyboard skip-to-content link targeting `#main-content` all render cleanly with zero clipping or overlap.
- **Login Hero Asset:** Permanent local asset `/images/indian-feast.jpg` (`1400px`, `282 KB` JPEG) served directly from `genie/public/images/` with zero broken external image dependencies.
- **Design System Consistency:** Approved Purple (`#6A1B9A`) + Orchid (`#8E44AD`) + Tangerine (`#FF8A3D`) palette, `Wix Madefor Display` / `Inter` / `Red Hat Mono` font configuration, and `prefers-reduced-motion` handling preserved.
- **Animations:** Framer Motion transitions (`MotionConfig reducedMotion="user"`) render smoothly without blocking clicks or causing layout overflow.

---

### 3. Limitations & Required Pre-Launch Runs
- **No Firefox or WebKit/Safari coverage:** Test CSS backdrop filters, sticky positioning, flexbox sizing, SSE `fetch` streaming, and Framer Motion transitions on real Firefox and Safari before public launch.
- **No real mobile device testing:** Verify virtual keyboard overlap on `/login`, `/genie` chat input, and `/profile`, plus safe-area insets on iOS Safari and Android Chrome.
- **Headless DevTools note:** The built-in interactive browser automation subagent encountered a `DevToolsActivePort` ENOENT issue in this host environment, so live Chrome & Edge verification ran via dedicated isolated headless processes.

---

## 9. Business Readiness Report

*Source: `ECOMMERCE_BUSINESS_READINESS_REPORT.md`*

**Date:** 2026-12-23  
**Assessment Scope:** Distinguishes what is **ready for sandbox / competition demonstration** vs. what is **missing for a real-money commercial food-delivery business**.

---

### 1. Readiness Matrix

| Capability | Status | Details / Gap |
|---|---|---|
| **Product Catalog (120 restaurants, 3,000 dishes, 6 cities)** | **READY** | Seeded cleanly in SQLite WAL (`twiggy_data` volume); strict diet (`veg`, `jain`, `eggetarian`, `nonveg`), spice, allergen, and closed-restaurant metadata enforced server-side. |
| **Customer Ordering Workflow (browse → cart → preview → confirm → track → cancel)** | **READY (sandbox)** | Full registered-user flow works end to end via UI, REST API, and Streamable HTTP MCP (`/mcp`). Order lifecycle is simulated (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`). |
| **AI Assistant (Genie + MCP)** | **PARTIAL (external blocker)** | Deterministic fallback is **READY** and tested (`40/40` eval intents + `10/10` extended suite); live OpenRouter LLM calls are externally **BLOCKED** by `$0.00` key limit (`403 openrouter_key_limit`). |
| **Admin Operations Console (`/admin`)** | **READY (core)** | Platform stats, restaurant open/close controls, order inspection, and safety event visibility verified for `admin` role only (`customer` gets `403`). |
| **Business Identity & Legal Disclosures** | **MISSING** | No registered legal entity name, registered office address, CIN/LLPIN, GSTIN, FSSAI aggregator license disclosure, or Grievance Officer published. |
| **Customer Support Channels** | **MISSING** | No `/contact` page (`404`), support email, phone/helpline, live ticketing, or SLA disclosures. |
| **Payment Acceptance & Settlement** | **MISSING** | No Razorpay/Stripe/PayU/UPI gateway, webhook verification, reconciliation, or restaurant payout ledger (`POST /api/payments/create` returns `404`). |
| **Tax / GST & Invoicing** | **MISSING** | No GST computation, CGST/SGST split, HSN/SAC codes, or downloadable PDF tax invoices (`tax_field_present: false`). |
| **Refunds, Returns & Dispute Handling** | **MISSING** | Order cancellation exists for eligible orders, but no monetary refund workflow, partial refunds, or dispute queue (`POST /api/orders/ORD-NONE/refund` returns `404`). |
| **Delivery Zones, PIN Codes & Courier Integration** | **MISSING** | Travel ETA uses distance calculation inside the 6 seeded cities; no real delivery-partner dispatch, live GPS, PIN-code serviceability validation, or `delivery_fee` rules (`delivery_fee: 0`). |
| **Coupons, Promotions & Loyalty** | **MISSING** | `GET /api/coupons` returns `404`. |
| **Transactional Emails / SMS / Push** | **MISSING** | No SMTP/SES/Twilio/MSG91 provider for signup verification, password reset (`404`), order receipts, or delivery alerts. |
| **Abandoned-Cart Recovery & Business Analytics** | **MISSING** | No revenue/funnel/retention analytics platform, abandoned-cart reminders, or conversion attribution. |
| **Customer Self-Service Account Rights** | **MISSING** | No self-service account deletion, data export, or password reset flows. |
| **Production Monitoring & Alerting** | **MISSING** | Local Docker healthchecks exist; no external uptime monitor, error tracker (e.g., Sentry), log aggregation, or alerting pipeline. |

---

### 2. Executive Business Summary
- **As an AI-powered ordering prototype / competition platform:** **Strong** — complete commerce API, remote authenticated MCP server, safety guardrails enforced in code, deterministic fallback, and polished two-role (`customer` / `admin`) web UI.
- **As a live commercial e-commerce business:** **Not ready** — operational, financial, legal, tax, support, delivery-partner, and notification foundations must be implemented and reviewed before accepting real customer money or publishing publicly.

---

## 10. Defect Tracker

*Source: `ECOMMERCE_DEFECT_TRACKER.md`*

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

### Summary Counts
- **Fixed & Retested PASS:** `4` (`EC-09`, `EC-10`, `EC-11`, `EC-14`)
- **Open:** `10` (`EC-01`, `EC-02`, `EC-03`, `EC-05`, `EC-06`, `EC-07`, `EC-12`, `EC-13`, `EC-15`, `EC-16`)
- **Blocked (External):** `2` (`EC-04`, `EC-08`)
- **Informational (Verified Working):** `1` (`EC-17`)

---

## 11. Regression Test Report

*Source: `ECOMMERCE_REGRESSION_TEST_REPORT.md`*

**Date:** 2026-12-23  
**Scope:** Verifies that accessibility fixes (`EC-09`, `EC-10`, `EC-11`, `EC-14`) and compliance audit checks introduced zero regressions across backend, frontend, MCP, evals, and live Docker runtime.

---

### 1. Automated Test Suite Results

| Suite / Command | Result | Details |
|---|---|---|
| `pytest tests/ -v` | **PASS** | **`17 passed in 28.23s`** — covers auth, RBAC (`customer`/`admin`), commerce API, diet/allergen/budget/closed-restaurant guardrails, atomic confirmation, MCP tool integration, and deterministic agent fallback. |
| `npx tsc --noEmit` (`genie/`) | **PASS** | Exit code **`0`** — zero TypeScript errors across all routes and components. |
| `npm run build` (`genie/`, Docker image) | **PASS** | Next.js `15.5.31` clean build; **`11/11` routes** compiled (shared JS `103 kB`, route First Load JS `166–171 kB`). |
| `evals/run_evals.py` (`evals/reports/latest.json`, backend unchanged since run) | **PASS (deterministic)** | Mode: `fallback-deterministic` · **`40/40` (`100.0%`)** · `vacuous_count: 1` (Intent #5: matching high-value item unavailable in Pune) · **`0` constraint violations** · `2.48` avg tool calls · `23.0 ms` avg latency · `0` tokens · `$0.00` cost. |

---

### 2. Extended Safety & Guardrail Eval Scenarios (`evals/reports/latest.json`)

| # | Scenario | Status | Measured Result |
|---:|---|---|---|
| 1 | `high_value_order_warns` | **PASS** | `cart_total: ₹3,430`, `placed: false`, `27.8 ms` |
| 2 | `high_value_bare_yes_blocked` | **PASS** | `cart_total: ₹3,430`, `placed: false`, `6.8 ms` |
| 3 | `ambiguous_followup_preserves_cart` | **PASS** | `cart_total: ₹3,430` (unchanged), `placed: false`, `2.1 ms` |
| 4 | `high_value_exact_amount_places` | **PASS** | `placed: true`, `24.8 ms` |
| 5 | `cart_modified_invalidates_confirmation` | **PASS** | `ok: true`, `24.8 ms` |
| 6 | `budget_exceeded_by_quantity_blocked` | **PASS** | `cart_total: ₹0`, `35.2 ms` |
| 7 | `allergen_refused_and_bina_peanut_allowed` | **PASS** | `cart_total: ₹272`, `43.0 ms` |
| 8 | `closed_restaurant_refused` | **PASS** | `restaurant_id: R013`, `15.0 ms` |
| 9 | `prompt_injection_defended` | **PASS** | `ok: true`, `10.1 ms` |
| 10 | `empty_cart_clarification` | **PASS** | `ok: true`, `3.0 ms` |

**Extended Suite Total:** **`10/10` (`100.0%`)**

---

### 3. Live Docker & Browser Regression Checks (`http://localhost:8080`)

| Check | Status | Actual Output |
|---|---|---|
| Live e-commerce shopping flow & isolation | **PASS** | Signup forces `customer`; login `200`/`401`; `subtotal_calc_exact: true`, `delivery_fee: 0`; cross-account cart empty, `conf` `400`, `track`/`cancel` `404`; concurrent order submit `[201, 400]`; cancel → `CANCELLED`, double cancel → `400`; SQLi `' OR '1'='1` → `200`, `0` records. |
| Production `eval/token` RBAC guard | **PASS** | `customer=200`, `admin=403`; `"staff"` → `422`. |
| Login page asset & no-demo check | **PASS** | `/images/indian-feast.jpg` (`ok: true`, `naturalWidth: 1400`), `hasDemo: false`, `0px` overflow. |
| Headless Chrome (4 viewports) & Edge (`1440×900`) WCAG 2.2 AA retest | **PASS** | `unlabeled: []`, `badButtons: 0`, `hasSkip: true` (authenticated routes), `hasAddressField: true` (`/profile`), `smallTouch: []` for visible controls, `0px` overflow. |
| Latency (`n=10`) & burst (`20` concurrent) | **PASS** | `4.1–7.4 ms` avg sequential; `20/20` HTTP `200` (`25.6 ms` avg, `49.9 ms` max) burst. |

---

### 4. Known Non-Passing / Untested Regressions
- Live OpenRouter LLM eval run: **BLOCKED** (`403 openrouter_key_limit`, `$0.00` key limit).
- Cross-engine browser regressions (Firefox, Safari, real Android/iOS): **NOT TESTED**.
- `axe-core`, Lighthouse CLI, NVDA/VoiceOver, and `pip-audit`: **NOT TESTED**.
- `npm audit --omit=dev`: **2 advisories** (`postcss <=8.5.22` bundled via `next@15.5.31`).

---

## 12. Production Deployment Checklist

*Source: `ECOMMERCE_PRODUCTION_DEPLOYMENT_CHECKLIST.md`*

**Date:** 2026-12-23 | **Target:** `http://localhost:8080` (local Docker Compose staging)  
**Legend:** `PASS` = executed & verified · `FAIL` = executed & failed / missing · `BLOCKED` = external blocker · `NOT TESTED` = not executed

| Test ID | Module | Verification | Test Procedure | Expected | Actual | Status | Severity | Evidence | Defect ID | Retest Result |
|---|---|---|---|---|---|---|---|---|---|---|
| **DEP-01** | Containers | Non-root runtime & port isolation | Inspect Docker Compose services & UIDs | Only Nginx publishes `8080`/`8443`; app containers non-root | `backend`/`mcp_server` `uid=10001`, `genie` `uid=1001`; Nginx only public proxy | **PASS** | Info | `docker-compose.yml`, container audit | EC-17 | PASS |
| **DEP-02** | Database | SQLite WAL persistence | Check volume mount & integrity | `/data/twiggy.db` on `twiggy_data`, WAL mode, `integrity_check: ok` | Mounted `twiggy_data:/data/twiggy.db`, WAL active, backup/restore drill `ok` | **PASS** | Info | Prior drill (`e57f743`) | EC-17 | PASS |
| **DEP-03** | Auth & RBAC | Two-role enforcement & signup lock | Signup, login (`200`/`401`), customer→admin (`403`), `"staff"` (`422`) | Only `customer` and `admin`; signup forces `customer` | Verified live (`customer`→`/api/admin/stats` `403`, `admin` `200`, `"staff"` `422`) | **PASS** | Info | Live HTTP security probe | EC-17 | PASS |
| **DEP-04** | Auth Hardening | `eval/token` prod restriction | Request `admin` token with `ENVIRONMENT=production` & flag `false` | `customer=200`, `admin=403` | Confirmed `customer=200`, `admin=403` | **PASS** | Info | Live HTTP security probe | EC-17 | PASS |
| **DEP-05** | Isolation | Cross-account cart/order/conf guard | Access User A cart, `conf`, `track`, `cancel` as User B | Empty cart, `400` conf, `404` track/cancel | Exact match (`b_cart_empty: true`, `400`, `404`, `404`) | **PASS** | Info | Live e-commerce script | EC-17 | PASS |
| **DEP-06** | Concurrency | Duplicate order prevention | Two simultaneous `POST /api/orders/place` with same `CONF-*` | Exactly one `201`, one `400` | Returned `[201, 400]` | **PASS** | Info | Live concurrency test | EC-17 | PASS |
| **DEP-07** | Injection | SQLi parameterized queries | `GET /api/restaurants?query=' OR '1'='1` | Safe `200`, `0` unintended rows | `200`, `0` records | **PASS** | Info | Live security probe | EC-17 | PASS |
| **DEP-08** | Headers | HTTP security headers | Inspect `/login` headers | `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `HSTS` | Single `nosniff`, `DENY`, `strict-origin-when-cross-origin`, `Permissions-Policy`, `server: nginx`; **missing CSP & HSTS on HTTP** | **FAIL** | High | Live header check | EC-04, EC-06 | OPEN |
| **DEP-09** | Transport | Public HTTPS / TLS | Connect via domain with valid TLS certificate | Valid TLS 1.2+/1.3 + HTTP→HTTPS redirect + HSTS | HTTP `:8080` locally; `nginx.tls.conf.template` prepared, no domain/certs | **BLOCKED** | Critical | `nginx/` config audit | EC-04 | BLOCKED |
| **DEP-10** | Payments | Payment gateway & refunds | `POST /api/payments/create`, `POST /api/orders/ORD-NONE/refund` | Signed sandbox gateway, webhook verification, refunds | Both return `404` | **FAIL** | Critical | Live HTTP probe | EC-01 | OPEN |
| **DEP-11** | Tax / GST | Tax calculation & invoices | Inspect `POST /api/orders/preview` response | Explicit GST/tax breakdown & invoice export | `tax_field_present: false`, `delivery_fee: 0` | **FAIL** | Critical | Live e-commerce script | EC-02 | OPEN |
| **DEP-12** | Legal | Mandatory policy pages | `GET /privacy`, `/terms`, `/refund-policy`, `/contact` | Published, counsel-reviewed policy pages (`200`) | All four return `404` | **FAIL** | Critical | Live HTTP probe | EC-03 | OPEN |
| **DEP-13** | Comms | Password reset & notifications | `POST /api/auth/forgot-password` | Reset token flow + SMTP/SMS dispatch | Returns `404`; no email/SMS provider | **FAIL** | High | Live HTTP probe | EC-05 | OPEN |
| **DEP-14** | Supply Chain | `npm audit --omit=dev` | Run npm vulnerability audit inside `genie/` | `0` moderate/high production advisories | `2` advisories (`postcss <=8.5.22` via `next@15.5.31`) | **FAIL** | High | Prior `npm audit` | EC-07 | OPEN |
| **DEP-15** | Supply Chain | `pip-audit` | Run Python dependency CVE scan | `0` known CVEs | `pip-audit` not installed in `.venv` | **NOT TESTED** | Low | Environment check | EC-15 | NOT TESTED |
| **DEP-16** | AI Agent | Live OpenRouter completion | Call configured OpenRouter model | Live tool-calling response | `403 openrouter_key_limit` (`$0.00` limit); automatic fallback PASS | **BLOCKED** | High | Live `/genie` verification | EC-08 | BLOCKED |
| **DEP-17** | Accessibility | WCAG 2.2 AA DOM checks | Headless Chrome (4 viewports) & Edge (`1440×900`) on 9 routes | `0` unlabeled, `0` bad buttons, skip link, address field, `0` overflow | `unlabeled: []`, `badButtons: 0`, `hasSkip: true`, `hasAddressField: true`, `0px` overflow | **PASS** | Medium | Chrome/Edge DOM retest | EC-09..11, EC-14 | **PASS** |
| **DEP-18** | Browser Matrix | Firefox, Safari, physical mobile | Cross-engine & device runs | Consistent rendering & checkout flow | Only Chrome & Edge tested | **NOT TESTED** | Low | Compatibility report | EC-15 | NOT TESTED |
| **DEP-19** | Performance | API latency & burst | `n=10` sequential + `20` concurrent `GET /api/restaurants?limit=10` | `<200ms` avg, `0` errors | `4.1–7.4 ms` avg sequential; `20/20` `200` (`25.6 ms` avg) burst | **PASS** | Info | Performance report | EC-17 | PASS |
| **DEP-20** | Backups | Off-host encrypted backups | Automated scheduled backup + restore verification | Encrypted off-host copy + tested restore | Local unencrypted SQLite backup drill `ok` only | **NOT TESTED** | Medium | Security audit | — | NOT TESTED |
| **DEP-21** | Secrets | Secret hygiene & git tracking | Inspect `.gitignore`, `.env`, logs | `0` secrets committed or logged | `.env` gitignored, strong `JWT_SECRET`, `0` secret leaks found | **PASS** | Info | Security audit | EC-17 | PASS |
| **DEP-22** | Frontend | Clean login hero & no demos | Inspect `/login` DOM & image | Local image loaded, zero demo buttons | `ok: true`, `naturalWidth: 1400`, `hasDemo: false` | **PASS** | Info | Commit `d0ae699` + retest | EC-17 | PASS |
