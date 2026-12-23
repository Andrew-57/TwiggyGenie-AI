# OpenRouter Permission Diagnostic (403)

## 1. Exact HTTP Status & Provider Error
- **`GET /api/v1/key`**: `200 OK`
  - `is_free_tier`: `true`
  - `limit`: `0`, `limit_remaining`: `0`
  - `effective_budget`: `scope: "key_limit"`, `limit_usd: 0`, `spend_usd: 0`, `remaining_usd: 0`
- **`POST /api/v1/chat/completions` (Text-only & Tool-call with `google/gemini-3.8-flash`)**: `403 Forbidden`
  - `error.message`: `Key limit exceeded (total limit). $0.00 of $0.00 used; does not reset. Limit: Per-API key limit.`
  - `error.metadata.limit_source`: `openrouter_key_limit`

## 2. Root Cause
The OpenRouter API key is valid and authenticates (`200 OK` on `/api/v1/key`), and `google/gemini-3.8-flash` is available and supports `tools`. However, the key has a **per-API key spending limit of `$0.00` (`limit_usd: 0`)**, so OpenRouter rejects all chat completion requests with `403 Forbidden`.

## 3. Resolution
- Raise or remove the API key's usage limit in the OpenRouter workspace key settings (`openrouter.ai/workspaces/default/keys/...`), or use an OpenRouter key without a `$0.00` limit.
- **Automated Tests (`pytest tests/`)**: **5/5 passed** (deterministic fallback, mocked OpenRouter tool calling, guardrails, RBAC).
