# Production Rollback Guide

## Frontend (Vercel)

1. Open the Vercel project → **Deployments**.
2. Locate the last known-good production deployment.
3. Click **⋮ → Instant Rollback** (does not touch the database).

## Backend / MCP Server

1. Roll back to the previous healthy container/deployment revision in your host dashboard.
2. Verify `/health` returns `200` and unauthenticated `/mcp` returns `401`.
3. Verify login, restaurant search, and cart still work against PostgreSQL.

## Database Rollback

Vercel deployment rollbacks do **not** revert database changes. Restore from your PostgreSQL provider's backup/PITR snapshot into a new database instance, verify record counts, then switch `DATABASE_URL` once validated.
