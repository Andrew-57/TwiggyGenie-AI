# Monitoring & Alerts

Configure an external uptime monitor (e.g., UptimeRobot, Better Stack, or Checkly free tier) — **do not** add artificial keep-alive scripts.

## Endpoints to Monitor

| Target | URL | Expected Status |
|---|---|---|
| Frontend | `https://<your-vercel-app>/` | `200` |
| Backend Health | `https://<api-host>/health` | `200` |
| MCP Auth Gate | `https://<mcp-host>/mcp` (no token) | `401` |

## Alert Triggers

- Any endpoint down for 2 consecutive checks.
- Repeated HTTP `5xx` responses.
- Vercel build/deployment failure.
- Approaching database storage or Vercel usage quota.

Keep health endpoints free of secrets, database URLs, and internal diagnostics.
