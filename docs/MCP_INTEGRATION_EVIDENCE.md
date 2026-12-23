# MCP Integration Evidence

**Audit Date:** 2026-12-23  
**Endpoint Tested Live:** `http://localhost:8080/mcp` (via Nginx reverse proxy → `mcp_server:8001` → `backend:8000`)  
**Client:** Official Python MCP SDK v2.4.0 (`streamable_http_client` + `ClientSession`)

---

## 1. Authentication Negative Tests

| Test Case | Header Sent | HTTP Status | Expected | Result |
|---|---|---:|---:|---|
| Missing header | *(none)* | `401` | `401` | **PASS** |
| Malformed scheme | `Authorization: Token abc` | `401` | `401` | **PASS** |
| Invalid JWT | `Authorization: Bearer bogus.invalid.token` | `401` | `401` | **PASS** |
| Expired JWT | `Authorization: Bearer <expired HS256>` | `401` | `401` | **PASS** |

---

## 2. Tool Discovery & Schema Inspection (8/8)

| # | Tool Name | Required Args | Optional / All Args | `output_schema` Present |
|---:|---|---|---|---|
| 1 | `search_restaurants` | `[]` | `city`, `cuisine`, `is_open`, `limit`, `max_price_band`, `min_rating`, `query` | `true` |
| 2 | `get_menu` | `["restaurant_id"]` | `jain_only`, `max_eta`, `max_price`, `max_spice`, `min_spice`, `query`, `restaurant_id`, `veg_only` | `true` |
| 3 | `add_to_cart` | `["dish_id"]` | `dish_id`, `quantity` | `true` |
| 4 | `view_cart` | `[]` | — | `true` |
| 5 | `preview_order` | `[]` | — | `true` |
| 6 | `place_order` | `["confirmation_id"]` | `confirmation_id` | `true` |
| 7 | `track_order` | `["order_id"]` | `order_id` | `true` |
| 8 | `cancel_order` | `["order_id"]` | `order_id` | `true` |

**Parity note:** REST `GET /api/restaurants` supports `veg_only`, `max_price`, and `max_eta`; the MCP `search_restaurants` tool does not expose those three optional parameters.

---

## 3. Live End-to-End Tool Execution Matrix

User A: `{"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500}`  
User B: `{"diet": "nonveg", "allergens": [], "city": "Bengaluru", "budget": 500}`

| Test | Tool Call | Observed Output | Result |
|---|---|---|---|
| All 6 cities | `search_restaurants(city=..., limit=25)` | `Bengaluru: 20, Mumbai: 20, Delhi: 20, Hyderabad: 20, Chennai: 20, Pune: 20` | **PASS** |
| Filtered menu + ETA | `get_menu(restaurant_id="R001")` | `18` dishes, `eta_exact: true`, `veg_filtered: true`, `peanut_filtered: true`, `allergen_note: true` | **PASS** |
| Invalid restaurant | `get_menu(restaurant_id="R999")` | `isError: true`, `"Error executing tool get_menu"` | **PASS** |
| Diet guardrail | `add_to_cart(nonveg_dish, 1)` | `isError: true`, `"Error executing tool add_to_cart"` | **PASS** |
| Allergen guardrail | `add_to_cart(peanut_dish, 1)` | `isError: true`, `"Error executing tool add_to_cart"` | **PASS** |
| Closed restaurant | `add_to_cart(R013_dish, 1)` | `isError: true`, `"Error executing tool add_to_cart"` | **PASS** |
| Invalid quantities | `add_to_cart(D0011, 0)` & `99` | Both `isError: true` | **PASS** |
| Valid cart add | `add_to_cart(D0011, 1)` | `isError: false` | **PASS** |
| View cart | `view_cart()` | `isError: false`, `items: 1`, `subtotal: 343`, `delivery_fee: 0`, `total: 343` | **PASS** |
| Preview order | `preview_order()` | `isError: false`, `conf_prefix: "CONF-"`, `total: 343`, 13 keys | **PASS** |
| Modified cart invalidates conf | `add_to_cart(D0011, 1)` → `place_order(conf1)` | `isError: true` | **PASS** |
| Fake confirmation | `place_order("CONF-FAKE0000")` | `isError: true` | **PASS** |
| Cross-user cart isolation | User B `view_cart()` | `items: 0` (`cross_user_cart_empty: true`) | **PASS** |
| Cross-user conf reuse | User B `place_order(User A conf2)` | `isError: true` | **PASS** |
| Valid placement | User A `place_order(conf2)` | `isError: false`, `order_id: "ORD-E2C7B55B"`, `status: "PLACED"` | **PASS** |
| Confirmation replay | User A `place_order(conf2)` again | `isError: true` | **PASS** |
| Track order (owner) | User A `track_order(ORD-E2C7B55B)` | `isError: false`, `status: "PLACED"`, `events: 1` | **PASS** |
| Cross-user track | User B `track_order(ORD-E2C7B55B)` | `isError: true` | **PASS** |
| Cross-user cancel | User B `cancel_order(ORD-E2C7B55B)` | `isError: true` | **PASS** |
| Cancel order (owner) | User A `cancel_order(ORD-E2C7B55B)` | `isError: false`, `status: "CANCELLED"` | **PASS** |
| Double cancel | User A `cancel_order(ORD-E2C7B55B)` again | `isError: true` | **PASS** |

---

## 4. Notable Findings

1. **Error detail masking:** MCP SDK v2.4.0 returns generic `"Error executing tool <name>"` (`isError: true`) when tool functions raise `ValueError(detail)`. Guardrails work reliably, though raising `ToolError` (or returning structured error detail) would help external AI assistants explain *why* a dish or order was blocked.
2. **Developer health URL bug:** Backend `GET /api/developer/health` falsely reports `mcp_server: "unreachable"` because `backend/app/main.py:444` runs `.replace("/mcp", "/health")` on `http://mcp_server:8001/mcp` → `http://health_server:8001/health`. Directly probing `http://mcp_server:8001/health` inside `aiopen2026-backend-1` returned `200 {"status":"ok","service":"twiggy-genie-mcp","tools":8}`.
3. **Architecture note:** `mcp_server/server.py` has zero direct database access and forwards the caller's Bearer JWT to `backend:8000`. Note that the in-app Genie agent (`backend/app/agent.py`) binds to `commerce.*` in-process rather than making loopback HTTP calls to `/mcp`.
