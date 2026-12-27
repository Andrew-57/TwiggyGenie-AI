# Production Environment Variables

Never commit real secrets to GitHub or expose server-side keys via `NEXT_PUBLIC_*`.

## Frontend (`genie/` on Vercel)

| Variable | Required | Example / Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | `https://api.yourdomain.com` (no trailing slash, no `localhost`) |
| `NEXT_PUBLIC_MCP_URL` | Optional | `https://mcp.yourdomain.com/mcp` |

## Backend (`backend/`)

| Variable | Required | Notes |
|---|---|---|
| `ENVIRONMENT` | Yes | `production` |
| `DEBUG` | Yes | `false` |
| `DATABASE_URL` | Yes | Managed PostgreSQL pooled URL (`postgresql+psycopg://...`) |
| `JWT_SECRET` | Yes | Strong random 64+ char secret (never reuse dev default) |
| `JWT_ALGORITHM` | No | `HS256` (default) |
| `JWT_EXPIRE_MINUTES` | No | `10080` (7 days default) |
| `CORS_ORIGINS` | Yes | Exact Vercel production origin(s), comma-separated |
| `ALLOW_EVAL_PRIVILEGED_ROLES` | Yes | `false` in production |
| `RATE_LIMIT_ENABLED` | Yes | `true` |
| `RATE_LIMIT_MAX_REQUESTS` | No | `120` |
| `RATE_LIMIT_WINDOW_SECONDS` | No | `60` |
| `OPENROUTER_API_KEY` | Optional | Leave blank to run deterministic fallback safely |
| `OPENROUTER_MODEL` | No | `google/gemini-3.8-flash` |
| `OPENROUTER_BASE_URL` | No | `https://openrouter.ai/api/v1` |
| `OPENROUTER_TIMEOUT` | No | `60` |
| `MCP_SERVER_URL` | Yes | `https://mcp.yourdomain.com/mcp` |

## MCP Server (`mcp_server/`)

| Variable | Required | Notes |
|---|---|---|
| `COMMERCE_API_URL` | Yes | `https://api.yourdomain.com` |
| `MCP_ALLOWED_HOSTS` | Yes | Exact production hostname(s) of the MCP server |
| `MCP_ALLOWED_ORIGINS` | Yes | Exact allowed HTTPS origin(s) |
