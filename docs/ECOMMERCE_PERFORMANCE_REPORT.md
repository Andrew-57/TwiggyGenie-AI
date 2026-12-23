# E-Commerce Performance Report

**Date:** 2026-12-23 | **Environment:** Local Docker Compose (`nginx` `:8080` → non-root `backend`, `mcp_server`, `genie`)

---

## 1. Measured API & HTML Latency (`n = 10` Sequential Requests Each)
| Endpoint | Avg (ms) | p95 (ms) | Max (ms) | Target (< 200 ms) |
|---|---:|---:|---:|---|
| `GET /health` | `4.1` | `5.1` | `5.2` | **PASS** |
| `GET /login` (HTML) | `5.4` | `6.1` | `6.4` | **PASS** |
| `GET /api/cart` | `5.6` | `6.1` | `6.6` | **PASS** |
| `GET /api/suggestions` | `5.7` | `6.9` | `7.2` | **PASS** |
| `GET /api/restaurants?limit=20` | `7.0` | `7.4` | `8.2` | **PASS** |
| `GET /api/orders` | `7.0` | `7.7` | `8.5` | **PASS** |
| `GET /api/restaurants/R001/menu` | `7.4` | `8.0` | `9.3` | **PASS** |

## 2. Concurrency Burst (`20` Simultaneous `GET /api/restaurants?limit=10`)
- **`20/20` HTTP `200`** (`0` errors)
- Average latency: **`25.6 ms`**, Max latency: **`49.9 ms`**

## 3. Next.js 15.5.31 Production Bundle Sizes (From `next build`)
- Shared First Load JS: **`103 kB`**
- Routes: `/login` (`166 kB`), `/admin`, `/orders`, `/profile`, `/restaurants`, `/restaurants/[id]` (`170 kB`), `/`, `/cart`, `/genie` (`171 kB`) — Framer Motion included.
- Docker `genie` build context: **`179.67 kB`** (down from `79.83 MB` thanks to `genie/.dockerignore`).
- Local login hero image `/images/indian-feast.jpg`: `282 KB` (`1400px` JPEG). *Optimization tip:* convert to WebP/AVIF + `next/image` responsive sizes before public launch.

## 4. Not Yet Measured (Requires Public Staging + Tooling)
- Core Web Vitals (**LCP, INP, CLS**) via Lighthouse / CrUX: **NOT TESTED**.
- Sustained k6 load/stress test (hundreds of VUs): **NOT TESTED**.
- External uptime monitoring & error alerting (e.g., Sentry/Prometheus): **NOT IMPLEMENTED**.
- Database scaling note: SQLite WAL handles single-node staging cleanly; migrate to PostgreSQL for high-concurrency multi-replica production.
