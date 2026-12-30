import asyncio
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
import logging
import time
from typing import Optional
import uuid
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy import text
from sqlalchemy.orm import Session, joinedload, selectinload
from app import commerce, realtime
from app.media import get_dish_image_url, get_restaurant_image_url
from app.config import settings
from app.db import Base, SessionLocal, engine, get_db
from app.models import Dish, Order, Restaurant, SafetyEvent, User, UserPreference
from app.schemas import (
    AddToCartRequest,
    ChangePasswordRequest,
    ChatRequest,
    EvalTokenRequest,
    LoginRequest,
    PlaceOrderRequest,
    SignupRequest,
    ToggleRestaurantRequest,
    UpdateCartItemRequest,
    UpdateDishRequest,
    UpdateProfileRequest,
)
from app.security import create_access_token, get_current_user, hash_password, require_role, verify_password
from app.seed import seed_database

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("twiggy.api")

_rate_buckets: dict[str, deque[float]] = defaultdict(deque)
_RATE_LIMITED_PATHS = ("/api/auth/login", "/api/auth/signup", "/api/genie/chat", "/api/eval/token")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.ENVIRONMENT.lower() == "production" and (
        not settings.JWT_SECRET or "change-in-prod" in settings.JWT_SECRET or len(settings.JWT_SECRET) < 32
    ):
        raise RuntimeError(
            "Production startup blocked: JWT_SECRET must be overridden with a strong secret (min 32 chars)."
        )
    db = SessionLocal()
    try:
        # Fast path: skip DDL create_all + count checks when schema & seed data already exist.
        already_ready = False
        try:
            already_ready = db.execute(text("SELECT 1 FROM restaurants LIMIT 1")).first() is not None
        except Exception:
            db.rollback()
        if not already_ready:
            Base.metadata.create_all(bind=engine)
            r_count, d_count = seed_database(db)
            logger.info("Twiggy Genie initialized: %d restaurants, %d dishes (env=%s)", r_count, d_count, settings.ENVIRONMENT)
        else:
            logger.info("Twiggy Genie ready (fast boot, env=%s)", settings.ENVIRONMENT)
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
    jain_only: Optional[bool] = None,
    max_price: Optional[int] = None,
    max_eta: Optional[int] = None,
    sort: Optional[str] = None,
    limit: int = 20,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return {
        "restaurants": commerce.search_restaurants(
            db, user, city=city, cuisine=cuisine, query=query, min_rating=min_rating,
            max_price_band=max_price_band, is_open=is_open, veg_only=veg_only,
            jain_only=jain_only, max_price=max_price, max_eta=max_eta, sort=sort, limit=limit,
        )
    }


@app.get("/api/dishes/featured")
def featured_dishes(
    max_price: Optional[int] = None,
    min_price: Optional[int] = None,
    cuisine: Optional[str] = None,
    veg_only: bool = False,
    jain_only: bool = False,
    limit: int = 8,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Profile-safe featured dishes from open restaurants in the user's city."""
    safe_limit = max(1, min(24, int(limit)))
    diet = user.preferences.diet if user.preferences else "veg"
    allergens = user.preferences.allergens if user.preferences else []
    rests = (
        db.query(Restaurant)
        .options(selectinload(Restaurant.dishes))
        .filter(Restaurant.city.ilike(user.city), Restaurant.is_open == True)
        .order_by(Restaurant.rating.desc())
        .all()
    )
    if cuisine:
        rests = [r for r in rests if cuisine.strip().lower() in r.cuisine.lower()]

    picks = []
    seen_bases: set[str] = set()
    for r in rests:
        travel = commerce.estimate_travel_minutes(user.lat, user.lng, r.lat, r.lng)
        for d in sorted(r.dishes, key=lambda x: x.rating, reverse=True):
            if not commerce.is_dish_allowed_for_diet(d, diet):
                continue
            if commerce.get_allergen_conflicts(d, allergens):
                continue
            if veg_only and d.veg_type != "veg":
                continue
            if jain_only and not (d.veg_type == "veg" and bool(d.jain_friendly)):
                continue
            if max_price is not None and d.price > max_price:
                continue
            if min_price is not None and d.price < min_price:
                continue
            base = d.name.split(" (")[0].strip().lower()
            if base in seen_bases:
                continue
            seen_bases.add(base)
            picks.append(
                {
                    "id": d.id,
                    "restaurant_id": r.id,
                    "restaurant_name": r.name,
                    "cuisine": r.cuisine,
                    "name": d.name,
                    "veg_type": d.veg_type,
                    "jain_friendly": d.jain_friendly,
                    "spice_level": d.spice_level,
                    "allergens": d.allergens or [],
                    "price": d.price,
                    "prep_minutes": d.prep_minutes,
                    "eta_minutes": d.prep_minutes + travel,
                    "rating": d.rating,
                    "image_url": get_dish_image_url(d.name, r.cuisine),
                }
            )
            if len(picks) >= safe_limit:
                return {"dishes": picks}
            break
    return {"dishes": picks}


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
    return {"orders": commerce.list_orders(db, user, limit=20)}


@app.get("/api/orders/usual")
def usual_orders(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """G2: Preference memory from past orders ('your usual from ...?')."""
    rows = (
        db.query(Order)
        .options(joinedload(Order.restaurant), selectinload(Order.items))
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .limit(20)
        .all()
    )
    if not rows:
        return {"has_usual": False, "usual": None}
    counts: dict[str, dict] = {}
    for o in rows:
        key = o.restaurant_id
        entry = counts.setdefault(key, {"restaurant_id": key, "restaurant_name": o.restaurant.name if o.restaurant else key, "restaurant_image_url": get_restaurant_image_url(o.restaurant.cuisine, o.restaurant.id) if o.restaurant else "/images/indian-feast.jpg", "count": 0, "last_items": [i.dish_name for i in o.items]})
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
            {"id": r.id, "name": r.name, "city": r.city, "cuisine": r.cuisine, "rating": r.rating, "is_open": r.is_open, "price_band": r.price_band, "image_url": get_restaurant_image_url(r.cuisine, r.id)}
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


@app.get("/api/admin/dishes")
def admin_dishes(
    query: Optional[str] = None,
    restaurant_id: Optional[str] = None,
    city: Optional[str] = None,
    veg_type: Optional[str] = None,
    jain_only: bool = False,
    max_price: Optional[int] = None,
    limit: int = 40,
    offset: int = 0,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    safe_limit = max(1, min(100, int(limit)))
    safe_offset = max(0, int(offset))
    q = db.query(Dish, Restaurant).join(Restaurant, Dish.restaurant_id == Restaurant.id)
    if query:
        term = query.strip()
        q = q.filter(Dish.name.ilike(f"%{term}%") | Dish.id.ilike(f"%{term}%") | Restaurant.name.ilike(f"%{term}%"))
    if restaurant_id:
        q = q.filter(Dish.restaurant_id == restaurant_id.strip())
    if city:
        q = q.filter(Restaurant.city.ilike(city.strip()))
    if veg_type:
        q = q.filter(Dish.veg_type == veg_type.strip().lower())
    if jain_only:
        q = q.filter(Dish.veg_type == "veg", Dish.jain_friendly == True)
    if max_price is not None:
        q = q.filter(Dish.price <= max_price)
    total = q.count()
    rows = q.order_by(Dish.id.asc()).offset(safe_offset).limit(safe_limit).all()
    return {
        "total": total,
        "dishes": [
            {
                "id": d.id,
                "restaurant_id": r.id,
                "restaurant_name": r.name,
                "city": r.city,
                "cuisine": r.cuisine,
                "is_open": r.is_open,
                "name": d.name,
                "veg_type": d.veg_type,
                "jain_friendly": d.jain_friendly,
                "spice_level": d.spice_level,
                "allergens": d.allergens or [],
                "price": d.price,
                "prep_minutes": d.prep_minutes,
                "rating": d.rating,
                "image_url": get_dish_image_url(d.name, r.cuisine),
            }
            for d, r in rows
        ],
    }


@app.patch("/api/admin/dishes/{dish_id}")
def admin_update_dish(
    dish_id: str,
    req: UpdateDishRequest,
    _admin: User = Depends(require_role("admin")),
    db: Session = Depends(get_db),
):
    dish = db.query(Dish).filter(Dish.id == dish_id).first()
    if not dish:
        raise HTTPException(status_code=404, detail="Dish not found")
    if req.name is not None:
        dish.name = req.name.strip()
    if req.price is not None:
        dish.price = req.price
    if req.spice_level is not None:
        dish.spice_level = req.spice_level
    if req.jain_friendly is not None:
        dish.jain_friendly = req.jain_friendly if dish.veg_type == "veg" else False
    if req.prep_minutes is not None:
        dish.prep_minutes = req.prep_minutes
    db.commit()
    db.refresh(dish)
    rest = db.query(Restaurant).filter(Restaurant.id == dish.restaurant_id).first()
    return {
        "id": dish.id,
        "restaurant_id": dish.restaurant_id,
        "name": dish.name,
        "price": dish.price,
        "spice_level": dish.spice_level,
        "jain_friendly": dish.jain_friendly,
        "prep_minutes": dish.prep_minutes,
        "image_url": get_dish_image_url(dish.name, rest.cuisine if rest else None),
    }


@app.get("/api/admin/orders")
def admin_orders(limit: int = 50, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    rows = (
        db.query(Order)
        .options(
            joinedload(Order.user).joinedload(User.preferences),
            joinedload(Order.restaurant),
            selectinload(Order.items),
            selectinload(Order.events),
        )
        .order_by(Order.created_at.desc())
        .limit(max(1, min(200, limit)))
        .all()
    )
    return {
        "orders": [
            {
                "order_id": o.id,
                "user_id": o.user_id,
                "customer_name": o.user.name if o.user else o.user_id,
                "customer_diet": o.user.preferences.diet if o.user and o.user.preferences else "veg",
                "customer_allergens": o.user.preferences.allergens if o.user and o.user.preferences else [],
                "restaurant_id": o.restaurant_id,
                "restaurant_name": o.restaurant.name if o.restaurant else o.restaurant_id,
                "restaurant_city": o.restaurant.city if o.restaurant else "",
                "restaurant_cuisine": o.restaurant.cuisine if o.restaurant else "",
                "restaurant_image_url": get_restaurant_image_url(o.restaurant.cuisine, o.restaurant.id) if o.restaurant else "/images/indian-feast.jpg",
                "total_amount": o.total_amount,
                "eta_minutes": o.eta_minutes,
                "status": o.status,
                "created_at": o.created_at.isoformat(),
                "items": [
                    {"dish_id": i.dish_id, "name": i.dish_name, "price": i.unit_price, "quantity": i.quantity}
                    for i in o.items
                ],
                "events": [
                    {"status": e.status, "note": e.note, "created_at": e.created_at.isoformat()}
                    for e in o.events
                ],
            }
            for o in rows
        ]
    }


@app.get("/api/admin/customers")
def admin_customers(limit: int = 50, _admin: User = Depends(require_role("admin")), db: Session = Depends(get_db)):
    rows = db.query(User).options(joinedload(User.preferences)).order_by(User.created_at.desc()).limit(max(1, min(200, limit))).all()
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


@app.get("/api/dishes/search")
def search_dishes(
    query: str = "",
    city: Optional[str] = None,
    limit: int = 8,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    term = query.strip()
    if not term:
        return {"dishes": []}
    target_city = (city or user.city).strip()
    rows = (
        db.query(Dish, Restaurant)
        .join(Restaurant, Dish.restaurant_id == Restaurant.id)
        .filter(
            Restaurant.city.ilike(target_city),
            Dish.name.ilike(f"%{term}%"),
        )
        .order_by(Restaurant.is_open.desc(), Dish.rating.desc())
        .limit(max(1, min(30, limit)))
        .all()
    )
    return {
        "dishes": [
            {
                "id": d.id,
                "name": d.name,
                "price": d.price,
                "veg_type": d.veg_type,
                "jain_friendly": bool(d.jain_friendly),
                "rating": d.rating,
                "image_url": get_dish_image_url(d.name, r.cuisine),
                "restaurant_id": r.id,
                "restaurant_name": r.name,
                "cuisine": r.cuisine,
                "city": r.city,
                "is_open": bool(r.is_open),
            }
            for d, r in rows
        ]
    }


@app.get("/api/restaurants/nearby")
def restaurants_nearby(
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    radius_km: float = 3.0,
    cuisine: Optional[str] = None,
    veg_only: bool = False,
    limit: int = 10,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Location-aware nearby restaurant discovery with coordinate validation and radius expansion."""
    if lat is not None and not (-90.0 <= lat <= 90.0):
        raise HTTPException(status_code=400, detail="Latitude must be between -90 and 90")
    if lng is not None and not (-180.0 <= lng <= 180.0):
        raise HTTPException(status_code=400, detail="Longitude must be between -180 and 180")
    if not (0.5 <= radius_km <= 50.0):
        raise HTTPException(status_code=400, detail="radius_km must be between 0.5 and 50")
    return realtime.search_nearby_restaurants(
        db,
        user,
        lat=lat,
        lng=lng,
        radius_km=radius_km,
        cuisine=cuisine,
        veg_only=veg_only,
        limit=limit,
    )


@app.post("/api/auth/change-password")
def change_password(
    req: ChangePasswordRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(req.current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect.")
    if req.current_password == req.new_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="New password must be different from current password.")
    user.password_hash = hash_password(req.new_password)
    db.commit()
    return {"status": "ok", "message": "Password updated successfully."}


@app.get("/api/intelligence/context")
def intelligence_context(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Returns real-time weather (Open-Meteo), user location context, and dataset mode label."""
    from app.agent import get_provider_status
    loc = realtime.get_current_location_context(user)
    weather = realtime.get_current_weather(user.city, user.lat, user.lng)
    offers = realtime.get_available_offers()
    return {
        "location": loc,
        "weather": weather,
        "offers": offers,
        "catalog_mode": "DATASET",
        "catalog_source": "twiggy_db_dataset",
        "llm_mode": "LIVE" if settings.OPENROUTER_API_KEY else "FALLBACK",
        "llm_provider": get_provider_status(),
    }
