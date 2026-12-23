# Production Deployment Guide

## Prerequisites
- Docker Engine + Docker Compose v2.
- Domain name with DNS A/AAAA pointing to your host (for public HTTPS).
- Valid Let's Encrypt certificates mounted at `/etc/letsencrypt/live/YOUR_DOMAIN/`.

## 1. Environment Configuration
```bash
cp .env.production.example .env
# Generate a strong JWT secret (min 32 chars; docker-compose fails fast if unset):
python -c "import secrets; print(secrets.token_urlsafe(48))"
```
Set in `.env`:
- `ENVIRONMENT=production`
- `ALLOW_EVAL_PRIVILEGED_ROLES=false` *(blocks non-customer `/api/eval/token` minting while keeping the required customer test contract returning `200`)*
- `JWT_SECRET=<generated-secret>`
- `CORS_ORIGINS=https://your-domain.example.com`
- `MCP_ALLOWED_HOSTS=your-domain.example.com,your-domain.example.com:443,localhost:*,127.0.0.1:*,mcp_server:*,nginx:*`
- `MCP_ALLOWED_ORIGINS=https://your-domain.example.com`
- `OPENROUTER_API_KEY=<funded-key>` *(optional — deterministic fallback works without it)*

## 2. Generate Eval Snapshot & Build Stack
```bash
python evals/run_evals.py          # creates evals/reports/latest.json (mounted :ro)
docker compose config --quiet
docker compose up -d --build
docker compose ps
```
> **Volume ownership note:** `backend` runs as non-root `uid=10001`. Fresh named volumes created by Docker inherit `/data` ownership (`10001:10001`) from `backend/Dockerfile`. If migrating an older root-owned volume, run `chown -R 10001:10001 /data` once before restarting.

## 3. Enabling Public HTTPS (Manual Approval Required)
1. Copy `nginx/nginx.tls.conf.template` to a TLS-enabled config replacing `YOUR_DOMAIN`.
2. Mount the config and Let's Encrypt cert directory read-only into `nginx` in `docker-compose.yml`.
3. Note `nginx.tls.conf.template` includes `proxy_hide_header` (avoiding duplicate headers), `Strict-Transport-Security`, SSE `proxy_buffering off` for `/api/orders/.+/stream`, and streaming `proxy_buffering off` for `/mcp`.
4. Verify `curl -I https://your-domain.example.com/health` and `curl -X POST https://your-domain.example.com/mcp` (`401`).

## 4. Scaling Note
Single-worker FastAPI + SQLite WAL + in-memory rate limiter is suitable for small-to-medium single-node staging. For multi-worker horizontal scaling, migrate `DATABASE_URL` to PostgreSQL and rate limiting to Redis.
