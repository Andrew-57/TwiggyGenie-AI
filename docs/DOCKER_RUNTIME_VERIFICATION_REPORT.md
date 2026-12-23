# Docker & Nginx Runtime Verification Report

**Date:** 2026-12-23  
**Docker Engine:** `29.7.2` (Docker Desktop Linux Engine)

## 1. Live Container Status (`docker compose ps`)
| Container | Image | Status | Exposed Ports |
|---|---|---|---|
| `aiopen2026-backend-1` | `aiopen2026-backend` | **Up (healthy)** | `8000/tcp` (internal only) |
| `aiopen2026-mcp_server-1` | `aiopen2026-mcp_server` | **Up (healthy)** | `8001/tcp` (internal only) |
| `aiopen2026-genie-1` | `aiopen2026-genie` | **Up (healthy)** | `3000/tcp` (internal only) |
| `aiopen2026-nginx-1` | `nginx:1.27-alpine` | **Up (healthy)** | `0.0.0.0:8080->80/tcp`, `0.0.0.0:8443->443/tcp` |

## 2. Hardening Applied
- Added Docker health checks to **all 4** services (`backend`, `mcp_server`, `genie`, `nginx`).
- Configured `genie/Dockerfile` with `ARG NEXT_PUBLIC_API_URL=` (same-origin relative `/api/*` via Nginx) and `ENV HOSTNAME=0.0.0.0`.
- Updated `nginx/nginx.conf`: `server_tokens off`, `Host $http_host` (fixes MCP `421`), `proxy_hide_header` (eliminates duplicate headers), `limit_req_zone` on `/api/auth/`, `proxy_buffering off` + `120s` read timeout on `/mcp`, `Permissions-Policy`, `X-Forwarded-*` headers on `/`.
- Verified only `nginx` publishes host ports; `backend`, `mcp_server`, and `genie` reside solely on bridge network `aiopen2026_internal`.

## 3. Verified Endpoints (`http://localhost:8080`)
- `GET http://localhost:8080/` → **`200 OK`** (Next.js standalone HTML)
- `GET http://localhost:8080/login` → **`200 OK`** (avg **8.8 ms**)
- `GET http://localhost:8080/health` → **`200 OK`** (`{"status":"ok","service":"twiggy-genie-backend"}`, avg **7.1 ms**)
- `POST http://localhost:8080/mcp`:
  - Missing / invalid / malformed / expired token → **`401 Unauthorized`**
  - Authorized real `streamable_http_client` → **8/8 tools passed**
- **Single Non-Duplicated Headers on `/health`:** `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy: strict-origin-when-cross-origin`, `permissions-policy: camera=(), microphone=(), geolocation=()`, `server: nginx`, `x-request-id: REQ-6f4ad027`.
- **Log Secret Scan:** **0 matches** for `sk-or-v1-`, `Bearer eyJ`, or `password_hash`.
