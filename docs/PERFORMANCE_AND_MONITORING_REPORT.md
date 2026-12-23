# Performance & Monitoring Report

**Measurement Date:** 2026-12-23  
**Environment:** Local Docker Desktop (`29.7.2`) on Windows, 4 containers behind Nginx `:8080`, SQLite WAL mode (`/data/twiggy.db`)

## 1. Measured HTTP Latencies Through Nginx (`n=5` samples each)
| Endpoint | Average (ms) | Min (ms) | Max (ms) | Samples (ms) |
|---|---|---|---|---|
| `GET /health` | **7.1** | 5.9 | 8.1 | `[7.6, 5.9, 6.0, 8.1, 8.0]` |
| `GET /login` | **8.8** | 7.2 | 10.1 | `[10.0, 8.9, 7.6, 10.1, 7.2]` |
| `GET /api/cart` | **10.5** | 8.0 | 13.1 | `[13.1, 9.5, 8.0, 9.4, 12.3]` |
| `GET /api/restaurants` (`limit=20`) | **10.6** | 9.3 | 14.1 | `[10.4, 9.6, 14.1, 9.7, 9.3]` |
| `GET /api/orders` | **12.1** | 10.4 | 14.5 | `[10.6, 11.9, 14.5, 10.4, 13.2]` |
| `GET /api/restaurants/R001/menu` | **12.8** | 11.3 | 16.2 | `[16.2, 11.7, 12.5, 12.2, 11.3]` |

## 2. Measured MCP Tool Latencies Through Nginx (`/mcp`)
| Operation | Latency (ms) | Notes |
|---|---|---|
| `list_tools` | **81.2** | All 8 tools + input schemas |
| `search_restaurants` | **1090.1** | First cold HTTP/auth roundtrip |
| `get_menu` | **74.9** | Includes auth check + backend query |
| `add_to_cart` | **115.6** | Includes safety guardrails + DB write |
| `view_cart` | **55.3** | — |
| `preview_order` | **75.0** | Includes SHA-256 fingerprint + DB write |
| `place_order` | **129.1** | Full safety/price revalidation + order TX |
| `track_order` | **56.0** | — |
| `cancel_order` | **144.5** | Status transition + `OrderEvent` write |

## 3. Container Resource Usage (`docker stats --no-stream`)
| Container | CPU % | Memory Usage | Network I/O |
|---|---|---|---|
| `aiopen2026-backend-1` | 0.35% | **62.97 MiB** / 7.603 GiB | 7.91 kB / 8.71 kB |
| `aiopen2026-mcp_server-1` | 0.37% | **68.03 MiB** / 7.603 GiB | 70 kB / 74.9 kB |
| `aiopen2026-genie-1` | 77.59% (startup burst) | **42.03 MiB** / 7.603 GiB | 872 B / 126 B |
| `aiopen2026-nginx-1` | 0.00% | **10.96 MiB** / 7.603 GiB | 974 kB / 1.07 MB |

## 4. Observability Implemented
- **Request Correlation:** `X-Request-ID` generated/forwarded on every FastAPI request.
- **Structured Request Logs:** `req_id`, `method`, `path`, `status`, `latency_ms` (zero Authorization headers, bodies, or tokens logged).
- **Agent Traces (`AgentTrace` table):** Records tool name, status, latency, and sanitized summary (redacts `sk-or-*`, `Bearer *`, and emails) visible in `/developer`.
- **Safety Events (`SafetyEvent` table):** Logs `diet_block`, `allergen_block`, `closed_restaurant`, `invalid_confirmation`, `reused_confirmation`, `expired_confirmation`, `modified_cart_confirmation`, and `unauthorized_order_access` visible in `/admin`.
- **Health Checks:** Live checks on `/health`, MCP `/health`, and `/api/developer/health` (DB `SELECT 1`, MCP reachability, LLM key flag).

## 5. Known Optimization Notes
- `mcp_server/Dockerfile` currently installs full `backend/requirements.txt` (includes `langgraph`/`sqlalchemy`); splitting a minimal `mcp_server/requirements.txt` would shrink the image.
- `BearerAuthMiddleware` performs an HTTP check to `backend:/api/auth/profile` per `/mcp` request (~5–10 ms overhead); acceptable for staging, could later verify JWT signature locally with shared secret if throughput demands.
- `list_orders` queries `track_order` per order (small N+1 capped at 20 orders); add `joinedload` if history limit grows.
