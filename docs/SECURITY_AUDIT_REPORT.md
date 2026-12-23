# Security Audit Report (Post-Finalization)

**Updated:** 2026-12-23  
**Secret Exposure Check:** Docker logs (`--tail=200`): `0` hits for `sk-or-v1-*`, `Bearer eyJ*`, `password_hash`. `evals/reports/latest.json`: `0` emails, `0` secrets.

## 1. Security Controls Verified
| Control | Status | Evidence |
|---|---|---|
| Bcrypt password hashing & HS256 JWT expiry | **PASS** | `pytest` + live `401` on invalid/expired JWT |
| Production `JWT_SECRET` enforcement | **PASS** | `lifespan` raises `RuntimeError` if empty, placeholder, or `< 32` chars; strong 48-byte URL-safe secret generated locally in gitignored `.env` |
| Production `eval/token` RBAC protection | **PASS** | Live Docker (`ENVIRONMENT=production`, `ALLOW_EVAL_PRIVILEGED_ROLES=false`): `customer=200`, `admin=403`, `developer=403` |
| Public signup role escalation defense | **PASS** | `POST /api/auth/signup {"role":"admin"}` forces `role="customer"` |
| Strict RBAC across Admin/Developer routes | **PASS** | `test_strict_rbac_isolation` + live matrix |
| Atomic confirmation consumption | **PASS** | Conditional `UPDATE ... WHERE id=? AND user_id=? AND used=0`; concurrent replay test (`ThreadPoolExecutor(2)`): 1 ok, 1 `400` |
| Cross-user cart/confirmation/order isolation | **PASS** | Live MCP User B vs User A probes + `pytest` |
| Non-root containers | **PASS** | `backend` (`uid=10001`), `mcp_server` (`uid=10001`), `genie` (`uid=1001`) |
| Single non-duplicated Nginx headers & CORS | **PASS** | `nosniff`, `DENY`, `strict-origin-when-cross-origin`, `server: nginx`; evil origin → `null` |
| Safe Markdown XSS prevention (`/genie`) | **PASS** | Pure React element renderer (no `dangerouslySetInnerHTML`) |
| Safe MCP `ToolError` sanitization | **PASS** | Strips tokens, keys, paths, newlines; live verified |
| Trace secret redaction | **PASS** | `_sanitize_summary` tested in `test_trace_sanitizer_and_cors` |
| SQLite parameterization | **PASS** | All queries use SQLAlchemy ORM / bound statements |

## 2. Unresolved Findings & Limitations
1. **`npm audit --omit=dev` (`genie/`):** **2 vulnerabilities (1 moderate, 1 high)** — `postcss <=8.5.22` bundled via `next@15.5.31` (`GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`). Fix requires breaking major upgrade to `next@16.5.3` (not blindly applied). Mitigation: untrusted user CSS is never parsed by PostCSS.
2. **`pip-audit`:** Not installed in `.venv` (dependency CVE audit for Python **NOT TESTED**).
3. **Process-local rate limiter:** FastAPI `_rate_buckets` is single-worker memory (appropriate for single-worker SQLite; migrate to Redis for multi-worker scaling). Nginx `limit_req_zone` covers `/api/auth/`.
4. **Live OpenRouter prompt-injection test:** **BLOCKED** externally by `$0.00` key spending limit.
5. **Public HTTPS/TLS:** Not active locally (`nginx/nginx.tls.conf.template` ready).
