# E-Commerce Privacy & Legal Compliance Report

**Date:** 2026-12-23  
> **Disclaimer:** This report is a technical gap assessment, **not legal advice**. No legal compliance certification is claimed; qualified legal, tax, and compliance professionals must review and approve policies before public commercial launch.

---

## 1. Verified Technical Controls vs. Documented Policies vs. Legal Confirmation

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
