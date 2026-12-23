# Production Security Checklist (Post-Finalization)

- [x] `ENVIRONMENT=production` default in `docker-compose.yml`.
- [x] `ALLOW_EVAL_PRIVILEGED_ROLES=false` default (verified live: `customer=200`, `admin=403`, `developer=403`).
- [x] Strong `JWT_SECRET` required by `docker-compose.yml` (`:?`) and validated at FastAPI startup (`>= 32` chars, not placeholder).
- [x] Non-root containers: `backend` (`uid=10001`), `mcp_server` (`uid=10001`), `genie` (`uid=1001`).
- [x] Only Nginx exposes host ports (`8080:80`, `8443:443`); internal services isolated on bridge network.
- [x] Single non-duplicated security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`, `server_tokens off`).
- [x] Explicit `CORS_ORIGINS` (no wildcard with credentials).
- [x] Nginx `limit_req_zone` on `/api/auth/` + FastAPI sliding-window limiter on auth/chat/eval token routes.
- [x] Atomic conditional `UPDATE` confirmation consumption + concurrent replay test.
- [x] Trace & MCP `ToolError` secret/path redaction.
- [x] Zero secrets in `.env.production.example`, Docker logs, or `evals/reports/latest.json`.
- [x] `.gitignore` excludes `.env`, `*.db`, `.venv/`, `node_modules/`, `.next/`, `scratch/`.
- [ ] Run `pip-audit` once installed in CI/venv.
- [ ] Track upstream fix for `postcss <=8.5.22` bundled inside `next@15.5.31` (or schedule planned migration to Next.js 16).
- [ ] Fund OpenRouter API key (`$0.00` limit) and re-run live adversarial LLM tests.
- [ ] Enable real domain TLS certificates (`nginx/nginx.tls.conf.template`) and test HTTPS renewal.
- [ ] Move FastAPI rate limiting to Redis before deploying multiple workers.
