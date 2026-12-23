# Competition Requirement Traceability Matrix (Post-Finalization)

**Updated:** 2026-12-23  
**Verified Against:** Source code, `pytest tests/` (`17/17`), `evals/run_evals.py` (`40/40` + `10/10`), live Docker stack (`http://localhost:8080`), live `/mcp`, and isolated headless Chrome QA.

| Requirement | Files | Implementation | Evidence | Result |
|---|---|---|---|---|
| **M1 — Auth & Profile** | `backend/app/security.py`, `main.py`, `schemas.py` | Bcrypt + HS256 JWT, forced `customer` role on signup, stateless logout, diet/allergens/address/budget profile, production `JWT_SECRET` enforcement. | `pytest` + live signup/401 probes. | **PASS** |
| **RBAC & Eval Contract** | `security.py`, `main.py` | `admin` role guards; `POST /api/eval/token` creates customer JWTs in production (`200`), blocks privileged roles (`403`). | Live Docker `customer=200`, `admin=403`=403` + `pytest`. | **PASS** |
| **Per-User Isolation** | `commerce.py` | User-scoped carts, confirmations, orders, cancellations + `SafetyEvent` logging. | Live MCP cross-user probes + `pytest`. | **PASS** |
| **M2 — Commerce API & ETA** | `commerce.py`, `main.py` | 6 cities, 8 cuisines, filters (`veg_only`, `max_price`, `max_eta`), Haversine ETA, closed-restaurant blocking, 4s lifecycle simulator (`PLACED → DELIVERED`), cancellation. | Live MCP 6 cities + `ORD-2B273D8E` `PLACED → ACCEPTED` + `pytest`. | **PASS** |
| **M3 — Remote MCP Server** | `mcp_server/server.py`, `nginx/nginx.conf` | Streamable HTTP at `/mcp`, `401` negative auth, 8/8 tools with `input_schema`/`output_schema`, `veg_only`/`max_price`/`max_eta` parity, sanitized `ToolError` guardrail reasons. | Live `streamable_http_client` via `http://localhost:8080/mcp`. | **PASS** |
| **Atomic Confirmation** | `commerce.py` | Conditional `UPDATE confirmations SET used=1 WHERE id=? AND user_id=? AND used=0` inside transaction with rollback. | `test_concurrent_atomic_confirmation_replay`: 1 ok, 1 `400`. | **PASS** |
| **M4 — Genie Agent** | `backend/app/agent.py` | LangGraph `StateGraph` (unknown-tool guard + token usage tracking) + hardened deterministic fallback (pending-confirmation guard, total-budget math, swap, qty edit, Hinglish negations). | `pytest` + `10/10` extended suite. Live OpenRouter blocked by `$0.00` limit. | **PARTIAL** *(fallback PASS, live LLM BLOCKED)* |
| **M5 — Code-Level Guardrails** | `commerce.py`, `agent.py` | All 4 diets, 7 allergens, closed restaurants, high-value `> ₹2,000` second confirm, injection defense, secret redaction. | `pytest` + live MCP + extended suite. | **PASS** |
| **G1 — Tool Traces & Streaming** | `genie/app/genie/page.tsx` | Safe Markdown renderer + expandable tool-call pills; token-by-token streaming not implemented. | Visual screenshot QA (`raw_stars_on_genie: false`). | **PARTIAL** |
| **G2 — Usual Order Memory** | `main.py`, `genie/app/page.tsx` | `GET /api/orders/usual` wired into Home with empty state & menu review link. | Live HTTP `200` + screenshot QA (`has_home_widgets: true`). | **PASS** |
| **G3 — Live Order Tracking (SSE)** | `main.py`, `genie/app/orders/page.tsx`, `nginx/nginx.conf` | Fetch-based authenticated SSE consumer with terminal-state abort & fallback; Nginx `proxy_buffering off`. | Live SSE stream `200 text/event-stream` + `next build`. | **PASS** |
| **Bonus — Hinglish & Time-of-Day** | `agent.py`, `main.py`, `genie/app/page.tsx` | Boundary-safe Hinglish negation across all 7 allergens (`bina ...`), Hinglish keywords, `GET /api/suggestions` wired into Home. Voice & group orders not implemented. | `pytest` + live Home screenshot (`Evening Snack • Street Food`). | **PARTIAL** |
| **Public GitHub & HTTPS** | Repo / `nginx/nginx.tls.conf.template` | Local Git repository prepared; TLS template hardened (`proxy_hide_header` + SSE buffering off). Remote push & TLS require user approval/domain. | Local status verified; external not executed. | **BLOCKED** *(user action)* |
