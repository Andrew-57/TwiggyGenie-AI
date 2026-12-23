# MCP Acceptance Test Report (Post-Finalization)

**Updated:** 2026-12-23  
**Endpoint:** `http://localhost:8080/mcp` (Streamable HTTP via Nginx → `mcp_server:8001` non-root `uid=10001` → `backend:8000` non-root `uid=10001`)  
**SDK:** Official Python MCP SDK v2.4.0 (`MCPServer`, `stateless_http=True`, `ToolError`)

## 1. Authentication Negative Checks
| Check | HTTP Status | Result |
|---|---:|---|
| Missing `Authorization` header | `401` | **PASS** |
| Malformed header (`Token abc`) | `401` | **PASS** |
| Invalid JWT (`Bearer bogus.invalid.token`) | `401` | **PASS** |
| Expired JWT (verified in baseline audit) | `401` | **PASS** |

## 2. Tools & Parity (`8/8` discovered, all have `input_schema` & `output_schema`)
`search_restaurants` now exposes **all 10 arguments**: `city`, `cuisine`, `is_open`, `limit`, `max_eta`, `max_price`, `max_price_band`, `min_rating`, `query`, `veg_only`.  
Live parity query (`Bengaluru`, `veg_only=true`, `max_price=300`, `max_eta=35`, `is_open=true`, `limit=10`) → `isError: false`, `count: 10`.

## 3. Sanitized `ToolError` Guardrail Messages (Verified Live)
| Case | Actual Returned Text (`isError: true`) | Result |
|---|---|---|
| Veg user adds non-veg dish | `Diet guardrail: 'Chettinad Chicken (Special)' (nonveg) violates your veg diet.` | **PASS** |
| Peanut-allergic user adds peanut dish | `Allergen guardrail: 'Lemon Rice (Special)' contains peanut.` | **PASS** |
| Closed restaurant `R013` | `Restaurant Spice Junction 13 is closed and cannot take orders.` | **PASS** |
| Invalid quantity `0` | `Quantity must be between 1 and 50` | **PASS** |
| Invalid confirmation ID | `Invalid confirmation_id` | **PASS** |
| Replayed confirmation ID | `Confirmation already used` | **PASS** |

## 4. End-to-End Lifecycle & Cross-User Isolation
- Order `ORD-3C36C948` added → previewed → placed (`PLACED`) → replay rejected → cancelled (`CANCELLED`).
- All 6 cities (`20` each), modified-cart invalidation, cross-user cart isolation, cross-user confirmation/track/cancel rejection, and double-cancel blocking verified **PASS** via `http://localhost:8080/mcp`.
- Zero stack traces, SQL queries, file paths, or secrets exposed in any MCP error.
