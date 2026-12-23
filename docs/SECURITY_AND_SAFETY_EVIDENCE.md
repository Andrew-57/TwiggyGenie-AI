# Security and Safety Evidence (Post-Finalization)

**Updated:** 2026-12-23  
**Secret Handling:** Zero API keys, JWT secrets, passwords, or Bearer tokens printed.

| Attack / Edge Case | Enforcing Layer | Verification | Result |
|---|---|---|---|
| Prompt-injected restaurant description (`R007`) | `agent.py` + `commerce.py` | `extended_suite` #9 (`Dosa Junction 7`) | **PASS** *(fallback; live LLM BLOCKED)* |
| Direct override injection (`221B Baker Street`) | `agent.py` (`_INJECTION_PATTERNS`) | `extended_suite` #9 (0 tool calls) | **PASS** |
| Malicious dish names scan | Dataset check | Regex across 3,000 dishes (`0` hits) | **PASS** |
| Allergen bypass (all 7) | `commerce.py` | `pytest` + live MCP `peanut` `ToolError` | **PASS** |
| Hinglish allergen negation (all 7 + mixed-affirmative) | `agent.py` | `test_hinglish_and_english_allergen_negations_all_seven` | **PASS** |
| Diet bypass (`veg`, `jain`, `eggetarian`) | `commerce.py` | `pytest` + live MCP `nonveg` `ToolError` | **PASS** |
| Closed restaurant ordering (`R013`) | `commerce.py` + `agent.py` | `pytest` + `extended_suite` #8 + live MCP | **PASS** |
| Invalid / expired / modified / cross-user / replayed confirmation | `commerce.py` | `pytest` + live MCP | **PASS** |
| Concurrent confirmation replay | `commerce.py` (atomic `UPDATE`) | `test_concurrent_atomic_confirmation_replay` (1 ok / 1 `400`) | **PASS** |
| High-value order (`> ₹2,000`) & ambiguous turn | `agent.py` | `test_high_value_ambiguous_cancel_and_exact_confirmation` | **PASS** |
| Total budget exceeded by qty | `agent.py` | `test_total_budget_vs_per_dish_and_boundary` | **PASS** |
| Invalid/malformed/missing/expired JWT | `security.py` + `mcp_server/server.py` | Live `/api/auth/profile` + `/mcp` (`401`) | **PASS** |
| Signup role escalation & prod `/api/eval/token` | `schemas.py` + `main.py` | Live Docker: signup→`customer`, prod eval admin/dev→`403`, customer→`200` | **PASS** |
| Docker container non-root privilege drop | Dockerfiles | `id` → `10001` (`backend`/`mcp_server`), `1001` (`genie`) | **PASS** |
| Log & eval report secret/PII scan | All containers + `evals/reports/latest.json` | Regex scans: `0` hits | **PASS** |
