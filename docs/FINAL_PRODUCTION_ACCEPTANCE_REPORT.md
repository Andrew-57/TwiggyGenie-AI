# Final Production Acceptance Report (Post-Finalization)

**Updated:** 2026-12-23  
**Decision:** **CONDITIONALLY READY FOR STAGING / SUBMISSION — USER ACTION REQUIRED** *(all local code, Docker, MCP, non-root, and eval defects are resolved; external OpenRouter funding, GitHub remote push, and public HTTPS domain/certs remain pending user action).*

| Gate | Status | Evidence |
|---|---|---|
| `docker compose config --quiet` | **PASS** | Exit `0` (requires `JWT_SECRET` in `.env`, defaults `ENVIRONMENT=production`, `ALLOW_EVAL_PRIVILEGED_ROLES=false`) |
| Non-root container build & startup | **PASS** | `backend` (`uid=10001`), `mcp_server` (`uid=10001`), `genie` (`uid=1001`), `nginx` (`8080:80`, `8443:443`) — all healthy |
| Only Nginx publishes host ports | **PASS** | `backend`, `mcp_server`, `genie` on internal bridge network only |
| SQLite persistence & backup/restore | **PASS** | `wal` mode, backup `integrity_check: ok`, all `7` prior orders survived non-root container recreation |
| `GET /api/developer/health` | **PASS** | `{"api":"healthy","database":"healthy","mcp_server":"healthy","llm_configured":true,"llm_model":"google/gemini-3.8-flash"}` |
| `GET /api/developer/evals` | **PASS** | `available: true`, `40/40` (`1` vacuous), `extended_suite: 10/10` via read-only volume mount |
| Production `POST /api/eval/token` | **PASS** | `customer=200`, `admin=403`, `developer=403` |
| SSE stream proxy via Nginx | **PASS** | `GET /api/orders/{id}/stream` → `200`, `text/event-stream; charset=utf-8`, `event: status` (`proxy_buffering off`) |
| Remote MCP `/mcp` via Nginx | **PASS** | `401` auth checks, `8/8` tools, parity filters, sanitized `ToolError`, cross-user isolation |
| Automated tests (`pytest`) | **PASS** | **17/17 passed (26.26s)** |
| Eval script (`evals/run_evals.py`) | **PASS** *(fallback)* | **40/40** (`1` vacuous) + **10/10** extended suite |
| Frontend `tsc --noEmit` & `next build` | **PASS** | Exit `0`, `12/12` routes |
| Isolated headless Chrome QA | **PASS** | `10/10` routes, `0` horizontal overflow across `1440×900`, `1280×800`, `768×1024`, `375×812` |
| `npm audit --omit=dev` | **WARN** | `2` findings (`postcss <=8.5.22` via `next@15.5.31`; breaking upgrade to `next@16.5.3`) |
| `pip-audit` | **NOT TESTED** | Not installed in `.venv` |
| Live OpenRouter (`google/gemini-3.8-flash`) | **BLOCKED** | `$0.00` key limit (`403 openrouter_key_limit`) |
| Public HTTPS/TLS & GitHub remote | **BLOCKED** | Requires user domain/certs and remote approval |
