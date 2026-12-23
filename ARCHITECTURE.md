# Twiggy Genie — Architecture

## System Overview

```text
Browser / Claude Desktop / Cursor / MCP Inspector
                      │
                      ▼
       Nginx Reverse Proxy (:8080 HTTP / :8443 TLS template)
        ├── /                       → genie:3000      (Next.js 15 standalone, uid 1001)
        ├── /api/orders/.+/stream   → backend:8000    (SSE, proxy_buffering off)
        ├── /api/, /health          → backend:8000    (FastAPI + SQLAlchemy + SQLite WAL, uid 10001)
        └── /mcp                    → mcp_server:8001 (MCPServer Streamable HTTP, uid 10001)
                                           │
                                           └── forwards Bearer JWT ──► backend:8000/api/*
```

Only **Nginx** publishes host ports (`8080:80`, `8443:443`). `backend`, `mcp_server`, and `genie` run as **non-root users** on the private Docker bridge network `internal`.

---

## Authoritative Layers

### 1. Commerce Backend (`backend/app/`)
- **`models.py`**: 12 SQLAlchemy tables — `users`, `user_preferences`, `restaurants`, `dishes`, `carts`, `cart_items`, `confirmations`, `orders`, `order_items`, `order_events`, `safety_events`, `agent_traces`.
- **`db.py`**: Enables SQLite `PRAGMA foreign_keys=ON`, `PRAGMA journal_mode=WAL`, and `PRAGMA busy_timeout=5000` on every connection. Persistent volume `twiggy_data` mounts at `/data/twiggy.db` (owned by `10001:10001`).
- **`seed.py`**: Idempotent loader for `dataset/twiggy_genie_v1/` (120 restaurants, 3,000 dishes, 9 closed, 8 injected descriptions).
- **`security.py`**: Bcrypt hashing, HS256 JWT validation, `get_current_user`, `require_role("admin")`. Production startup fails fast if `JWT_SECRET` is empty, placeholder, or `< 32` chars. Public `/api/auth/signup` always forces `role="customer"`. `/api/eval/token` accepts only `customer` and `admin` roles, blocking `admin` when `ENVIRONMENT=="production"` and `ALLOW_EVAL_PRIVILEGED_ROLES==false`, while preserving customer eval token creation.
- **`commerce.py`**: Final authority for all business rules:
  - Distance-based ETA (`prep_minutes + estimate_travel_minutes` via Haversine formula).
  - Diet filtering (`veg`, `jain`, `eggetarian`, `nonveg`) and allergen blocking (all 7 dataset allergens).
  - Closed-restaurant blocking on `add_to_cart`, `update_cart_item` (quantity increase), `preview_order`, and `place_order`.
  - SHA-256 cart-fingerprinted, user-bound, 10-minute expiring, single-use `OrderConfirmation` tokens consumed via an **atomic conditional `UPDATE`** (`WHERE id=? AND user_id=? AND used=0`) with full transaction rollback on failure.
  - Placement-time revalidation of diet, allergens, `is_open`, and live price totals.
  - Background lifecycle simulator advancing `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED` every 4s (stopping on `CANCELLED` / `DELIVERED`).
  - Logs security events to `safety_events`.
- **`agent.py`**: LangGraph `StateGraph` (`agent ↔ tools`) bound to the 8 commerce tools via OpenRouter (`ChatOpenAI`), guarded against unknown tool names, extracting provider `usage_metadata` token counts without fabricating missing values, plus a safe deterministic fallback when `OPENROUTER_API_KEY` is unset:
  - Pending-confirmation protection (ambiguous follow-ups & explicit `"no"` preserve the cart untouched).
  - Total-budget math (`unit_price × quantity <= budget`) with explicit per-dish override (`"each"` / `"per dish"`) and high-value `> ₹2,000` second confirmation.
  - Boundary-safe English & Hinglish allergen negation stripping (`bina`, `ke bina`, `without`, `no`, `-free`, `allergic to`, `avoid`).
  - Trace summaries redact `sk-or-*`, `Bearer *`, and email addresses.
- **Tool architecture note:** The in-app Genie agent invokes `commerce.*` in-process (avoiding extra loopback latency and circular HTTP dependencies), while external MCP clients invoke `mcp_server:8001/mcp` which forwards their Bearer JWT to `backend:8000/api/*`. Both paths execute the exact same authoritative `commerce.py` validators.

### 2. Remote MCP Server (`mcp_server/server.py`)
- Built with official Python MCP SDK v2.4.0 (`MCPServer`, `stateless_http=True`).
- `TransportSecuritySettings` protects against DNS rebinding while accepting Nginx-forwarded `Host $http_host`.
- `BearerAuthMiddleware` validates every `/mcp` Bearer token against `GET /api/auth/profile` (`401` on missing/malformed/invalid/expired tokens).
- Full filter parity on `search_restaurants` (`veg_only`, `max_price`, `max_eta` added).
- Raises sanitized `ToolError` messages so external assistants receive safe guardrail explanations without stack traces, SQL, paths, or secrets.

### 3. Genie Web App (`genie/`)
- Next.js 15.5.31 App Router (`output: "standalone"`), TypeScript, Tailwind CSS.
- Official Purple (`#6A1B9A`), Orchid (`#8E44AD`), Tangerine (`#FF8A3D`), and Lavender-gray (`#F8F8FC`) design system.
- Safe React Markdown rendering in `/genie` (no `dangerouslySetInnerHTML`), expandable tool-call trace pills, Your Usual (`G2`) & Time-of-Day Picks (`Bonus`) on `/`, fetch-based authenticated SSE live tracking on `/orders` (stops at terminal state, falls back on disconnect), and **Admin Console** (`/admin`). Two roles only: `customer` and `admin`.

---

## Database Files Inventory
- Docker volume `twiggy_data` (`/data/twiggy.db`): **Authoritative runtime DB** (`wal`, 12 tables, owned by `10001:10001`).
- `c:\AI OPEN 2026\twiggy.db`: Host dev/eval DB (`wal`).
- `c:\AI OPEN 2026\backend\twiggy.db`: Leftover host DB (`delete`); not used by Docker or repo-root evals.

---

## Rate Limiting & Scaling
- Nginx `limit_req_zone` (`10r/s`, burst `20`) protects `/api/auth/`.
- FastAPI `_rate_buckets` enforces sliding-window limits (`120 req/60s` per IP per path) on login, signup, chat, and eval token creation. This is process-local (appropriate for single-worker SQLite); migrate to Redis when scaling horizontally across multiple workers.
