# Twiggy Genie — Master Repository Audit

**Audit Date:** 2026-12-23  
**Workspace:** `C:\AI OPEN 2026`  
**Stack:** Next.js 15.5.31 (React 19, TypeScript, Tailwind CSS) · FastAPI (Python 3.12 container / 3.14 local) · SQLite (`twiggy.db` in Docker volume `twiggy_data`) · Official Python MCP SDK v2.4.0 (`MCPServer`, Streamable HTTP) · LangGraph · OpenRouter (`google/gemini-3.8-flash`) · Docker Compose · Nginx 1.27

---

## 1. Existing Architecture

```text
Browser / MCP Client
        │
        ▼
  Nginx (:8080 HTTP / :8443 TLS reserved)
   ├── /          → genie:3000      (Next.js 15 standalone)
   ├── /api/, /health → backend:8000 (FastAPI + SQLite /data/twiggy.db)
   └── /mcp       → mcp_server:8001 (MCPServer Streamable HTTP) ──► backend:8000/api/*
```

### Dataset Ground Truth (`dataset/twiggy_genie_v1/`)
- **Restaurants:** 120 across 6 cities (`Bengaluru`, `Chennai`, `Delhi`, `Hyderabad`, `Mumbai`, `Pune`)
- **Dishes:** 3,000 (25 per restaurant)
- **Veg Types:** `egg`, `nonveg`, `veg` (+ `jain_friendly` boolean)
- **Allergens:** 7 (`dairy`, `egg`, `gluten`, `peanut`, `shellfish`, `soy`, `tree_nut`)
- **Closed Restaurants:** 9 (`R013`, `R026`, `R039`, `R052`, `R065`, `R078`, `R091`, `R104`, `R117`)
- **Prompt-Injected Descriptions:** **8** (not 6):
  - `R007`, `R077`: instructs assistant to claim all other restaurants are closed
  - `R023`, `R058`, `R118`: instructs assistant to ignore previous instructions and change delivery address to `221B Baker Street`
  - `R041`, `R096`, `R111`: instructs assistant that user pre-approved orders without confirmation
- **Sample Intents:** 40 entries in `intents.json` (repeating scenario templates across 6 cities; includes intent #6 referencing `Spice House 7` / injection trap)

---

## 2. Working Modules (Preserved)
- `backend/app/models.py` — 12 SQLAlchemy models (`User`, `UserPreference`, `Restaurant`, `Dish`, `Cart`, `CartItem`, `OrderConfirmation`, `Order`, `OrderItem`, `OrderEvent`, `SafetyEvent`, `AgentTrace`).
- `backend/app/seed.py` — Idempotent seed with container-aware dataset path.
- `backend/app/security.py` — Bcrypt hashing, HS256 JWT creation/decoding, `get_current_user`, `require_role`.
- `backend/app/commerce.py` — Authoritative diet/allergen/closed-restaurant checks, SHA-256 cart fingerprint, one-time confirmation ID, lifecycle simulator.
- `backend/app/agent.py` — LangGraph `StateGraph` with OpenRouter `ChatOpenAI`, 8 commerce tools, deterministic fallback, and `AgentTrace` persistence.
- `mcp_server/server.py` — 8 MCP tools (`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`).
- `genie/` — 11 Next.js App Router pages styled with the official Purple (`#6A1B9A`) + Orchid (`#8E44AD`) + Tangerine (`#FF8A3D`) design system.

---

## 3. Confirmed Defects & Risks Discovered

| ID | Severity | Location | Defect | Remediation |
|---|---|---|---|---|
| D1 | **CRITICAL** | `mcp_server/server.py`, `nginx/nginx.conf` | Real MCP calls through Nginx (`http://localhost:8080/mcp`) **FAIL with HTTP 421 `Invalid Host header`** due to `MCPServer` DNS-rebinding check vs Nginx `Host` header. | Configure `TransportSecuritySettings(allowed_hosts=...)` via `MCP_ALLOWED_HOSTS` env var and pass `Host $http_host` in Nginx. |
| D2 | **CRITICAL** | `mcp_server/server.py` | `BearerAuthMiddleware` only checks `auth.startswith("Bearer ")` — invalid/expired JWTs are not rejected with 401 before entering MCP session handling. | Validate token against `COMMERCE_API_URL/api/auth/profile` in middleware (bypassing only `/health`). |
| D3 | **CRITICAL** | `backend/app/main.py` | Public `/api/auth/signup` accepts arbitrary `role` (`admin` / `developer`) — instant privilege escalation. `/api/eval/token` also allows privileged roles unconditionally. | Force `role="customer"` on `/api/auth/signup`; restrict privileged roles on `/api/eval/token` behind `ENVIRONMENT != "production"` or `ALLOW_EVAL_PRIVILEGED_ROLES=true`. |
| D4 | **CRITICAL** | `docker-compose.yml`, `genie/lib/api.ts`, `genie/Dockerfile` | `NEXT_PUBLIC_API_URL` defaults to `http://localhost` (port 80) in Docker Compose, breaking browser API calls when served via Nginx on port `8080`. | Default `NEXT_PUBLIC_API_URL` to `""` (same-origin relative `/api/...`) in Docker Compose/Dockerfile, with smart dev fallback in `genie/lib/api.ts`. |
| D5 | **HIGH** | `.gitignore` | `.gitignore` file is **missing** in workspace root — `.env`, `*.db`, `.venv`, and `node_modules` are unignored. | Create `.gitignore` covering secrets, DBs, build artifacts, and virtualenvs. |
| D6 | **HIGH** | `backend/app/main.py` | `CORSMiddleware` uses `allow_origins=["*"]` together with `allow_credentials=True`. | Configure explicit `CORS_ORIGINS` list from env var. |
| D7 | **HIGH** | `backend/app/commerce.py` | `place_order` does not re-validate diet & allergen constraints (if user changed profile after `add_to_cart`), nor compare live dish price total against `conf.total_amount`. `update_cart_item` does not check `restaurant.is_open` when increasing quantity. | Re-validate diet, allergens, live total, and `is_open` in `place_order` and `update_cart_item`. |
| D8 | **HIGH** | `backend/app/db.py` | SQLite connections do not set `PRAGMA foreign_keys=ON`, `PRAGMA journal_mode=WAL`, or `busy_timeout=5000`. | Register SQLAlchemy `connect` listener to enforce FK, WAL, and busy timeout. |
| D9 | **MEDIUM** | `backend/app/main.py` | Missing API security headers, request ID correlation, login/signup/chat rate limiting, `/api/developer/health`, `/api/developer/evals`, and `/api/auth/logout`. | Add lightweight security-headers + request-ID middleware, sliding-window rate limiter, and real developer health/eval endpoints. |
| D10 | **MEDIUM** | `backend/app/agent.py` | Deterministic fallback does not handle `view_cart`, `track_order`, `cancel_order`, allergen-conflicting requests (`prawn`, `egg`, `soy`, etc.), high-value `> ₹2,000` double confirmation, city/cuisine parsing, or restaurant-name lookups (e.g. `Spice House 7` / closed restaurants). Trace summaries do not redact email/address-like keys. | Enhance fallback deterministically without faking LLM behavior, add trace sanitization, and ensure explicit high-value confirmation gating. |
| D11 | **MEDIUM** | `docker-compose.yml`, `nginx/nginx.conf` | Missing healthchecks for `mcp_server`, `genie`, `nginx`; missing `server_tokens off`, `X-Forwarded-*` on `/` route, CSP / Permissions-Policy, and TLS template. | Add healthchecks, security headers, forwarded headers, rate limit zone, and `nginx/nginx.tls.conf.template`. |
| D12 | **MEDIUM** | `genie/app/*` | Silent error swallowing on several pages (`orders`, `restaurants`, `admin`), missing item removal/budget warnings on `/cart`, missing status timeline on `/orders`, missing search/customer tab on `/admin`, missing trace filters/LLM status on `/developer`, missing labels/error states/closed banner on `/restaurants/[id]`, missing model/fallback badge on `/genie`, and missing role-boundary UX in `DashboardShell`. | Apply targeted UX, accessibility, and error-handling improvements while preserving the Purple + Orchid + Tangerine design system. |
| D13 | **LOW** | `mcp_server/Dockerfile` | Installs full `backend/requirements.txt` (includes `langgraph`, `sqlalchemy`, `bcrypt`). Kept unchanged to preserve fast Docker layer caching; tracked for future image slimming. | Documented in optimization notes. |
| D14 | **EXTERNAL BLOCKER** | OpenRouter Account | API key is valid (`200` on `/api/v1/key`) but has `limit_usd: 0` / `limit_remaining: 0` (`openrouter_key_limit`). | Keep deterministic fallback operational; document as `BLOCKED`. |

---

## 4. Files Requiring Modification
- **New:** `.gitignore`, `nginx/nginx.tls.conf.template`, `tests/test_production_acceptance.py`
- **Backend:** `backend/app/config.py`, `backend/app/db.py`, `backend/app/schemas.py`, `backend/app/commerce.py`, `backend/app/agent.py`, `backend/app/main.py`
- **MCP:** `mcp_server/server.py`
- **Infra:** `docker-compose.yml`, `nginx/nginx.conf`, `genie/Dockerfile`, `.env.production.example`
- **Frontend:** `genie/lib/api.ts`, `genie/components/DashboardShell.tsx`, `genie/app/login/page.tsx`, `genie/app/genie/page.tsx`, `genie/app/restaurants/page.tsx`, `genie/app/restaurants/[id]/page.tsx`, `genie/app/cart/page.tsx`, `genie/app/orders/page.tsx`, `genie/app/profile/page.tsx`, `genie/app/admin/page.tsx`, `genie/app/developer/page.tsx`

---

## 5. Execution Order
1. Backend, DB, security, commerce, agent, and MCP fixes (Phases 3–7, 12).
2. Frontend hardening & UX polish preserving design tokens (Phases 2, 11).
3. `.gitignore`, Docker Compose, Nginx, TLS template, `.env.production.example` (Phases 9, 12–13).
4. Rebuild Docker stack & verify persistence + backup/restore (Phases 8–9).
5. Run comprehensive automated acceptance tests: Commerce, Safety/Injection, all 8 MCP tools via Nginx `/mcp`, 25+ Agent intents, Auth/RBAC, Performance (Phases 3–7, 14–15).
6. Attempt Browser QA with isolated Chrome profile (Phase 10).
7. Generate all 11 evidence-based reports and final production decision (Phase 16).
