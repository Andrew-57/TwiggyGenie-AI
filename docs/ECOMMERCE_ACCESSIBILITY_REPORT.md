# E-Commerce Accessibility Report (WCAG 2.2 Level AA)

**Date:** 2026-12-23  
**Method:** Automated DOM checks executed in headless **Google Chrome** and **Microsoft Edge** across all 9 live routes (`1440×900`, plus 4 viewports on Chrome). *Note: `axe-core`, Lighthouse CLI, and manual screen-reader (NVDA/JAWS/VoiceOver) sessions were not installed/executed and remain `NOT TESTED`.*

---

## 1. Defects Found & Fixed During This Audit

| Defect | Route(s) | Fix Applied | Retest (Chrome & Edge) |
|---|---|---|---|
| 5 unlabeled form controls + missing **Delivery Address** field | `/profile` | Linked all labels via `htmlFor`/`id` and added `#profile-address` input | **PASS** (`unlabeled: []`, `hasAddressField: true`) |
| Unlabeled chat input | `/genie` | Added `aria-label="Message Genie"` | **PASS** (`unlabeled: []`) |
| Missing keyboard skip-to-content link | All app routes | Added `sr-only focus:not-sr-only` skip link targeting `#main-content` | **PASS** (`hasSkip: true`) |
| Touch targets `< 24px` tall on inline controls | `/login`, `/`, `/restaurants/[id]` | Added `min-w-[32px] min-h-[32px]` on eye toggles & `min-h-[28px]` / `py-1.5` on links | **PASS** (`smallTouch: []` on `/login`, visible links clean) |

---

## 2. Final Automated DOM Verification Matrix (All 9 Routes)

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
