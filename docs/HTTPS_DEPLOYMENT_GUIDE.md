# HTTPS & Reverse Proxy Deployment Guide

> **Important:** Local Docker verification ran over **HTTP (`http://localhost:8080`)**. Public **HTTPS/TLS is NOT active or tested** until a real domain and TLS certificates are provisioned with user approval.

## 1. Provided TLS Configuration Template
- Template: `nginx/nginx.tls.conf.template`
- Features:
  - Port `80` → `301` redirect to `https://$host$request_uri` (preserving `/.well-known/acme-challenge/` for Let's Encrypt).
  - TLS `1.2` and `1.3` only, HTTP/2 enabled, `server_tokens off`.
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.
  - Rate-limited `/api/auth/` (`5r/s`, burst `10`).
  - `/mcp` preserves `Authorization` header, `Host $http_host`, `proxy_buffering off`, `proxy_cache off`, and `120s` read timeout for Streamable HTTP.
  - `/` supports WebSocket upgrades and forwards `X-Forwarded-Proto https`.

## 2. Recommended Deployment Options
### Option A — Nginx + Let's Encrypt (Certbot)
1. Point DNS `A` record for `YOUR_DOMAIN` to the staging/production host.
2. Obtain certificates via Certbot (`certonly --webroot`).
3. Replace `YOUR_DOMAIN` in `nginx/nginx.tls.conf.template`, mount it as `/etc/nginx/conf.d/default.conf:ro`, and mount `/etc/letsencrypt:ro`.
4. Update `.env` from `.env.production.example`:
   - `ENVIRONMENT=production`
   - `JWT_SECRET=<python -c "import secrets; print(secrets.token_urlsafe(48))">`
   - `CORS_ORIGINS=https://YOUR_DOMAIN`
   - `ALLOW_EVAL_PRIVILEGED_ROLES=false`
   - `MCP_ALLOWED_HOSTS=YOUR_DOMAIN,YOUR_DOMAIN:443,mcp_server:*,nginx:*`
   - `MCP_ALLOWED_ORIGINS=https://YOUR_DOMAIN`
   - `NEXT_PUBLIC_API_URL=`
5. Start with `docker compose up -d --build` and verify `https://YOUR_DOMAIN/health` and `https://YOUR_DOMAIN/mcp` (expect `401` unauthenticated).
6. Schedule `certbot renew` + `nginx -s reload` via cron/systemd timer.

### Option B — Caddy (Automatic HTTPS)
Reverse-proxy `YOUR_DOMAIN` directly to `nginx` (or internal `genie:3000`, `backend:8000`, `mcp_server:8001`); Caddy manages Let's Encrypt issuance and renewal automatically.

### Option C — Cloud Load Balancer (AWS ALB / GCP Cloud LB / Cloudflare)
Terminate TLS at the load balancer, forward `X-Forwarded-Proto: https` and `Authorization` untouched, and keep host firewall restricted to load balancer traffic only.

## 3. Hard Requirement
**Never** expose `/mcp` publicly without HTTPS **and** Bearer authentication.
