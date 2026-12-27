# Vercel Production Deployment Guide — Twiggy Genie

## Recommended Production Architecture

```text
Public Internet (HTTPS)
        │
        ▼
┌────────────────────────────┐
│  Vercel (genie/ Next.js)   │  ← Region: bom1 (Mumbai)
└────────────┬───────────────┘
             │ NEXT_PUBLIC_API_URL / NEXT_PUBLIC_MCP_URL
             ▼
┌────────────────────────────────────────────────────────┐
│  FastAPI Backend (backend/)  +  MCP Server (mcp_server/)│
│  Recommended: Managed ASGI host (Render / Railway /     │
│  Fly.io) OR Vercel Python Functions (stateless check)   │
└────────────────────────────┬───────────────────────────┘
                             │ DATABASE_URL (SSL + pooler)
                             ▼
┌────────────────────────────────────────────────────────┐
│  Managed PostgreSQL (Neon or Supabase)                 │
│  Persistent 120 restaurants, 3,000 dishes, users/orders│
└────────────────────────────────────────────────────────┘
```

### Component Compatibility Audit

| Component | Vercel Native? | Recommendation |
|---|---|---|
| `genie/` (Next.js 15) | **Yes** | Deploy on Vercel with Root Directory `genie`, region `bom1`. |
| `backend/` (FastAPI) | **Partial** | `backend/app/db.py` already supports PostgreSQL (`psycopg[binary]>=3.2.0`). Can run on Vercel Python Functions for stateless requests, **or** on a managed always-on container host (Render/Railway/Fly.io) for zero cold-start issues and larger dependency bundles (`langgraph`, `langchain-openai`, `mcp`). |
| `mcp_server/` (MCP SDK) | **Caution** | Uses Streamable HTTP (`MCPServer`). Verify stateless session handling before placing on serverless; an always-on managed container host is the safest option for 90-day MCP client reliability. |
| `twiggy.db` (SQLite) | **No** | **Do not** deploy SQLite as a writable file on Vercel. Migrate to managed PostgreSQL (Neon or Supabase) before production. |

## Vercel Frontend Setup

1. Import `https://github.com/Andrew-57/TwiggyGenie-AI.git` into Vercel.
2. Set **Root Directory** to `genie`.
3. `genie/vercel.json` configures `framework: nextjs`, `installCommand: npm ci`, `buildCommand: npm run build`, and `regions: ["bom1"]`.
4. Add Production environment variables (see `PRODUCTION_ENVIRONMENT_VARIABLES.md`).
5. Trigger the first deployment only after backend and PostgreSQL URLs are provisioned and verified.

## Existing Local Docker Stack

`docker-compose.yml` remains unchanged for local development and testing only. Do not rely on a local machine for the 90-day competition window.
