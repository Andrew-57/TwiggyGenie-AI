# Deployment Readiness

- **Local Services Running**:
  - FastAPI Backend: `http://localhost:8000`
  - MCP Server (Streamable HTTP): `http://localhost:8001/mcp`
  - Next.js Frontend: `http://localhost:3000`
- **Pending External Configuration**:
  - Set `OPENROUTER_API_KEY` in `.env` to enable live `google/gemini-2.5-flash` tool calling.
  - Deploy behind HTTPS reverse proxy for public MCP & web access.
