# E-Commerce Functional Test Report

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
