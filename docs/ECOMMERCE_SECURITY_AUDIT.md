# E-Commerce Security Audit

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
