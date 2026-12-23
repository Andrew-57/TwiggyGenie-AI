# Frontend Implementation Audit

## 1. Existing Repository State
- **Stitch HTML Screens (18 files)** + `twiggy_genie_design_system.md` are present in the root directory.
- **Dataset**: `1797832421911-twiggy_genie_v1.zip` extracted to `dataset/twiggy_genie_v1/` (120 restaurants, 3,000 dishes, 40 intents).
- **Backend / Frontend**: No `backend/`, `mcp_server/`, or `genie/` Next.js app exists yet in this clean workspace.

## 2. Target Architecture
- **Frontend**: Next.js (App Router) + TypeScript + Tailwind CSS (`genie/`), implementing the mandatory colour system:
  - Forest Green: `#176B5B` (primary actions)
  - Saffron: `#F4A340` (secondary highlights)
  - Warm Cream: `#FFF9F1` (page backgrounds)
  - Charcoal: `#252A2B` (headings & primary text)
  - Soft Sage: `#E5EFEA` (subtle containers)
  - Tomato Coral: `#E36D50` (promotional highlights)
  - White: `#FFFFFF` (cards & surfaces)
- **Backend**: FastAPI + SQLAlchemy + SQLite/PostgreSQL (`backend/`), with JWT auth, role-based access (`customer`, `admin`, `developer`), Commerce API, Admin API, Developer/Telemetry API, and LangGraph + OpenRouter Genie Agent.
- **MCP Server**: Official Python MCP SDK (`FastMCP` Streamable HTTP) at `/mcp` (`mcp_server/`).
