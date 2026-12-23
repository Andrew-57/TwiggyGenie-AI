# Finalization Baseline Report (Phase 0)

**Date:** 2026-12-23  
**Baseline Audited Against:** `docs/FINAL_COMPETITION_AUDIT.md`, live Docker stack (`http://localhost:8080`), source tree, and `dataset/twiggy_genie_v1/`.

---

## 1. Confirmed Working Modules (Preserve)
- **Dataset (`dataset/twiggy_genie_v1/`):** 120 restaurants, 3,000 dishes (25/rest, 0 orphans, 0 CSV/JSON mismatches), 6 cities (20 each), 9 closed (`R013`, `R026`, `R039`, `R052`, `R065`, `R078`, `R091`, `R104`, `R117`), 8 prompt-injected descriptions (`R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118`), 40 intents, 4 diets, 7 allergens.
- **Commerce API (`backend/app/commerce.py`, `backend/app/main.py`, `backend/app/security.py`):** Bcrypt, HS256 JWT, RBAC (`customer`/`admin`/`developer`), forced `customer` on signup, per-user isolation, distance-based ETA (`prep_minutes + travel_minutes`), all 4 diets, all 7 allergens, closed-restaurant blocking, SHA-256 cart-fingerprinted `confirmation_id`, placement-time revalidation, 4s order lifecycle simulator (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`), cancellation, `SafetyEvent` logging, `GET /api/orders/usual`, `GET /api/orders/{id}/stream`, `GET /api/suggestions`.
- **MCP Server (`mcp_server/server.py`):** Official Python MCP SDK v2.4.0 (`MCPServer`, `stateless_http=True`), `TransportSecuritySettings`, `BearerAuthMiddleware` (`401` on missing/malformed/invalid/expired tokens), 8/8 tools with schemas verified live via Nginx (`http://localhost:8080/mcp`).
- **Frontend (`genie/`):** Next.js 15.5.31, official Twiggy Genie Purple/Orchid/Tangerine palette (`#6A1B9A`, `#8E44AD`, `#FF8A3D`, `#F8F8FC`), 12/12 buildable routes, `tsc --noEmit` exit `0`.
- **Docker Compose:** 4 healthy containers (`backend`, `mcp_server`, `genie`, `nginx`); only `nginx` publishes host ports (`8080:80`, `8443:443`). Active SQLite volume `twiggy_data:/data/twiggy.db` is in `wal` mode with 120 restaurants, 3,000 dishes, 12 tables.

## 2. Confirmed Defects Requiring Fixes
1. **`backend/app/main.py:444` (`dev_health`):** `MCP_SERVER_URL.replace("/mcp", "/health")` transforms `http://mcp_server:8001/mcp` into `http://health_server:8001/health`, falsely reporting `mcp_server: "unreachable"`.
2. **`backend/app/agent.py` (ambiguous follow-up cart mutation):** `"looks good maybe"` after high-value preview fell through to default restaurant search and added a dish (`₹3,430 → ₹3,773`).
3. **`backend/app/agent.py` (total-budget check):** `max_price` filters per dish rather than `unit_price × quantity` (`"chicken biryani for two under 300"` added `2 × ₹231 = ₹462`).
4. **`backend/app/agent.py:345` (Hinglish allergen negation):** `"bina peanut"` was falsely refused instead of excluded.
5. **`backend/app/commerce.py` (`place_order`):** Confirmation `used` check-then-update is not an atomic conditional `UPDATE`.
6. **`evals/run_evals.py` & `docker-compose.yml`:** `latest.json` omits per-intent records; Intent #5 passed vacuously with an empty cart; `evals/reports` is not mounted into Docker `backend` (`/api/developer/evals` returns `available: false`).
7. **`backend/app/agent.py` (live LangGraph path):** `tool_node` lacks an unknown-tool guard (`KeyError` risk) and `run_genie_agent` does not extract `tokens_used` from provider usage metadata.
8. **`mcp_server/server.py`:** `search_restaurants` omits `veg_only`, `max_price`, `max_eta`; `ValueError` details are masked as generic `"Error executing tool <name>"`.
9. **`nginx/nginx.conf` & `nginx/nginx.tls.conf.template`:** Missing SSE `proxy_buffering off` block for `/api/orders/.+/stream`; TLS template missing `proxy_hide_header` lines.
10. **Security defaults & containers:** `docker-compose.yml` defaults `ENVIRONMENT=staging`, `ALLOW_EVAL_PRIVILEGED_ROLES=true`, and placeholder `JWT_SECRET`; all 3 Dockerfiles run as `root`.

## 3. Optional / Frontend Improvements
- `genie/app/genie/page.tsx`: Render safe Markdown (`**bold**`, inline code, lists, paragraphs) instead of raw asterisks.
- `genie/app/page.tsx`: Wire `GET /api/orders/usual` (G2) and `GET /api/suggestions` (Bonus).
- `genie/app/orders/page.tsx`: Consume `GET /api/orders/{order_id}/stream` SSE with clean fallback to polling.

## 4. Database Files Inventory
- `c:\AI OPEN 2026\twiggy.db` — host dev/eval DB (`wal`, 120 restaurants, 3,000 dishes).
- `c:\AI OPEN 2026\backend\twiggy.db` — stale host DB (`delete`, 120 restaurants, 3,000 dishes; created when running backend commands from `backend/`).
- Docker volume `twiggy_data` (`/data/twiggy.db`) — authoritative runtime container DB (`wal`, 120 restaurants, 3,000 dishes, 12 tables).

## 5. Active `.env` Keys (Names Only — Values Never Logged)
`OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_BASE_URL`, `OPENROUTER_TIMEOUT`.

## 6. Dependency Audit Baseline
- `npm audit --omit=dev` (`genie/`): **2 vulnerabilities (1 moderate, 1 high)** — `postcss <=8.5.22` bundled via `next@15.5.31` (fix reported as breaking `next@16.5.3`; not blindly upgraded).
- `pip-audit`: not installed in `.venv` (recorded as unavailable/not executed).

## 7. Existing Test Baseline
- `pytest tests/ -v`: **11 passed in 15.23s**
- `evals/run_evals.py` (`fallback-deterministic`): **40/40 (100.0%)**, `0` violations, `2.48` avg tool calls, `17.0 ms` avg latency
- `npx tsc --noEmit`: exit `0`
- `npm run build`: exit `0` (`12/12` routes)
- `docker compose config --quiet`: exit `0`

## 8. External Blockers
- **OpenRouter live LLM (`google/gemini-3.8-flash`):** `$0.00` key spending limit (`403 openrouter_key_limit`).
- **GitHub publication:** Workspace not yet initialized as a Git repo; remote creation/push awaits user approval.
- **Public HTTPS:** Requires domain, TLS certificates, and user deployment approval.
