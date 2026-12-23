# E-Commerce Business Readiness Report

**Date:** 2026-12-23  
**Assessment Scope:** Distinguishes what is **ready for sandbox / competition demonstration** vs. what is **missing for a real-money commercial food-delivery business**.

---

## 1. Readiness Matrix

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

## 2. Executive Business Summary
- **As an AI-powered ordering prototype / competition platform:** **Strong** — complete commerce API, remote authenticated MCP server, safety guardrails enforced in code, deterministic fallback, and polished two-role (`customer` / `admin`) web UI.
- **As a live commercial e-commerce business:** **Not ready** — operational, financial, legal, tax, support, delivery-partner, and notification foundations must be implemented and reviewed before accepting real customer money or publishing publicly.
