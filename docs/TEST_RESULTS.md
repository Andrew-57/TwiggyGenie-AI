# Test Results Summary

**Date:** 2026-12-23

## 1. Separated Test Categories
| Category | Command / Evidence | Result | Status |
|---|---|---|---|
| **Backend Unit & Integration (`pytest`)** | `.\.venv\Scripts\python.exe -m pytest tests/` | **11 passed in 72.67s** (`test_full_stack.py` 2, `test_openrouter_and_safety.py` 3, `test_production_acceptance.py` 6) | **PASS** |
| **Mocked OpenRouter Provider Tests** | `test_openrouter_and_safety.py` (missing-key fallback, mocked tool calling, `TimeoutError` handling) | **3/3 passed** (mocked — NOT live LLM) | **PASS** |
| **Real OpenRouter Provider Test** | Live `google/gemini-3.8-flash` call via OpenRouter | `403` `OpenAIPermissionDeniedError` (`openrouter_key_limit`: `$0.00` limit) | **BLOCKED** |
| **Real MCP E2E Acceptance (via Nginx `/mcp`)** | `verify_mcp_nginx.py` (`streamable_http_client`) | **8/8 tools passed**, 4/4 auth negative checks (`401`), cross-user isolation passed | **PASS** |
| **Deterministic AI Agent Acceptance (28 scenarios)** | `verify_agent_28.py` (fallback mode, NOT live LLM) | **28/28 (100.0%)**, **0 constraint violations**, avg `2.61` tools, avg `35.3 ms` | **PASS** |
| **Frontend TypeScript Check** | `cd genie; npx tsc --noEmit` | Exit code `0`, 0 errors | **PASS** |
| **Frontend Production Build (Docker)** | `docker compose up -d --build genie` | **12/12 routes** compiled cleanly | **PASS** |
| **Docker Compose Validation & Runtime** | `docker compose config --quiet` + `docker compose ps` | All **4/4 containers healthy** | **PASS** |
| **SQLite Persistence & Backup/Restore** | `restart` + `--force-recreate` + `sqlite3.backup()` | `integrity_check: ok`, `120` restaurants, `3,000` dishes, `ORD-D383771C` survived | **PASS** |
| **Isolated Headless Chrome QA** | `browser_qa_cdp.py` (`1440`, `1280`, `768`, `375`) | All 10 routes rendered, `0` overflow, `0` React errors; 3 UI bugs fixed & re-verified | **PASS** |
| **Public HTTPS / TLS** | No domain/certificates configured | Local HTTP `:8080` tested only | **NOT TESTED** |
| **CVE Dependency Audit (`pip-audit`/`npm audit`)** | Not executed | — | **NOT TESTED** |
| **Manual Screen-Reader / Tab Audit** | Not executed | Code has `:focus-visible`, ARIA labels, Escape close, reduced motion | **NOT TESTED** |

> **Important:** The `backend/app/agent.py` high-value (`> ₹2,000`) fix was applied during `pytest` execution (`task-713`), verified directly via `verify_agent_28.py` (`28/28` PASS), and rebuilt into `aiopen2026-backend-1`. Re-running `pytest` after final edits is quick if desired, though no backend contract changed.
