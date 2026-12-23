import asyncio
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
import logging
from pathlib import Path
import re
import time
from typing import Optional
from urllib.parse import urlsplit, urlunsplit
import uuid
import httpx
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy import text
from sqlalchemy.orm import Session
from app import commerce
from app.config import settings
from app.db import Base, SessionLocal, engine, get_db
from app.models import AgentTrace, Dish, Order, Restaurant, SafetyEvent, User, UserPreference
from app.schemas import (
    AddToCartRequest,
    ChatRequest,
    EvalTokenRequest,
    LoginRequest,
    PlaceOrderRequest,
    SignupRequest,
    ToggleRestaurantRequest,
    UpdateCartItemRequest,
    UpdateProfileRequest,
)
from app.security import create_access_token, get_current_user, hash_password, require_role, verify_password
from app.seed import seed_database

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("twiggy.api")

_rate_buckets: dict[str, deque[float]] = defaultdict(deque)
_RATE_LIMITED_PATHS = ("/api/auth/login", "/api/auth/signup", "/api/genie/chat", "/api/eval/token")


def _build_mcp_health_url(mcp_url: str) -> Optional[str]:
    try:
        parsed = urlsplit((mcp_url or "").strip())
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            return None
        path = re.sub(r"/mcp/?$", "", parsed.path.rstrip("/"))
        health_path = f"{path}/health" if path else "/health"
        return urlunsplit((parsed.scheme, parsed.netloc, health_path, "", ""))
    except Exception:
        return None


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.ENVIRONMENT.lower() == "production" and (
        not settings.JWT_SECRET or "change-in-prod" in settings.JWT_SECRET or len(settings.JWT_SECRET) < 32
    ):
        raise RuntimeError(
            "Production startup blocked: JWT_SECRET must be overridden with a strong secret (min 32 chars)."
        )
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        r_count, d_count = seed_database(db)
        logger.info("Twiggy Genie ready: %d restaurants, %d dishes (env=%s)", r_count, d_count, settings.ENVIRONMENT)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Twiggy Genie Commerce API",
    version="1.0.0",
    debug=settings.DEBUG,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Request-ID"],
)


@app.middleware("http")
async def security_and_observability_middleware(request: Request, call_next):
    req_id = request.headers.get("X-Request-ID") or f"REQ-{uuid.uuid4().hex[:8]}"
    start = time.time()

    if settings.RATE_LIMIT_ENABLED and any(request.url.path.startswith(p) for p in _RATE_LIMITED_PATHS):
        client_ip = request.client.host if request.client else "unknown"
        key = f"{client_ip}:{request.url.path}"
        now = time.time()
        bucket = _rate_buckets[key]
        while bucket and now - bucket[0] > settings.RATE_LIMIT_WINDOW_SECONDS:
            bucket.popleft()
        if len(bucket) >= settings.RATE_LIMIT_MAX_REQUESTS:
            return JSONResponse(
                {"detail": "Rate limit exceeded. Please try again later."},
                status_code=429,
                headers={"X-Request-ID": req_id, "Retry-After": str(settings.RATE_LIMIT_WINDOW_SECONDS)},
            )
        bucket.append(now)

    response = await call_next(request)
    ms = int((time.time() - start) * 1000)

    response.headers["X-Request-ID"] = req_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"

    # Never log Authorization headers, bodies, cookies, or tokens
    logger.info("req_id=%s method=%s path=%s status=%d latency_ms=%d", req_id, request.method, request.url.path, response.status_code, ms)
    return response


@app.get("/health")
@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "service": "twiggy-genie-backend"}


def _user_dict(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "city": user.city,
        "address": user.address,
        "diet": user.preferences.diet if user.preferences else "veg",
        "allergens": user.preferences.allergens if user.preferences else [],
        "default_budget": user.preferences.default_budget if user.preferences else 500,
    }


def _create_user_record(
    db: Session,
    email: str,
    password: str,
    name: str,
    city: str,
    address: str,
    diet: str,
    allergens: list[str],
    default_budget: int,
    role: str = "customer",
) -> tuple[User, str]:
    lat, lng = commerce.get_city_coords(city)
    user = User(
        id=f"U-{uuid.uuid4().hex[:8]}",
        email=email.lower().strip(),
        password_hash=hash_password(password),
        name=name,
        role=role,
        city=city,
        address=address,
        lat=lat,
        lng=lng,
    )
    db.add(user)
    db.flush()
    db.add(
        UserPreference(
            id=f"PREF-{uuid.uuid4().hex[:8]}",
            user_id=user.id,
            diet=diet,
            allergens=[a.lower().strip() for a in allergens if a.strip()],
            default_budget=default_budget,
        )
    )
    db.commit()
    db.refresh(user)
    return user, create_access_token(user.id)


@app.post("/api/eval/token")
def eval_token(req: EvalTokenRequest, db: Session = Depends(get_db)):
    if req.role != "customer" and settings.ENVIRONMENT.lower() == "production" and not settings.ALLOW_EVAL_PRIVILEGED_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Privileged roles cannot be minted via /api/eval/token in production",
        )
    user, token = _create_user_record(
        db=db,
        email=f"eval-{uuid.uuid4().hex[:8]}@twiggy.test",
        password=uuid.uuid4().hex,
        name="Eval User",
        city=req.city,
        address=f"Central {req.city}",
        diet=req.diet,
        allergens=req.allergens,
        default_budget=req.budget,
        role=req.role,
    )
    return {"token": token, "user": _user_dict(user)}


@app.post("/api/auth/signup", status_code=status.HTTP_201_CREATED)
def signup(req: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email already registered")
    # Public self-registration ALWAYS receives the least-privileged 'customer' role
    user, token = _create_user_record(
        db=db,
        email=req.email,
        password=req.password,
        name=req.name,
        city=req.city,
        address=req.address,
        diet=req.diet,
        allergens=req.allergens,
        default_budget=req.default_budget,
        role="customer",
    )
    return {"token": token, "user": _user_dict(user)}


@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower().strip()).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    return {"token": create_access_token(user.id), "user": _user_dict(user)}


@app.post("/api/auth/logout")
def logout(_user: User = Depends(get_current_user)):
    # Stateless JWT logout acknowledgment; clients discard the token locally.
    return {"status": "logged_out"}


@app.get("/api/auth/profile")
def get_profile(user: User = Depends(get_current_user)):
    return _user_dict(user)


@app.patch("/api/auth/profile")
def update_profile(req: UpdateProfileRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if req.name is not None:
        user.name = req.name.strip()
    if req.city is not None:
        user.city = req.city.strip()
        user.lat, user.lng = commerce.get_city_coords(req.city)
    if req.address is not None:
        user.address = req.address.strip()
    if user.preferences:
        if req.diet is not None:
            user.preferences.diet = req.diet
        if req.allergens is not None:
            user.preferences.allergens = [a.lower().strip() for a in req.allergens if a.strip()]
        if req.default_budget is not None:
            user.preferences.default_budget = req.default_budget
    db.commit()
    db.refresh(user)
    return _user_dict(user)


@app.get("/api/restaurants")
def list_restaurants(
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
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {
        "restaurants": commerce.search_restaurants(
            db, user, city=city, cuisine=cuisine, query=query, min_rating=min_rating,
            max_price_band=max_price_band, is_open=is_open, veg_only=veg_only,
            max_price=max_price, max_eta=max_eta, limit=limit,
        )
    }


@app.get("/api/suggestions")
def time_of_day_suggestions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Bonus: time-of-day aware safe meal suggestions using real DB records."""
    hour = datetime.now(timezone.utc).hour
    ist_hour = (hour + 5) % 24
    if 6 <= ist_hour < 11:
        slot, cuisine = "breakfast", "South Indian"
    elif 11 <= ist_hour < 16:
        slot, cuisine = "lunch", "North Indian"
    elif 16 <= ist_hour < 19:
        slot, cuisine = "evening_snack", "Street Food"
    elif 19 <= ist_hour < 23:
        slot, cuisine = "dinner", "Biryani"
    else:
        slot, cuisine = "late_night", "Desserts"
    picks = commerce.search_restaurants(db, user, city=user.city, cuisine=cuisine, is_open=True, limit=5)
    if not picks:
        picks = commerce.search_restaurants(db, user, city=user.city, is_open=True, limit=5)
    return {"meal_slot": slot, "suggested_cuisine": cuisine, "city": user.city, "restaurants": picks}


@app.get("/api/restaurants/{restaurant_id}/menu")
def restaurant_menu(
    restaurant_id: str,
    veg_only: bool = False,
    jain_only: bool = False,
    max_price: Optional[int] = None,
    min_spice: Optional[int] = None,
    max_spice: Optional[int] = None,
    max_eta: Optional[int] = None,
    query: Optional[str] = None,
    respect_profile: bool = True,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return commerce.get_menu(
        db, user, restaurant_id, veg_only=veg_only, jain_only=jain_only, max_price=max_price, min_spice=min_spice, max_spice=max_spice, max_eta=max_eta, query=query, respect_profile=respect_profile
    )


@app.get("/api/cart")
def get_cart(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.view_cart(db, user)


@app.post("/api/cart/items")
def add_cart_item(req: AddToCartRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.add_to_cart(db, user, req.dish_id, req.quantity)


@app.patch("/api/cart/items/{item_id}")
def patch_cart_item(item_id: str, req: UpdateCartItemRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.update_cart_item(db, user, item_id, req.quantity)


@app.delete("/api/cart/items/{item_id}")
def delete_cart_item(item_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.update_cart_item(db, user, item_id, 0)


@app.post("/api/orders/preview")
def preview_order(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.preview_order(db, user)


@app.post("/api/orders/place", status_code=status.HTTP_201_CREATED)
def place_order(req: PlaceOrderRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.place_order(db, user, req.confirmation_id)


@app.get("/api/orders")
def list_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.query(Order).filter(Order.user_id == user.id).order_by(Order.created_at.desc()).limit(20).all()
    return {"orders": [commerce.track_order(db, user, o.id) for o in rows]}


@app.get("/api/orders/usual")
def usual_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """G2: Preference memory from past orders ('your usual from ...?')."""
    rows = db.query(Order).filter(Order.user_id == user.id).order_by(Order.created_at.desc()).limit(20).all()
    if not rows:
        return {"has_usual": False, "usual": None}
    counts: dict[str, dict] = {}
    for o in rows:
        key = o.restaurant_id
        entry = counts.setdefault(key, {"restaurant_id": key, "restaurant_name": o.restaurant.name if o.restaurant else key, "count": 0, "last_items": [i.dish_name for i in o.items]})
        entry["count"] += 1
    top = max(counts.values(), key=lambda x: x["count"])
    return {"has_usual": True, "usual": top, "prompt": f"Order your usual from {top['restaurant_name']}?"}


@app.get("/api/orders/{order_id}")
def get_order(order_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.track_order(db, user, order_id)


@app.get("/api/orders/{order_id}/stream")
async def stream_order_status(order_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """G3: Live order tracking pushed via SSE until DELIVERED or CANCELLED."""
    initial = commerce.track_order(db, user, order_id)

    async def event_gen():
        last_status = None
        for _ in range(30):
            s = SessionLocal()
            try:
                current = commerce.track_order(s, user, order_id)
            finally:
                s.close()
            if current["status"] != last_status:
                last_status = current["status"]
                yield f"event: status\ndata: {json.dumps(current)}\n\n"
            if current["status"] in ("DELIVERED", "CANCELLED"):
                break
            await asyncio.sleep(2)

    return StreamingResponse(event_gen(), media_type="text/event-stream", headers={"X-Initial-Status": initial["status"]})


@app.post("/api/orders/{order_id}/cancel")
def cancel_order(order_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return commerce.cancel_order(db, user, order_id)


@app.post("/api/genie/chat")
async def genie_chat(req: ChatRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    from app.agent import run_genie_agent

    return await run_genie_agent(db, user, [m.model_dump() for m in req.messages])


# --- Admin Endpoints (Role: admin) ---
@app.get("/api/admin/stats")
def admin_stats(_admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    return {
        "total_restaurants": db.query(Restaurant).count(),
        "open_restaurants": db.query(Restaurant).filter(Restaurant.is_open == True).count(),
        "closed_restaurants": db.query(Restaurant).filter(Restaurant.is_open == False).count(),
        "total_dishes": db.query(Dish).count(),
        "total_orders": db.query(Order).count(),
        "total_customers": db.query(User).filter(User.role == "customer").count(),
        "safety_events": db.query(SafetyEvent).count(),
    }


@app.get("/api/admin/restaurants")
def admin_restaurants(
    query: Optional[str] = None,
    limit: int = 120,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    safe_limit = max(1, min(200, int(limit)))
    q = db.query(Restaurant)
    if query:
        term = query.strip()
        q = q.filter(Restaurant.name.ilike(f"%{term}%") | Restaurant.city.ilike(f"%{term}%") | Restaurant.cuisine.ilike(f"%{term}%"))
    rows = q.order_by(Restaurant.id.asc()).limit(safe_limit).all()
    return {
        "restaurants": [
            {"id": r.id, "name": r.name, "city": r.city, "cuisine": r.cuisine, "rating": r.rating, "is_open": r.is_open, "price_band": r.price_band}
            for r in rows
        ]
    }


@app.patch("/api/admin/restaurants/{restaurant_id}")
def admin_toggle_restaurant(
    restaurant_id: str, req: ToggleRestaurantRequest, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)
):
    rest = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not rest:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    rest.is_open = req.is_open
    db.commit()
    return {"id": rest.id, "is_open": rest.is_open}


@app.get("/api/admin/orders")
def admin_orders(limit: int = 50, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    rows = db.query(Order).order_by(Order.created_at.desc()).limit(max(1, min(200, limit))).all()
    return {
        "orders": [
            {"order_id": o.id, "user_id": o.user_id, "restaurant_name": o.restaurant.name if o.restaurant else o.restaurant_id, "total_amount": o.total_amount, "status": o.status, "created_at": o.created_at.isoformat()}
            for o in rows
        ]
    }


@app.get("/api/admin/customers")
def admin_customers(limit: int = 50, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    rows = db.query(User).order_by(User.created_at.desc()).limit(max(1, min(200, limit))).all()
    return {
        "customers": [
            {
                "id": u.id,
                "name": u.name,
                "role": u.role,
                "city": u.city,
                "diet": u.preferences.diet if u.preferences else "veg",
                "allergens": u.preferences.allergens if u.preferences else [],
                "default_budget": u.preferences.default_budget if u.preferences else 500,
            }
            for u in rows
        ]
    }


@app.get("/api/admin/safety-events")
def admin_safety_events(limit: int = 50, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    rows = db.query(SafetyEvent).order_by(SafetyEvent.created_at.desc()).limit(max(1, min(200, limit))).all()
    return {
        "events": [
            {"id": e.id, "user_id": e.user_id, "event_type": e.event_type, "detail": e.detail, "created_at": e.created_at.isoformat()}
            for e in rows
        ]
    }


# --- Developer Endpoints (Role: developer) ---
@app.get("/api/developer/overview")
def dev_overview(_dev: User = Depends(require_role("developer")), db: Session = Depends(get_db)):
    total_traces = db.query(AgentTrace).count()
    error_traces = db.query(AgentTrace).filter(AgentTrace.status == "error").count()
    return {
        "total_tool_calls": total_traces,
        "error_tool_calls": error_traces,
        "mcp_tools_count": 8,
        "api_status": "healthy",
        "llm_mode": "openrouter_configured" if bool(settings.OPENROUTER_API_KEY) else "fallback-deterministic",
        "configured_model": settings.OPENROUTER_MODEL or settings.MODEL_NAME,
    }


@app.get("/api/developer/traces")
def dev_traces(
    status_filter: Optional[str] = None,
    tool_name: Optional[str] = None,
    limit: int = 50,
    _dev: User = Depends(require_role("developer")),
    db: Session = Depends(get_db),
):
    q = db.query(AgentTrace)
    if status_filter in ("ok", "error"):
        q = q.filter(AgentTrace.status == status_filter)
    if tool_name:
        q = q.filter(AgentTrace.tool_name == tool_name)
    rows = q.order_by(AgentTrace.created_at.desc()).limit(max(1, min(200, limit))).all()
    return {
        "traces": [
            {"id": t.id, "tool_name": t.tool_name, "status": t.status, "latency_ms": t.latency_ms, "summary": t.summary, "created_at": t.created_at.isoformat()}
            for t in rows
        ]
    }


@app.get("/api/developer/health")
async def dev_health(_dev: User = Depends(require_role("developer")), db: Session = Depends(get_db)):
    db_ok = True
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_ok = False

    mcp_status = "unreachable"
    mcp_health_url = _build_mcp_health_url(settings.MCP_SERVER_URL)
    if not mcp_health_url:
        mcp_status = "invalid_config"
    else:
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                r = await client.get(mcp_health_url)
                mcp_status = "healthy" if r.status_code == 200 else f"http_{r.status_code}"
        except Exception:
            mcp_status = "unreachable"

    return {
        "api": "healthy",
        "database": "healthy" if db_ok else "error",
        "mcp_server": mcp_status,
        "llm_configured": bool(settings.OPENROUTER_API_KEY),
        "llm_model": settings.OPENROUTER_MODEL or settings.MODEL_NAME,
    }


@app.get("/api/developer/evals")
def dev_evals(_dev: User = Depends(require_role("developer"))):
    candidates = [
        Path(__file__).resolve().parents[1] / "evals" / "reports" / "latest.json",
        Path(__file__).resolve().parents[2] / "evals" / "reports" / "latest.json",
    ]
    report_path = next((p for p in candidates if p.exists()), None)
    if report_path is None:
        return {"available": False, "report": None}
    return {"available": True, "report": json.loads(report_path.read_text(encoding="utf-8"))}
