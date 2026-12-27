# 90-Day Uptime & Operations Plan

## Principles

- No dependence on local laptops or local Docker containers.
- No fake keep-alive traffic or artificial pinging.
- Real managed infrastructure with HTTPS, persistent PostgreSQL, and graceful degradation.

## Failure-Resilience Matrix

| Dependency Down | Expected Behaviour |
|---|---|
| OpenRouter API | Automatic deterministic fallback (`40/40` evals, `0` violations) |
| Open-Meteo Weather | Unavailable status shown; food discovery continues |
| Browser Geolocation Denied | Manual city/area selector remains available |
| External DB Outage | Controlled 5xx error; never falsely confirms an order |
| Bad Frontend Deploy | Instant Vercel rollback to previous known-good deployment |

## 90-Day Review Cadence

- **Daily (automated):** External uptime checks on `/`, `/health`, and `/mcp` (expects `401` when unauthenticated).
- **Weekly:** Check Vercel bandwidth/invocations, Postgres storage/connections, and error logs.
- **Monthly:** Verify backup restore capability on a disposable test database and confirm free-tier/billing headroom.
