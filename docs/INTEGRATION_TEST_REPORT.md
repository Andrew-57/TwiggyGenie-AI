# Integration Test Report

| Component | Test Performed | Actual Result | Status | Verification Scope |
| :--- | :--- | :--- | :--- | :--- |
| FastAPI Backend (`:8000`) | `GET /health` | `200 OK` (`{"status":"ok"}`) | PASS | Verified locally |
| Next.js Frontend (`:3000`) | `GET /login` + `next build` (12 routes) | `200 OK`, 12/12 routes compiled | PASS | Verified locally |
| MCP Server (`:8001/mcp`) | Real `streamable_http_client` + `ClientSession` | 8/8 tools discovered & executed | PASS | Verified locally |
| OpenRouter LLM (`google/gemini-2.5-flash`) | Check `.env` & `OPENROUTER_API_KEY` | `.env` absent; deterministic fallback active | BLOCKED | Blocked by missing credentials |
