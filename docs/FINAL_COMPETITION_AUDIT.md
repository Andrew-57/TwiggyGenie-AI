# Final Competition Audit — Twiggy Genie (India AI Open 2026 Round 2)

**Audit Updated:** 2026-12-23 (Post-Finalization Verification)  
**Submission Readiness Decision:** **CONDITIONALLY READY — USER ACTION REQUIRED** *(all technical code defects identified in the baseline audit are fixed and verified live; only external actions remain: GitHub repo creation/push, OpenRouter `$0.00` key funding, and optional public HTTPS deployment).*

---

## 1. Domain Summary

| Domain | Status | Post-Fix Evidence |
|---|---|---|
| Dataset & SQLite WAL | **PASS** | 120 restaurants, 3,000 dishes, 6 cities (20 each), 9 closed, 8 injected descriptions, 0 duplicates/orphans. Backup & restore `integrity_check: ok` (7 prior orders preserved across non-root container rebuild). |
| Commerce API & Guardrails | **PASS** | Atomic conditional `UPDATE` confirmation consumption (concurrent replay test: `1` succeeded, `1` rejected with `400`). All 4 diets, 7 allergens, closed restaurants, Haversine ETA, lifecycle simulator (`PLACED → ACCEPTED`), cancel/double-cancel verified. |
| Remote MCP Server (`/mcp`) | **PASS** | Streamable HTTP via Nginx (`http://localhost:8080/mcp`): `401` negative auth, `8/8` tools with schemas, `veg_only`/`max_price`/`max_eta` parity, sanitized `ToolError` messages, cross-user isolation verified. |
| Genie Agent (Fallback) | **PASS** | Fixed ambiguous follow-up cart mutation, total-budget vs per-dish math, and Hinglish `"bina {allergen}"` negation. Extended 10-scenario suite: **10/10 (100.0%)**. |
| Live OpenRouter LLM | **BLOCKED** | Key configured (`google/gemini-3.8-flash`), blocked externally by `$0.00` key spending limit (`403 openrouter_key_limit`). Unknown-tool guard & `usage_metadata` token extraction verified via mocks in `pytest`. |
| Eval Framework (M6) | **PASS** *(fallback)* | `40/40 (100.0%)`, `vacuous_count: 1` (Intent #5 explicitly flagged because Pune has 0 open paneer biryanis), `0` violations, `2.48` avg tool calls, `28.6 ms` avg latency; per-intent records saved PII-free in `evals/reports/latest.json` and mounted read-only in Docker (`/api/developer/evals`: `available: true`). |
| Frontend Good-to-Have & Bonus | **PARTIAL** | Safe Markdown in `/genie` (tool traces visible; no token-by-token streaming), `Your Usual` (`G2`) & `Time-of-Day Picks` (`Bonus`) wired on `/`, fetch-based SSE (`G3`) wired on `/orders`, compact metrics grid on `/developer`. Voice ordering & group orders not implemented. |
| Security & Docker Hardening | **PASS** *(with noted CVEs)* | Non-root containers (`10001`/`1001`), `ENVIRONMENT=production`, `ALLOW_EVAL_PRIVILEGED_ROLES=false` (live: `customer=200`, `admin=403`, `developer=403`), required strong `JWT_SECRET`, single non-duplicated Nginx headers, SSE proxy buffering disabled, 0 secrets in logs. `npm audit --omit=dev` flags 2 PostCSS CVEs bundled in `next@15.5.31` (fix is breaking `next@16.5.3`). `pip-audit` not installed. |
| External Actions (GitHub / HTTPS) | **BLOCKED** | Requires user approval & external credentials/domain. |

---

## 2. All Baseline Audit Defects — Resolution Status

| Baseline Defect | Fix Applied | Verification |
|---|---|---|
| `dev_health` false `"unreachable"` (`backend/app/main.py:444`) | Replaced `.replace("/mcp", "/health")` with `urlsplit`/`urlunsplit` helper `_build_mcp_health_url` | `pytest` + live `GET /api/developer/health`: `mcp_server: "healthy"` (**PASS**) |
| Ambiguous follow-up cart mutation (`"looks good maybe"`) | Added pending-confirmation state check in `agent.py` blocking mutation on ambiguous/cancel turns | `pytest` + extended suite: cart unchanged, 0 tool calls (**PASS**) |
| Per-dish vs total budget (`"chicken biryani for two under 300"`) | Enforced `unit_price × quantity <= max_price` unless per-dish/bulk phrasing used; added dish-keyword matching | `pytest` (all 5 budget sub-cases) + extended suite (**PASS**) |
| Hinglish `"bina peanut"` false refusal | Added boundary-safe `_strip_negated_allergen_phrases` for English & Hinglish negations across all 7 allergens | `pytest` (all 7 allergens + mixed-affirmative refusal) (**PASS**) |
| Non-atomic `conf.used` check | Replaced with atomic conditional `UPDATE ... WHERE used=0` + transaction rollback | Concurrent `ThreadPoolExecutor(2)` test: 1 ok, 1 HTTP 400 (**PASS**) |
| Eval missing per-intent rows & Docker mount | Saved PII-free per-intent records + `vacuous_count` + 10-scenario `extended_suite`; mounted `./evals/reports:/app/evals/reports:ro` | Live `GET /api/developer/evals`: `available: true`, `40/40`, `10/10` (**PASS**) |
| LangGraph unknown-tool `KeyError` & missing token usage | Guarded `tool_map` lookup + accumulated `usage_metadata` (`None` when omitted) | `pytest` mocked test (**PASS**) |
| MCP search parity & masked errors | Added `veg_only`/`max_price`/`max_eta` to MCP `search_restaurants`; raised sanitized `ToolError` | Live MCP via Nginx: 10 args, clear guardrail errors (**PASS**) |
| Docker root users & unsafe defaults | Non-root `appuser` (`10001`) / `nextjs` (`1001`); `production` + `ALLOW_EVAL_PRIVILEGED_ROLES=false` + required `JWT_SECRET` | Container `id` checks + live `403`/`200` checks (**PASS**) |
| Frontend raw `**`, missing G2/G3/Bonus wiring, overflowing eval JSON | Safe Markdown renderer, `/` Usual + Time-of-Day cards, `/orders` fetch SSE, `/developer` compact eval grid | `tsc`, `next build` (12/12), isolated headless Chrome QA (10/10 routes, 0 overflow across 4 viewports) (**PASS**) |

---

## 3. Remaining External Dependencies & Accepted Risks
1. **OpenRouter API funding** (`$0.00` limit → `403 openrouter_key_limit`) — live LLM eval requires user funding.
2. **Public GitHub push** — local git repo prepared (see final summary); remote creation & push await user approval.
3. **Public HTTPS deployment** — `nginx/nginx.tls.conf.template` ready; domain/certs required.
4. **Known `npm audit` finding** — `postcss <=8.5.22` bundled inside `next@15.5.31` (2 issues: 1 moderate, 1 high; upgrade to `next@16.5.3` is a breaking major change, not blindly applied). `pip-audit` not installed.
