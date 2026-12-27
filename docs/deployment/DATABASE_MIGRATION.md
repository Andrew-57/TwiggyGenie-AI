# Database Migration Plan (SQLite → Managed PostgreSQL)

## Why Migration Is Required

Vercel Function filesystems are ephemeral. SQLite (`twiggy.db`) **cannot** be used as a writable production database on serverless infrastructure.

## Provider Comparison

| Provider | Pooling | Backups | Free Tier Notes | Fit |
|---|---|---|---|---|
| **Neon PostgreSQL** | Built-in PgBouncer | Point-in-time restore | Auto-suspends on idle (brief cold wake) | Best serverless companion for Vercel |
| **Supabase PostgreSQL** | Built-in Supavisor | Daily backups (plan-dependent) | Free projects may pause after inactivity | Great all-in-one Postgres + dashboard |

## Existing Readiness

- `backend/requirements.txt` already includes `psycopg[binary]>=3.2.0`.
- `backend/app/db.py` already branches on `settings.DATABASE_URL.startswith("sqlite")`, so PostgreSQL connections automatically skip SQLite-only PRAGMAs and use `pool_pre_ping=True`.

## Safe Migration Checklist (Run Only After Approval)

1. Keep `twiggy.db` untouched as a protected local backup.
2. Provision a managed PostgreSQL database (free tier or approved paid tier).
3. Set `DATABASE_URL=postgresql+psycopg://<user>:<pass>@<host>/<db>?sslmode=require`.
4. Verify schema creation on the empty PostgreSQL instance.
5. Copy data cleanly (users, profiles, password hashes, 120 restaurants, 3,000 dishes, carts, orders, order items, confirmation IDs).
6. Verify row counts match SQLite exactly (`120` restaurants, `3,000` dishes).
7. Smoke-test login, cart, `preview_order`, `place_order`, replay rejection, and `track_order`.
