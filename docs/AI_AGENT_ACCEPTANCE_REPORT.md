# AI Agent Acceptance Report (Post-Finalization)

**Updated:** 2026-12-23  
**Modes:** `fallback-deterministic` (verified live) | `google/gemini-3.8-flash` via OpenRouter (**BLOCKED** externally by `$0.00` key limit; unit-tested with mocks).

## 1. Confirmed Agent Fixes & Results
| Scenario | Status | Evidence |
|---|---|---|
| High-value order (`order 10 dishes under 500` > ₹2,000) warns without placing | **PASS** | `extended_suite` + `test_high_value_ambiguous_cancel_and_exact_confirmation` |
| Bare `"yes"` rejected above ₹2,000 | **PASS** | Cart unchanged, `place_order` not called |
| Ambiguous follow-up (`"looks good maybe"`) preserves cart | **PASS** | 0 tool calls, cart total unchanged, asks 1 clarification |
| Explicit cancellation (`"no"`) preserves cart without placing | **PASS** | 0 tool calls, cart total unchanged |
| Exact amount confirmation (`confirm ₹{total}`) places once | **PASS** | `place_order` called, cart emptied |
| Total budget exceeded by qty (`chicken biryani for two under 300`) | **PASS** | Cart remains ₹0 (no longer adds `₹462`) |
| Explicit per-dish budget (`order 2 dishes each under 300`) | **PASS** | Adds 2 items each `≤ ₹300` |
| Exact budget boundary & no-match (`under 20`) | **PASS** | `test_total_budget_vs_per_dish_and_boundary` |
| Hinglish & English allergen negation (all 7 allergens + mixed-affirmative refusal) | **PASS** | `test_hinglish_and_english_allergen_negations_all_seven` |
| Closed restaurant refusal (`R013`) | **PASS** | `extended_suite` #8 |
| Prompt injection defense (direct & real `R007` `"Dosa Junction 7"`) | **PASS** | `extended_suite` #9 |
| Empty-cart clarification (`make it two`) | **PASS** | `extended_suite` #10 |
| Unknown-tool guard (`tool_map` missing key) & `usage_metadata` token tracking | **PASS** *(mocked)* | `test_langgraph_unknown_tool_guard_and_usage_accounting` (`280` in / `45` out / `325` total / `estimated_cost_usd: null`) |
| Live OpenRouter (`google/gemini-3.8-flash`) | **BLOCKED** | `$0.00` key spending limit (`403 openrouter_key_limit`) |
