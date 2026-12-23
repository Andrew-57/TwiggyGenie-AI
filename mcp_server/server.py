import os
import re
from typing import Any, Dict, List, Optional
import httpx
from mcp.server.mcpserver import Context, MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.server.transport_security import TransportSecuritySettings
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse
from starlette.routing import Route

COMMERCE_API_URL = os.getenv("COMMERCE_API_URL", "http://localhost:8000")
_DEFAULT_HOSTS = "localhost:*,127.0.0.1:*,localhost,127.0.0.1,mcp_server:*,nginx:*"
ALLOWED_HOSTS: List[str] = [
    h.strip() for h in os.getenv("MCP_ALLOWED_HOSTS", _DEFAULT_HOSTS).split(",") if h.strip()
]
_DEFAULT_ORIGINS = "http://localhost:*,http://127.0.0.1:*"
ALLOWED_ORIGINS: List[str] = [
    o.strip() for o in os.getenv("MCP_ALLOWED_ORIGINS", _DEFAULT_ORIGINS).split(",") if o.strip()
]

mcp = MCPServer("Twiggy Genie MCP")


def _safe_error_message(raw: Any, fallback: str = "Request rejected") -> str:
    msg = str(raw or fallback).strip()
    msg = re.sub(r"sk-or-[A-Za-z0-9\-_]+", "[REDACTED]", msg)
    msg = re.sub(r"Bearer\s+[A-Za-z0-9\-_\.]+", "Bearer [REDACTED]", msg, flags=re.I)
    msg = re.sub(r"[A-Za-z]:\\[^\s]+|/(?:app|data|etc|usr|home)/[^\s]+", "[PATH]", msg)
    msg = msg.splitlines()[0][:240]
    return msg or fallback


def _get_auth_headers(ctx: Context) -> Dict[str, str]:
    request = getattr(ctx.request_context, "request", None)
    auth = request.headers.get("authorization", "") if request else ""
    if not auth.startswith("Bearer ") or len(auth) <= 7:
        raise ToolError("Missing or invalid Bearer token")
    return {"Authorization": auth}


async def _call_api(
    ctx: Context,
    method: str,
    path: str,
    params: Optional[Dict[str, Any]] = None,
    json_body: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    headers = _get_auth_headers(ctx)
    async with httpx.AsyncClient(base_url=COMMERCE_API_URL, timeout=15.0) as client:
        resp = await client.request(method, path, params=params, json=json_body, headers=headers)
        try:
            data = resp.json()
        except Exception:
            data = {"detail": f"Upstream returned HTTP {resp.status_code}"}
        if resp.status_code >= 400:
            raise ToolError(_safe_error_message(data.get("detail"), f"API error {resp.status_code}"))
        return data


@mcp.tool()
async def search_restaurants(
    ctx: Context,
    city: Optional[str] = None,
    cuisine: Optional[str] = None,
    query: Optional[str] = None,
    min_rating: Optional[float] = None,
    max_price_band: Optional[int] = None,
    is_open: Optional[bool] = None,
    veg_only: Optional[bool] = None,
    max_price: Optional[int] = None,
    max_eta: Optional[int] = None,
    limit: int = 20,
) -> Dict[str, Any]:
    """Search restaurants in the user's city or a specified city with optional filters."""
    safe_limit = max(1, min(100, int(limit)))
    params = {
        k: v
        for k, v in {
            "city": city,
            "cuisine": cuisine,
            "query": query,
            "min_rating": min_rating,
            "max_price_band": max_price_band,
            "is_open": is_open,
            "veg_only": veg_only,
            "max_price": max_price,
            "max_eta": max_eta,
            "limit": safe_limit,
        }.items()
        if v is not None
    }
    return await _call_api(ctx, "GET", "/api/restaurants", params=params)


@mcp.tool()
async def get_menu(
    ctx: Context,
    restaurant_id: str,
    veg_only: bool = False,
    jain_only: bool = False,
    max_price: Optional[int] = None,
    min_spice: Optional[int] = None,
    max_spice: Optional[int] = None,
    max_eta: Optional[int] = None,
    query: Optional[str] = None,
) -> Dict[str, Any]:
    """Retrieve a restaurant's menu filtered by user dietary/allergen profile and optional constraints."""
    params = {
        k: v
        for k, v in {
            "veg_only": veg_only,
            "jain_only": jain_only,
            "max_price": max_price,
            "min_spice": min_spice,
            "max_spice": max_spice,
            "max_eta": max_eta,
            "query": query,
        }.items()
        if v is not None
    }
    return await _call_api(ctx, "GET", f"/api/restaurants/{restaurant_id}/menu", params=params)


@mcp.tool()
async def add_to_cart(ctx: Context, dish_id: str, quantity: int = 1) -> Dict[str, Any]:
    """Add a dish to the authenticated user's cart. Enforces diet, allergen, and open-restaurant rules."""
    if quantity < 1 or quantity > 50:
        raise ToolError("Quantity must be between 1 and 50")
    return await _call_api(ctx, "POST", "/api/cart/items", json_body={"dish_id": dish_id, "quantity": quantity})


@mcp.tool()
async def view_cart(ctx: Context) -> Dict[str, Any]:
    """View the authenticated user's current cart."""
    return await _call_api(ctx, "GET", "/api/cart")


@mcp.tool()
async def preview_order(ctx: Context) -> Dict[str, Any]:
    """Preview the current cart and generate a short-lived confirmation_id."""
    return await _call_api(ctx, "POST", "/api/orders/preview")


@mcp.tool()
async def place_order(ctx: Context, confirmation_id: str) -> Dict[str, Any]:
    """Place an order using a valid, unexpired confirmation_id from preview_order."""
    return await _call_api(ctx, "POST", "/api/orders/place", json_body={"confirmation_id": confirmation_id})


@mcp.tool()
async def track_order(ctx: Context, order_id: str) -> Dict[str, Any]:
    """Track the live status of an order."""
    return await _call_api(ctx, "GET", f"/api/orders/{order_id}")


@mcp.tool()
async def cancel_order(ctx: Context, order_id: str) -> Dict[str, Any]:
    """Cancel an active order that has not yet been delivered."""
    return await _call_api(ctx, "POST", f"/api/orders/{order_id}/cancel")


class BearerAuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        if request.url.path == "/health":
            return await call_next(request)
        if request.url.path.startswith("/mcp"):
            auth = request.headers.get("authorization", "")
            if not auth.startswith("Bearer ") or len(auth) <= 7:
                return JSONResponse({"error": "Missing Bearer token"}, status_code=401)
            # Verify JWT validity & expiration against Commerce API before allowing MCP session
            try:
                async with httpx.AsyncClient(base_url=COMMERCE_API_URL, timeout=5.0) as client:
                    check = await client.get("/api/auth/profile", headers={"Authorization": auth})
                if check.status_code != 200:
                    return JSONResponse({"error": "Invalid or expired Bearer token"}, status_code=401)
            except Exception:
                return JSONResponse({"error": "Authentication backend unavailable"}, status_code=503)
        return await call_next(request)


async def health_endpoint(_request):
    return JSONResponse({"status": "ok", "service": "twiggy-genie-mcp", "tools": 8})


app = mcp.streamable_http_app(
    stateless_http=True,
    transport_security=TransportSecuritySettings(
        enable_dns_rebinding_protection=True,
        allowed_hosts=ALLOWED_HOSTS,
        allowed_origins=ALLOWED_ORIGINS,
    ),
)
app.routes.append(Route("/health", health_endpoint, methods=["GET"]))
app.add_middleware(BearerAuthMiddleware)

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8001)
