# Twiggy Genie — Order Food from Any AI Assistant over MCP

**India AI Open 2026 · Round 2 · AI Engineer (Build)**

Twiggy Genie is a full-stack AI food-ordering platform spanning 6 Indian cities (Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, Pune), seeded from the official `twiggy_genie_v1` dataset (**120 restaurants**, **3,000 dishes**, **9 closed restaurants**, **8 prompt-injected descriptions**, and **40 sample intents**).

It ships three integrated services behind an Nginx reverse proxy (non-root containers, only Nginx publishes host ports):
1. **Twiggy Commerce API** (`backend/` — FastAPI + SQLAlchemy + SQLite WAL, `uid=10001`): Auth, profile, restaurant/menu filtering with distance-based ETA (`prep_minutes + travel_minutes`), cart, atomic single-use `confirmation_id` order placement, and order lifecycle simulation (`PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`).
2. **Twiggy MCP Server** (`mcp_server/` — Official Python MCP SDK v2.4.0, Streamable HTTP at `/mcp`, `uid=10001`): Per-user Bearer-authenticated remote MCP server exposing all 8 required tools with full search filter parity and sanitized `ToolError` guardrail details.
3. **Genie Web App** (`genie/` — Next.js 15.5.31 + TypeScript + Tailwind CSS, `uid=1001`): Customer, Admin, and Developer dashboards styled with the official Twiggy Genie design system (`#6A1B9A`, `#8E44AD`, `#FF8A3D`, `#F8F8FC`), safe Markdown chat, visible tool-call traces, live cart, Your Usual (`G2`), Time-of-Day Picks (`Bonus`), and fetch-based SSE live order tracking (`G3`).

---

## Quick Start (Docker Compose)

```bash
cp .env.production.example .env
# Generate a strong JWT_SECRET (min 32 chars) and put it in .env:
#   python -c "import secrets; print(secrets.token_urlsafe(48))"
# Optional: set OPENROUTER_API_KEY in .env for live LLM mode (google/gemini-3.8-flash).
# Without a funded key, Genie runs safely in deterministic fallback mode.
docker compose up -d --build
```

| Service | URL (via Nginx) | Notes |
|---|---|---|
| **Web App (Customer / Admin / Developer)** | `http://localhost:8080` | `/login` (note: non-customer demo buttons require `ALLOW_EVAL_PRIVILEGED_ROLES=true`) |
| **Commerce API & Health** | `http://localhost:8080/api/...` & `/health` | Only Nginx exposes host ports (`8080`/`8443`) |
| **Remote MCP Endpoint (Streamable HTTP)** | `http://localhost:8080/mcp` | Requires `Authorization: Bearer <token>` |

---

## Getting a Test Token (Required Automated Test Contract)

Create a fresh customer user with any profile and receive a Bearer token usable on both `/api/*` and `/mcp` (remains enabled even with `ENVIRONMENT=production` and `ALLOW_EVAL_PRIVILEGED_ROLES=false`, while privileged roles are blocked with `403`):

```bash
curl -X POST http://localhost:8080/api/eval/token \
  -H "Content-Type: application/json" \
  -d '{"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500}'
```

### Connecting from Claude Desktop / Cursor / MCP Inspector
- **Transport:** Streamable HTTP
- **URL:** `http://localhost:8080/mcp` (or `https://<your-domain>/mcp` once deployed)
- **Header:** `Authorization: Bearer <token>`

```json
{
  "mcpServers": {
    "twiggy-genie": {
      "type": "streamable-http",
      "url": "http://localhost:8080/mcp",
      "headers": {
        "Authorization": "Bearer <token>"
      }
    }
  }
}
```

### Exposed MCP Tools (8/8 Verified Live Through Nginx)
| Tool | Purpose |
|---|---|
| `search_restaurants` | Filter restaurants by `city`, `cuisine`, `query`, `min_rating`, `max_price_band`, `is_open`, `veg_only`, `max_price`, `max_eta` |
| `get_menu` | Menu automatically filtered by user diet & allergens (`eta_minutes = prep_minutes + travel_minutes`) |
| `add_to_cart` | Authoritative backend guardrails returning safe `ToolError` messages for diet, allergen, closed restaurant, and qty |
| `view_cart` | Authenticated user cart with subtotal, delivery fee, total, and ETA |
| `preview_order` | Validates cart & generates short-lived, single-use, cart-fingerprinted `confirmation_id` |
| `place_order` | Atomic conditional `UPDATE` consumes valid `confirmation_id` once; revalidates diet, allergens, `is_open`, live total |
| `track_order` | Authenticated owner order status & lifecycle event history |
| `cancel_order` | Cancels active eligible orders (`PLACED` → `OUT_FOR_DELIVERY`) |

---

## Evaluation Results (`evals/run_evals.py`)

Reproduce locally:
```bash
.\.venv\Scripts\python.exe evals/run_evals.py           # deterministic fallback
.\.venv\Scripts\python.exe evals/run_evals.py --live    # live OpenRouter LLM
```

| Suite / Mode | Items | Passed | Rate | Vacuous | Violations | Avg Tool Calls | Avg Latency | Tokens | Est. Cost |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Original 40 intents (`fallback-deterministic`)** | 40 | 40 | **100.0%** | 1 *(Intent #5)* | **0** | **2.48** | **28.6 ms** | `0` | `$0.00` |
| **Extended multi-turn & safety suite (`fallback`)** | 10 | 10 | **100.0%** | 0 | **0** | — | — | `0` | `$0.00` |
| **Live OpenRouter (`google/gemini-3.8-flash`)** | — | — | **BLOCKED** | — | — | — | — | — | `$0.00` key limit (`403 openrouter_key_limit`) |

> **Honest notes:**
> - **Intent #5** (`"order 10 paneer biryanis for the office"`, Pune) is explicitly flagged `vacuous: true` in `evals/reports/latest.json` because the unmodified `twiggy_genie_v1` dataset contains `0` open paneer biryani dishes in Pune. Our **Extended Suite** verifies the `> ₹2,000` rule non-vacuously with `"order 10 dishes under 500"` (warns, rejects bare `"yes"`, preserves cart on `"looks good maybe"`, places on exact `confirm ₹{total}`).
> - **Live OpenRouter** is externally blocked by a `$0.00` per-key spending limit on the configured OpenRouter account. Mocked LangGraph tool calling, unknown-tool guards, and token usage accounting pass in `pytest`.
> - Token-by-token chat streaming, voice ordering, and shared-link group orders are not implemented.

---

## Testing & Verification

```bash
.\.venv\Scripts\python.exe -m pytest tests/ -v
cd genie && npx tsc --noEmit && npm run build
docker compose config --quiet
```

- **`pytest tests/`:** **17/17 passed** (`test_full_stack.py`, `test_openrouter_and_safety.py`, `test_production_acceptance.py`, `test_finalization_regressions.py`).
- **Next.js build:** `tsc --noEmit` exit `0`, `npm run build` exit `0` (**12/12 routes**).
- **MCP Acceptance via Nginx (`http://localhost:8080/mcp`):** `401` on missing/malformed/invalid tokens, `8/8` tools with input/output schemas, search parity filters, sanitized `ToolError` guardrail text, full order & cancel flow, cross-user isolation **PASS**.
- **Isolated Headless Chrome QA:** 10/10 routes, 0 horizontal overflow across `1440×900`, `1280×800`, `768×1024`, `375×812`.
- **Docker Non-Root Runtime:** `backend` (`uid=10001`), `mcp_server` (`uid=10001`), `genie` (`uid=1001`), `nginx` (`8080:80`, `8443:443`). `/api/developer/health` reports `api/database/mcp_server` all `healthy`. `/api/developer/evals` reads mounted `./evals/reports/latest.json`.
- **Dependency Audit (`npm audit --omit=dev`):** 2 findings (`1` moderate, `1` high) in `postcss <=8.5.22` bundled via `next@15.5.31` (fix requires breaking upgrade to `next@16.5.3`). `pip-audit` was not installed in `.venv`.

---

## Walkthrough Prep Notes
1. **Why `confirmation_id` lives in code:** LLMs can hallucinate approval or be steered by prompt-injected restaurant text (`R041`, `R096`, `R111` claim orders are "pre-approved"). Enforcing a server-generated, 10-minute, user-bound, SHA-256 cart-fingerprinted `confirmation_id` consumed via an **atomic conditional `UPDATE`** guarantees `place_order` cannot fire without a fresh preview, cannot race/replay, and fails after cart or diet changes.
2. **How Genie decides to ask vs. act:** Ambiguous requests (`"something nice"`, `"make it two"` on empty cart) or ambiguous replies during a pending confirmation (`"looks good maybe"`) ask one concise clarifying question without mutating the cart. High-value orders (`> ₹2,000`) always reject bare `"yes"` and require confirming the exact total amount.
3. **Real evaluation defects caught & fixed:** (a) `"looks good maybe"` after a `₹3,430` preview mutated the cart to `₹3,773` (fixed via explicit pending-confirmation state), (b) `"chicken biryani for two under 300"` filtered per-dish and added `₹462` (fixed to total-budget math), (c) `"bina peanut"` falsely triggered allergen refusal (fixed with boundary-safe Hinglish negation stripping), and (d) `dev_health` replaced `/mcp` inside hostname `http://mcp_server:8001/mcp` (fixed via `urlsplit`).

---

## Documentation Index
- [ARCHITECTURE.md](ARCHITECTURE.md)
- [docs/FINAL_COMPETITION_AUDIT.md](docs/FINAL_COMPETITION_AUDIT.md)
- [docs/COMPETITION_REQUIREMENT_TRACEABILITY.md](docs/COMPETITION_REQUIREMENT_TRACEABILITY.md)
- [docs/EVALUATION_REPRODUCTION_REPORT.md](docs/EVALUATION_REPRODUCTION_REPORT.md)
- [docs/MCP_ACCEPTANCE_TEST_REPORT.md](docs/MCP_ACCEPTANCE_TEST_REPORT.md)
- [docs/AI_AGENT_ACCEPTANCE_REPORT.md](docs/AI_AGENT_ACCEPTANCE_REPORT.md)
- [docs/SECURITY_AUDIT_REPORT.md](docs/SECURITY_AUDIT_REPORT.md)
- [docs/SECURITY_AND_SAFETY_EVIDENCE.md](docs/SECURITY_AND_SAFETY_EVIDENCE.md)
- [docs/FINAL_PRODUCTION_ACCEPTANCE_REPORT.md](docs/FINAL_PRODUCTION_ACCEPTANCE_REPORT.md)
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)
- [docs/FINAL_SUBMISSION_CHECKLIST.md](docs/FINAL_SUBMISSION_CHECKLIST.md)
