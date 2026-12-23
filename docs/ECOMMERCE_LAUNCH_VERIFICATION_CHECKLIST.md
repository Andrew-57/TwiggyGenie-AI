# E-Commerce Website Launch Verification Checklist — Twiggy Genie

**Audit Date:** 2026-12-23  
**Tester / Reviewer:** Automated Audit & Verification Run  
**Environment:** Local Docker Compose (`http://localhost:8080`, Nginx → non-root `genie`, `backend`, `mcp_server`, SQLite WAL `twiggy_data:/data/twiggy.db`)  
**Git Baseline:** `ffe000b`  
**Status Key:** `☐ Not tested` · **`PASS`** · **`FAIL`** · **`BLOCKED`**

> **Commercial Launch Readiness:** **`2 / 23` (`8.7%`) PASS** · `15 FAIL` · `2 BLOCKED` · `4 Not tested`  
> **Scope Note:** Strict commercial-storefront grading. Twiggy Genie passes its core **AI food-ordering & MCP sandbox** workflows, but is **NOT READY** for real-money public commercial launch until the critical blockers below are closed.  
> **Compliance Disclaimer:** Operational quality framework only — not legal, tax, or payment-provider certification.

---

## 1. Core Shopping Flows

| Check | Status | Actual Result & Evidence | Defect ID |
|---|---|---|---|
| **Product browsing** | **FAIL** | Listing, search, city/cuisine/open/diet/allergen filters **PASS** (`18` Bengaluru veg open results `<= ₹300`). Sorting, pagination, SKU lookup, and autocomplete are **not implemented**. | EC-12 |
| **Product details** | **FAIL** | Dish names, INR prices, diet badges, allergen notes, prep/travel ETA, and open/closed status match SQLite accurately (`get_menu(R001)`). No dish photo galleries, variants/SKUs, or physical stock quantities. | EC-12, EC-16 |
| **Product availability** | **PASS** | Closed restaurants (`R013`–`R117`) are blocked server-side at `add_to_cart`, `update_cart_item`, `preview_order`, and `place_order`. | EC-17 |
| **Cart management** | **PASS** | Add, remove, and update quantities (`0..50`) verified via UI, REST API, and MCP. | EC-17 |
| **Cart persistence** | **PASS** | SQLite-backed per-user cart persists across page refreshes, logins, and separate sessions. | EC-17 |
| **Pricing** | **FAIL** | Subtotal math exact (`subtotal_calc_exact: true`), `delivery_fee: 0`. Missing GST/tax calculation (`tax_field_present: false`) and discount engine. | EC-02 |
| **Discount codes** | **FAIL** | Not implemented (`GET /api/coupons` returned `404`). | EC-12 |
| **Checkout** | **FAIL** | Registered-user preview (`CONF-*`) & confirmation flow **PASS**. Guest checkout is not implemented (Bearer JWT required on all cart/checkout endpoints). | EC-12 |
| **Address validation** | **FAIL** | Free-text **Delivery Address** field added & labeled on `/profile` (`#profile-address`). No PIN/postal-code format validation, separate billing address, or phone verification. | EC-12 |
| **Shipping options** | **FAIL** | Distance-based ETA works inside 6 seeded cities (`prep_minutes + travel_minutes`). Flat `delivery_fee: 0`; no PIN-code delivery zones, fee tiers, or courier options. | EC-12 |
| **Payment methods** | **FAIL** | Not implemented (`POST /api/payments/create` returned `404`). No real payment gateway or sandbox transactions. | EC-01 |
| **Payment failures** | **FAIL** | Not implemented (no payment gateway failure, cancel, or timeout handling). | EC-01 |
| **Duplicate payment protection** | **FAIL** | **Duplicate orders prevented:** atomic conditional `UPDATE confirmations SET used=1 WHERE id=? AND user_id=? AND used=0` returned `[201, 400]` on concurrent submit. **Payment callback idempotency:** not implemented (no gateway). | EC-01, EC-17 |
| **Order confirmation** | **FAIL** | In-app confirmation page, `ORD-*` number, and status **PASS**. No payment status or confirmation email/SMS. | EC-01, EC-05 |
| **Order history** | **PASS** | Each customer sees only their own orders; cross-account access returns `404` (`track`/`cancel`) and `400` (`conf`). | EC-17 |
| **Order tracking** | **PASS** | Live status transitions (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`) streamed via authenticated SSE. | EC-17 |
| **Cancellation** | **PASS** | Owner cancel sets `CANCELLED`; repeat cancel rejected (`400`); cross-account cancel rejected (`404`). | EC-17 |
| **Refunds** | **FAIL** | Not implemented (`POST /api/orders/ORD-NONE/refund` returned `404`). | EC-01 |
| **Inventory updates** | **☐ Not tested** | Menu catalog models restaurant open/closed status rather than decrementing unit stock counts. No stock-reservation or restock ledger exists. | EC-12 |

---

## 2. Security, Privacy and Compliance

| Check | Status | Actual Result & Evidence | Defect ID |
|---|---|---|---|
| **HTTPS** | **BLOCKED** | Local runtime serves HTTP `:8080`. `nginx/nginx.tls.conf.template` prepared; no public domain or TLS certificates mounted. | EC-04 |
| **Mixed content** | **PASS** | Static scan of `genie/` found **`EXTERNAL_HTTP_REFS: 0 []`** (no hardcoded insecure external `http://` asset URLs). Re-verify in browser once HTTPS is active. | EC-17 |
| **Secure cookies** | **FAIL** | Backend sets zero cookies (`BACKEND_SET_COOKIE: []`). JWT is stored in `localStorage` (no cookie CSRF, but exposed to XSS if XSS occurs) instead of `HttpOnly; Secure; SameSite` cookies. | EC-06 |
| **Authentication** | **FAIL** | Login (`200`/`401`), signup (forces `customer`), logout, and JWT expiry **PASS**. Password reset is missing (`POST /api/auth/forgot-password` → `404`). | EC-05 |
| **Password storage** | **PASS** | Passwords hashed with `bcrypt` (never stored in plain text). | EC-17 |
| **Access control** | **PASS** | Strict two-role RBAC (`customer` vs `admin`): customer→`/api/admin/stats` `403`, admin `200`, `"staff"` `422`, prod `/api/eval/token` blocks `admin` (`403`). | EC-17 |
| **Customer data isolation** | **PASS** | Cross-account cart empty, `place_order(other_conf)` `400`, `track`/`cancel` `404`. | EC-17 |
| **Input validation** | **PASS** | Pydantic validation; SQLi `query=' OR '1'='1` → `200`, `0` records; malformed JSON → clean `422`; React escaping & safe Markdown in `/genie` (no `dangerouslySetInnerHTML`). | EC-17 |
| **CSRF protection** | **PASS** | Stateless Bearer JWT (no auth cookies set) eliminates classic cookie CSRF; explicit `CORS_ORIGINS` rejects untrusted origins (`null`). | EC-17 |
| **Rate limiting** | **PASS** | Nginx `limit_req_zone` (`10r/s`, burst `20`) on `/api/auth/` + FastAPI sliding window (`120/60s`). Single-node only — migrate to Redis before horizontal scaling. | EC-13 |
| **Payment security** | **FAIL** | No payment card data is collected/stored (safe baseline), but no PCI-compliant payment provider integration exists yet. | EC-01 |
| **Webhook verification** | **FAIL** | Not implemented (no payment webhooks exist). | EC-01 |
| **Security headers** | **FAIL** | Present (single, non-duplicated): `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `Server: nginx`. **Missing on HTTP `:8080`:** `Content-Security-Policy`, `Strict-Transport-Security` (TLS template only). Minor leak: `X-Powered-By: Next.js` exposed on `/login`. | EC-04, EC-06 |
| **Data minimisation** | **PASS** | Registration/profile collects only name, email, password, city, diet, allergens, budget, and optional delivery address — zero card/ID fields. | EC-17 |
| **Data protection** | **FAIL** | No active HTTPS in transit locally (`EC-04`), no confirmed SQLite at-rest encryption, and no encrypted off-host backup storage. | EC-04, EC-15 |
| **Privacy policy** | **FAIL** | `GET /privacy` returns `404`. | EC-03 |
| **Cookie consent** | **FAIL** | No notice or consent control for `localStorage` auth token / remember flag. | EC-03 |
| **Data deletion** | **FAIL** | No self-service account deletion or data export endpoint. | EC-03 |
| **Backups** | **FAIL** | Local unencrypted SQLite online backup restore drill returned `integrity_check: ok`. Automated retention and encrypted off-host restoration are not configured. | EC-15 |
| **Audit logging** | **FAIL** | DB includes `safety_events`, `order_events`, and `agent_traces` tables (no secrets logged). No financial/refund logs or dedicated admin-action audit table. | EC-01 |

---

## 3. Usability and Accessibility (Target: WCAG 2.2 Level AA)

| Check | Status | Actual Result & Evidence | Defect ID |
|---|---|---|---|
| **Responsive layout** | **PASS** | `0px` horizontal overflow across `1440×900`, `1280×800`, `768×1024`, `375×812` in Chrome and `1440×900` in Edge across all 9 live routes. | EC-17 |
| **Navigation** | **PASS** | Persistent desktop sidebar, mobile navigation drawer, and topbar links verified across all routes. | EC-17 |
| **Search usability** | **FAIL** | Empty/no-result UI states work; autocomplete suggestions and typo tolerance are not implemented. | EC-12 |
| **Product images** | **FAIL** | Login hero `/images/indian-feast.jpg` renders crisply (`naturalWidth: 1400`, `ok: true`). Restaurant/dish cards lack photo galleries and zoom. | EC-16 |
| **Readability** | **PASS** | `Wix Madefor Display` / `Inter` / `Red Hat Mono` typography hierarchy, spacing, and INR (`₹`) formatting verified. | EC-17 |
| **Keyboard navigation** | **PASS** | Added `sr-only focus:not-sr-only` skip link targeting `#main-content` (`tabIndex={-1}`), semantic buttons/links, and `Tab` reachability verified in DOM. *(Physical manual Tab/Escape walkthrough across every modal not re-recorded.)* | EC-11 |
| **Focus visibility** | **PASS** | Global `:focus-visible` ring (`2px solid #6A1B9A`, `offset: 2px`) confirmed in `globals.css`. | EC-17 |
| **Screen-reader support** | **☐ Not tested** | Automated DOM names (`unlabeled: []`, `badButtons: 0`, `aria-label="Message Genie"`) **PASS**. Manual NVDA / JAWS / VoiceOver session **not executed**. | EC-15 |
| **Image alternatives** | **PASS** | `/images/indian-feast.jpg` has descriptive `alt` text. | EC-17 |
| **Form accessibility** | **PASS** | All 5 `/profile` labels linked via `htmlFor`/`id`, `#profile-address` added, `/genie` input labeled (`unlabeled: []` on all 9 routes). | EC-09, EC-10 |
| **Colour contrast** | **☐ Not tested** | Approved high-contrast Purple/Orchid/Tangerine tokens applied, but `axe-core` / Lighthouse automated contrast scan **not executed**. | EC-15 |
| **Touch targets** | **PASS** | Enlarged eye toggles (`min-w-[32px] min-h-[32px]`) and inline links (`min-h-[28px]` / `py-1.5`); visible controls clean in Chrome & Edge DOM retest. Real phone finger-tap test pending. | EC-14 |
| **Error recovery** | **PASS** | Inline validation and toast errors preserve form/cart state; API errors return sanitized messages (`404 {"detail":"Not Found"}`, `422` decode error) without losing cart. | EC-17 |
| **Empty states** | **PASS** | Empty cart, empty orders, and no-results states render helpful guidance. | EC-17 |
| **Consistency** | **PASS** | Unified Purple (`#6A1B9A`) + Orchid (`#8E44AD`) + Tangerine (`#FF8A3D`) palette across all 9 live routes; zero demo buttons on `/login`. | EC-17 |

---

## 4. Performance, Browser Compatibility and Reliability

| Check | Status | Actual Result & Evidence | Defect ID |
|---|---|---|---|
| **Initial page load** | **☐ Not tested** | Local `/login` HTML responds in `5.4 ms` avg; `next build` shared JS `103 kB` (`166–171 kB` route First Load JS). Lighthouse real-world load **not executed**. | EC-15 |
| **Core Web Vitals** | **☐ Not tested** | LCP, INP, and CLS via Lighthouse / PageSpeed Insights / CrUX **not executed**. | EC-15 |
| **Image optimisation** | **FAIL** | `/images/indian-feast.jpg` is a `282 KB` `1400px` JPEG (not converted to WebP/AVIF or wrapped in responsive `next/image`). | EC-16 |
| **Lazy loading** | **☐ Not tested** | Only 1 raster hero photo on `/login`; dish photo galleries do not exist yet. | EC-16 |
| **Caching** | **FAIL** | `/api/*` safely sends `cache-control: no-store`; `/login` sends `s-maxage=31536000`. However `/images/indian-feast.jpg` serves `Cache-Control: public, max-age=0`. | EC-16 |
| **API response time** | **PASS** | Sequential `n=10`: `/health` `4.1 ms`, `/login` `5.4 ms`, `/api/cart` `5.6 ms`, `/api/suggestions` `5.7 ms`, `/api/restaurants` `7.0 ms`, `/api/orders` `7.0 ms`, `/api/restaurants/R001/menu` `7.4 ms` avg. | EC-17 |
| **Database performance** | **PASS** | SQLite WAL + `busy_timeout=5000` + `PRAGMA foreign_keys=ON`; sub-`10 ms` query responses on 120 restaurants / 3,000 dishes. Migrate to PostgreSQL for high-concurrency multi-replica scale. | EC-13 |
| **Concurrent users** | **☐ Not tested** | `20` simultaneous `GET /api/restaurants?limit=10` returned `20/20` HTTP `200` (`25.6 ms` avg, `49.9 ms` max). Sustained k6 peak/stress testing **not executed**. | EC-15 |
| **Browser compatibility** | **☐ Not tested** | Headless Chrome (`4` viewports) and Edge (`1440×900`) **PASS**. Firefox and Safari **not tested**. | EC-15 |
| **Mobile browser compatibility** | **☐ Not tested** | `375×812` desktop viewport emulation **PASS**. Physical iOS Safari and Android Chrome **not tested**. | EC-15 |
| **Network interruptions** | **☐ Not tested** | Offline/mid-request disconnect simulation on cart/checkout **not executed**. | EC-15 |
| **Server errors** | **PASS** | `GET /api/restaurants/NONEXISTENT_ID` → `404 {"detail":"Not Found"}`; malformed JSON → `422`; OpenRouter `403` cleanly falls back to deterministic engine with honest notice (no stack traces). | EC-17 |
| **Payment-provider downtime** | **FAIL** | Not applicable / not implemented (no payment provider). | EC-01 |
| **Monitoring** | **FAIL** | All 4 Docker services have `healthcheck:` configured; no external uptime monitor, error tracker (e.g., Sentry), or alerting pipeline. | EC-15 |
| **Recovery** | **PASS** | All 4 services configured with `restart: unless-stopped` and persistent `twiggy_data:/data/twiggy.db` volume; backup/restore drill `integrity_check: ok`. | EC-17 |

---

## 5. Business Essentials and Operational Readiness

| Check | Status | Actual Result & Evidence | Defect ID |
|---|---|---|---|
| **Business identity** | **FAIL** | No legal entity name, registered address, CIN/LLPIN, GSTIN, or FSSAI disclosure published. | EC-03 |
| **Contact information** | **FAIL** | `GET /contact` returns `404`; no live email/phone/Grievance Officer listed. | EC-03 |
| **Shipping policy** | **FAIL** | Not published. | EC-03 |
| **Tax configuration** | **FAIL** | No GST rates, CGST/SGST split, or HSN/SAC codes (`tax_field_present: false`). | EC-02 |
| **Pricing transparency** | **FAIL** | Preview shows `subtotal`, `delivery_fee: 0`, and `total_amount` cleanly, but mandatory commercial taxes/fees are unconfigured. | EC-02 |
| **Return policy** | **FAIL** | Not published. | EC-03 |
| **Refund policy** | **FAIL** | `GET /refund-policy` returns `404`. | EC-03 |
| **Cancellation policy** | **FAIL** | Rules enforced in backend code, but no published customer-facing policy page. | EC-03 |
| **Privacy policy** | **FAIL** | `GET /privacy` returns `404`. | EC-03 |
| **Terms and conditions** | **FAIL** | `GET /terms` returns `404`. | EC-03 |
| **Product information** | **PASS** | Dataset integrity verified: 120 restaurants, 3,000 dishes, 6 cities, 9 closed restaurants, 8 prompt-injected descriptions, 4 diets, 7 allergens. | EC-17 |
| **Product claims** | **PASS** | Allergen disclaimer clearly notes filtering relies on dataset-declared metadata only and cross-contamination cannot be ruled out; honest fallback notice shown when OpenRouter is unavailable. | EC-17 |
| **Order emails** | **FAIL** | No SMTP/SES/SMS provider configured. | EC-05 |
| **Customer support** | **FAIL** | No support ticketing, helpline, or SLA workflow. | EC-03 |
| **Invoice generation** | **FAIL** | No PDF/GST invoice generator. | EC-02 |
| **Shipping integration** | **FAIL** | Order lifecycle is simulated internally; no courier/delivery-partner API integration. | EC-12 |
| **Stock management** | **FAIL** | Restaurant open/closed toggle only; no SKU inventory reconciliation. | EC-12 |
| **Analytics** | **FAIL** | No sales, conversion funnel, or abandoned-cart analytics instrumentation. | EC-12 |
| **Admin controls** | **PASS** | `/admin` console restricted to `admin` role (`customer` gets `403`); supports stats, restaurant open/close toggles, order inspection, and safety events. *(No discounts/refunds exist to manage yet.)* | EC-17 |

---

## 6. Final Launch Acceptance — **`2 / 23` (`8.7%`)**

### Shopping and transactions (`0 / 6`)
- [ ] **FAIL** — Product browsing and search verified *(sorting, pagination, autocomplete missing)*
- [ ] **FAIL** — Cart and pricing calculations verified *(GST/tax & discounts missing)*
- [ ] **FAIL** — Checkout and payment success verified *(no payment gateway)*
- [ ] **FAIL** — Payment failure and duplicate protection verified *(duplicate-order guard PASS; payment failures missing)*
- [ ] **FAIL** — Order confirmation and tracking verified *(in-app & SSE PASS; email/SMS missing)*
- [ ] **FAIL** — Cancellation and refund workflows verified *(cancellation PASS; refunds missing)*

### Security and compliance (`1 / 6`)
- [ ] **BLOCKED** — HTTPS and security headers verified *(TLS inactive locally; CSP, HSTS missing; `X-Powered-By` exposed)*
- [ ] **FAIL** — Authentication and role permissions verified *(login/RBAC PASS; password reset `404`)*
- [x] **PASS** — Customer data isolation verified *(cross-account cart empty, `400` conf, `404` track/cancel)*
- [ ] **FAIL** — Payment gateway and webhook security verified *(not implemented)*
- [ ] **FAIL** — Privacy, cookie and legal policies reviewed *(all 4 policy routes `404`)*
- [ ] **FAIL** — Backup and recovery verified *(local unencrypted drill OK; no encrypted off-host automation)*

### Customer experience (`1 / 5`)
- [x] **PASS** — Desktop and mobile layouts verified *(`0px` overflow across 4 viewports in Chrome & `1440×900` in Edge)*
- [ ] **☐ Not tested** — Keyboard and screen-reader checks completed *(DOM/skip-link PASS; NVDA/VoiceOver not run)*
- [ ] **☐ Not tested** — Accessibility audit completed *(DOM PASS; `axe-core`/Lighthouse not run)*
- [ ] **☐ Not tested** — Supported browser testing completed *(Chrome/Edge PASS; Firefox/Safari/physical mobile not run)*
- [ ] **FAIL** — Customer support and contact details verified *(`/contact` `404`)*

### Operations and reliability (`0 / 6`)
- [ ] **FAIL** — Shipping and tax calculations verified *(no GST/PIN zone fees)*
- [ ] **FAIL** — Returns and refund policies published *(`/refund-policy` `404`)*
- [ ] **☐ Not tested** — Performance and load tests completed *(local latency & 20-burst PASS; Lighthouse/k6 not run)*
- [ ] **FAIL** — Monitoring and error alerts verified *(healthchecks only; no external alerting)*
- [ ] **FAIL** — Invoices and transactional emails verified *(not implemented)*
- [ ] **BLOCKED** — Production environment and deployment verified *(local Docker OK; public domain/TLS, OpenRouter `$0.00` limit, `next@15.5.31` `postcss` CVEs)*

---

## 7. Recommended Launch Blockers Status

| Blocker | Status | Current State in Twiggy Genie |
|---|---|---|
| Payment can be duplicated or charged incorrectly | **FAIL / N/A** | Duplicate orders prevented (`[201, 400]`), but no payment gateway exists (`EC-01`). |
| Customers can access other customers' accounts or order data | **PASS (cleared)** | Verified isolated (`empty` cart, `400` conf, `404` track/cancel). |
| HTTPS or critical authentication protections are missing | **BLOCKED / FAIL** | HTTPS/TLS inactive (`EC-04`), CSP missing (`EC-06`), password reset `404` (`EC-05`). |
| Checkout totals, tax or shipping charges are incorrect | **FAIL** | Subtotals exact, but GST/tax & shipping zone charges absent (`EC-02`). |
| Refunds and order cancellation are not functioning | **FAIL** | Cancellation works; refunds return `404` (`EC-01`). |
| Critical accessibility or mobile checkout failures prevent purchases | **PASS (DOM) / Not tested (SR)** | All 4 DOM a11y fixes retested PASS (`0px` overflow); real device & screen-reader runs pending (`EC-15`). |
| Privacy, returns, shipping or contact information missing/inaccurate | **FAIL** | All policy routes return `404` (`EC-03`). |
| Database backups cannot be restored | **PASS (local) / FAIL (prod)** | Local unencrypted restore drill `integrity_check: ok`; off-host encrypted automation pending (`EC-15`). |
| Critical security vulnerabilities remain unaddressed | **FAIL** | `npm audit --omit=dev`: 2 advisories in `postcss <=8.5.22` (`next@15.5.31`, `EC-07`); `pip-audit` not tested (`EC-15`). |

---

## Retained Evidence References
- Consolidated audit report: `docs/ECOMMERCE_CONSOLIDATED_AUDIT_REPORT.md`
- Automated regression suite: `pytest tests/ -v` (`17 passed in 28.23s`), `evals/reports/latest.json` (`40/40`, `vacuous_count: 1`, `extended_suite: 10/10`)
- Commit history: `d0ae699` (login hero image), `6cc9160` (a11y fixes + 12 audit reports), `ffe000b` (consolidated report)
- **Live probe highlights (`2026-12-23`):** `EXTERNAL_HTTP_REFS: 0`, `BACKEND_SET_COOKIE: []`, `X-Powered-By: Next.js`, `/images/indian-feast.jpg` `Cache-Control: public, max-age=0`, `/api/*` `cache-control: no-store`, `404 {"detail":"Not Found"}`, `422` malformed JSON, `DB_TABLES` (12 tables incl. `safety_events`, `order_events`, `agent_traces`), `4/4` Docker `restart: unless-stopped` + `healthcheck:`.
