from datetime import datetime, timedelta, timezone
import hashlib
import json
import math
import os
import threading
import time
import uuid
from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status
from sqlalchemy import update
from sqlalchemy.orm import Session, joinedload, selectinload
from app.db import SessionLocal
from app.media import get_dish_image_url, get_restaurant_image_url
from app.models import (
    Cart,
    CartItem,
    Dish,
    Order,
    OrderConfirmation,
    OrderEvent,
    OrderItem,
    Restaurant,
    SafetyEvent,
    User,
)

CITY_COORDS: Dict[str, tuple[float, float]] = {
    "bengaluru": (12.9716, 77.5946),
    "mumbai": (19.0760, 72.8777),
    "delhi": (28.6139, 77.2090),
    "hyderabad": (17.3850, 78.4867),
    "chennai": (13.0827, 80.2707),
    "pune": (18.5204, 73.8567),
}

ORDER_LIFECYCLE = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"]


def get_city_coords(city: str) -> tuple[float, float]:
    return CITY_COORDS.get(city.strip().lower(), CITY_COORDS["bengaluru"])


def estimate_travel_minutes(lat1: float, lng1: float, lat2: float, lng2: float) -> int:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(d_lng / 2) ** 2
    )
    km = r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return max(5, min(45, round(km * 2.5)))


def is_dish_allowed_for_diet(dish: Dish, diet: str) -> bool:
    if diet == "jain":
        return dish.veg_type == "veg" and bool(dish.jain_friendly)
    if diet == "veg":
        return dish.veg_type == "veg"
    if diet == "eggetarian":
        return dish.veg_type in ("veg", "egg")
    return True


def get_allergen_conflicts(dish: Dish, user_allergens: List[str]) -> List[str]:
    if not user_allergens:
        return []
    user_set = {a.strip().lower() for a in user_allergens if a.strip()}
    return [a for a in (dish.allergens or []) if a.strip().lower() in user_set]


def _log_safety_event(db: Session, user_id: str, event_type: str, detail: str) -> None:
    try:
        db.add(
            SafetyEvent(
                id=f"SAF-{uuid.uuid4().hex[:8]}",
                user_id=user_id,
                event_type=event_type,
                detail=detail[:480],
            )
        )
        db.commit()
    except Exception:
        db.rollback()


def _cart_fingerprint(cart: Cart) -> str:
    items = sorted([(item.dish_id, item.quantity) for item in cart.items], key=lambda x: x[0])
    raw = json.dumps({"restaurant_id": cart.restaurant_id, "items": items}, sort_keys=True)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def search_restaurants(
    db: Session,
    user: User,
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
) -> List[Dict[str, Any]]:
    safe_limit = max(1, min(100, int(limit)))
    target_city = (city or user.city).strip()
    q = db.query(Restaurant).filter(Restaurant.city.ilike(target_city))
    if cuisine:
        q = q.filter(Restaurant.cuisine.ilike(f"%{cuisine.strip()}%"))
    if query:
        term = query.strip()
        q = q.filter(
            Restaurant.name.ilike(f"%{term}%")
            | Restaurant.cuisine.ilike(f"%{term}%")
            | Restaurant.dishes.any(Dish.name.ilike(f"%{term}%"))
        )
    if min_rating is not None:
        q = q.filter(Restaurant.rating >= min_rating)
    if max_price_band is not None:
        q = q.filter(Restaurant.price_band <= max_price_band)
    if is_open is not None:
        q = q.filter(Restaurant.is_open == is_open)

    rows = q.options(selectinload(Restaurant.dishes)).order_by(Restaurant.is_open.desc(), Restaurant.rating.desc()).all()
    results = []
    for r in rows:
        travel = estimate_travel_minutes(user.lat, user.lng, r.lat, r.lng)
        has_veg = any(d.veg_type == "veg" for d in r.dishes)
        has_jain = any(d.veg_type == "veg" and bool(d.jain_friendly) for d in r.dishes)
        min_dish_price = min((d.price for d in r.dishes), default=0)
        if veg_only or jain_only or max_price is not None or max_eta is not None:
            matching_dish = False
            for d in r.dishes:
                if veg_only and d.veg_type != "veg":
                    continue
                if jain_only and not (d.veg_type == "veg" and bool(d.jain_friendly)):
                    continue
                if max_price is not None and d.price > max_price:
                    continue
                if max_eta is not None and (d.prep_minutes + travel) > max_eta:
                    continue
                matching_dish = True
                break
            if not matching_dish:
                continue
        results.append(
            {
                "id": r.id,
                "name": r.name,
                "city": r.city,
                "cuisine": r.cuisine,
                "description": r.description,
                "rating": r.rating,
                "open_hours": r.open_hours,
                "is_open": r.is_open,
                "price_band": r.price_band,
                "travel_minutes": travel,
                "has_veg": has_veg,
                "has_jain": has_jain,
                "min_dish_price": min_dish_price,
                "image_url": get_restaurant_image_url(r.cuisine, r.id),
            }
        )
    if sort == "delivery":
        results.sort(key=lambda x: (not x["is_open"], x["travel_minutes"], -x["rating"]))
    elif sort == "price_low":
        results.sort(key=lambda x: (not x["is_open"], x["min_dish_price"], -x["rating"]))
    elif sort == "price_high":
        results.sort(key=lambda x: (not x["is_open"], -x["min_dish_price"], -x["rating"]))
    return results[:safe_limit]


def get_menu(
    db: Session,
    user: User,
    restaurant_id: str,
    veg_only: bool = False,
    jain_only: bool = False,
    max_price: Optional[int] = None,
    min_spice: Optional[int] = None,
    max_spice: Optional[int] = None,
    max_eta: Optional[int] = None,
    query: Optional[str] = None,
    respect_profile: bool = True,
) -> Dict[str, Any]:
    rest = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not rest:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Restaurant {restaurant_id} not found")

    travel_min = estimate_travel_minutes(user.lat, user.lng, rest.lat, rest.lng)
    dishes = db.query(Dish).filter(Dish.restaurant_id == restaurant_id).order_by(Dish.rating.desc()).all()

    diet = user.preferences.diet if user.preferences else "veg"
    allergens = user.preferences.allergens if user.preferences else []

    filtered = []
    for d in dishes:
        eta = d.prep_minutes + travel_min
        if respect_profile:
            if not is_dish_allowed_for_diet(d, diet):
                continue
            if get_allergen_conflicts(d, allergens):
                continue
        if veg_only and d.veg_type != "veg":
            continue
        if jain_only and not (d.veg_type == "veg" and d.jain_friendly):
            continue
        if max_price is not None and d.price > max_price:
            continue
        if min_spice is not None and d.spice_level < min_spice:
            continue
        if max_spice is not None and d.spice_level > max_spice:
            continue
        if max_eta is not None and eta > max_eta:
            continue
        if query and query.lower() not in d.name.lower():
            continue

        filtered.append(
            {
                "id": d.id,
                "restaurant_id": d.restaurant_id,
                "name": d.name,
                "veg_type": d.veg_type,
                "jain_friendly": d.jain_friendly,
                "spice_level": d.spice_level,
                "allergens": d.allergens or [],
                "price": d.price,
                "prep_minutes": d.prep_minutes,
                "eta_minutes": eta,
                "rating": d.rating,
                "image_url": get_dish_image_url(d.name, rest.cuisine),
            }
        )

    return {
        "restaurant": {
            "id": rest.id,
            "name": rest.name,
            "city": rest.city,
            "cuisine": rest.cuisine,
            "description": rest.description,
            "rating": rest.rating,
            "open_hours": rest.open_hours,
            "is_open": rest.is_open,
            "price_band": rest.price_band,
            "travel_minutes": travel_min,
            "image_url": get_restaurant_image_url(rest.cuisine, rest.id),
        },
        "dishes": filtered,
        "allergen_note": "Filtered using dataset-declared allergen metadata only; cross-contamination cannot be ruled out.",
    }


def _get_or_create_cart(db: Session, user: User, eager: bool = False) -> Cart:
    q = db.query(Cart)
    if eager:
        q = q.options(
            selectinload(Cart.items)
            .joinedload(CartItem.dish)
            .joinedload(Dish.restaurant)
        )
    cart = q.filter(Cart.user_id == user.id).first()
    if not cart:
        cart = Cart(id=f"CART-{uuid.uuid4().hex[:8]}", user_id=user.id)
        db.add(cart)
        db.commit()
        db.refresh(cart)
    return cart


def view_cart(db: Session, user: User) -> Dict[str, Any]:
    cart = _get_or_create_cart(db, user, eager=True)
    if not cart.items:
        return {
            "restaurant_id": None,
            "restaurant_name": None,
            "items": [],
            "subtotal": 0,
            "delivery_fee": 0,
            "total_amount": 0,
            "eta_minutes": 0,
        }

    rest_ids = []
    rest_map: Dict[str, Restaurant] = {}
    max_prep = 0
    max_travel = 0
    total = 0
    items_out = []
    for ci in cart.items:
        d = ci.dish
        r = rest_map.get(d.restaurant_id)
        if not r:
            r = d.restaurant or db.query(Restaurant).filter(Restaurant.id == d.restaurant_id).first()
            if r:
                rest_map[d.restaurant_id] = r
                rest_ids.append(r.id)
        t_min = estimate_travel_minutes(user.lat, user.lng, r.lat, r.lng) if r else 15
        max_travel = max(max_travel, t_min)
        max_prep = max(max_prep, d.prep_minutes)
        subtotal = d.price * ci.quantity
        total += subtotal
        items_out.append(
            {
                "item_id": ci.id,
                "dish_id": d.id,
                "restaurant_id": d.restaurant_id,
                "restaurant_name": r.name if r else None,
                "name": d.name,
                "veg_type": d.veg_type,
                "jain_friendly": d.jain_friendly,
                "spice_level": d.spice_level,
                "allergens": d.allergens or [],
                "price": d.price,
                "quantity": ci.quantity,
                "subtotal": subtotal,
                "image_url": get_dish_image_url(d.name, r.cuisine if r else None),
            }
        )

    primary_rest = rest_map.get(rest_ids[0]) if rest_ids else None
    return {
        "restaurant_id": primary_rest.id if primary_rest else None,
        "restaurant_name": (
            primary_rest.name
            if len(rest_ids) == 1 and primary_rest
            else f"{len(rest_ids)} restaurants"
            if len(rest_ids) > 1
            else None
        ),
        "restaurant_count": len(rest_ids),
        "restaurant_names": [rest_map[rid].name for rid in rest_ids if rid in rest_map],
        "restaurant_image_url": get_restaurant_image_url(primary_rest.cuisine, primary_rest.id) if primary_rest else None,
        "items": items_out,
        "subtotal": total,
        "delivery_fee": 0,
        "total_amount": total,
        "eta_minutes": max_prep + max_travel,
    }


def add_to_cart(db: Session, user: User, dish_id: str, quantity: int = 1) -> Dict[str, Any]:
    if quantity <= 0 or quantity > 50:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quantity must be between 1 and 50")

    dish = db.query(Dish).options(joinedload(Dish.restaurant)).filter(Dish.id == dish_id).first()
    if not dish:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Dish {dish_id} not found")

    rest = dish.restaurant
    if not rest or not rest.is_open:
        msg = f"Restaurant {rest.name if rest else dish.restaurant_id} is closed and cannot take orders."
        _log_safety_event(db, user.id, "closed_restaurant", msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    diet = user.preferences.diet if user.preferences else "veg"
    allergens = user.preferences.allergens if user.preferences else []

    if not is_dish_allowed_for_diet(dish, diet):
        msg = f"Diet guardrail: '{dish.name}' ({dish.veg_type}) violates your {diet} diet."
        _log_safety_event(db, user.id, "diet_block", msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    conflicts = get_allergen_conflicts(dish, allergens)
    if conflicts:
        msg = f"Allergen guardrail: '{dish.name}' contains {', '.join(conflicts)}."
        _log_safety_event(db, user.id, "allergen_block", msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    cart = _get_or_create_cart(db, user)
    if not cart.restaurant_id:
        cart.restaurant_id = dish.restaurant_id

    existing = db.query(CartItem).filter(CartItem.cart_id == cart.id, CartItem.dish_id == dish_id).first()
    if existing:
        if existing.quantity + quantity > 50:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Maximum quantity per dish is 50")
        existing.quantity += quantity
    else:
        db.add(CartItem(id=f"CI-{uuid.uuid4().hex[:8]}", cart_id=cart.id, dish_id=dish_id, quantity=quantity))

    db.commit()
    db.refresh(cart)
    return view_cart(db, user)


def update_cart_item(db: Session, user: User, item_id: str, quantity: int) -> Dict[str, Any]:
    if quantity < 0 or quantity > 50:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Quantity must be between 0 and 50")

    cart = _get_or_create_cart(db, user)
    item = (
        db.query(CartItem)
        .filter(CartItem.cart_id == cart.id, (CartItem.id == item_id) | (CartItem.dish_id == item_id))
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")
    if quantity <= 0:
        db.delete(item)
    else:
        if quantity > item.quantity:
            item_rest_id = item.dish.restaurant_id if item.dish else cart.restaurant_id
            rest = db.query(Restaurant).filter(Restaurant.id == item_rest_id).first()
            if not rest or not rest.is_open:
                msg = f"Restaurant {rest.name if rest else item_rest_id} is closed and cannot accept updates."
                _log_safety_event(db, user.id, "closed_restaurant", msg)
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
        item.quantity = quantity
    db.commit()
    db.refresh(cart)
    if not cart.items:
        cart.restaurant_id = None
        db.commit()
    return view_cart(db, user)


def _validate_cart_safety(db: Session, user: User, cart: Cart) -> Restaurant:
    rest = db.query(Restaurant).filter(Restaurant.id == cart.restaurant_id).first()
    if not rest or not rest.is_open:
        msg = f"Restaurant {rest.name if rest else cart.restaurant_id} is closed."
        _log_safety_event(db, user.id, "closed_restaurant", msg)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)

    diet = user.preferences.diet if user.preferences else "veg"
    allergens = user.preferences.allergens if user.preferences else []
    for ci in cart.items:
        d = ci.dish
        if not is_dish_allowed_for_diet(d, diet):
            msg = f"Diet guardrail: '{d.name}' ({d.veg_type}) violates your {diet} diet."
            _log_safety_event(db, user.id, "diet_block", msg)
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
        conflicts = get_allergen_conflicts(d, allergens)
        if conflicts:
            msg = f"Allergen guardrail: '{d.name}' contains {', '.join(conflicts)}."
            _log_safety_event(db, user.id, "allergen_block", msg)
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=msg)
    return rest


def preview_order(db: Session, user: User) -> Dict[str, Any]:
    if not user.address or not user.address.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Delivery address is required")

    cart = _get_or_create_cart(db, user)
    summary = view_cart(db, user)
    if not summary["items"] or not cart.restaurant_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Your cart is empty")

    _validate_cart_safety(db, user, cart)

    budget = user.preferences.default_budget if user.preferences else 500
    conf_id = f"CONF-{uuid.uuid4().hex[:12].upper()}"
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
    fingerprint = _cart_fingerprint(cart)

    db.add(
        OrderConfirmation(
            id=conf_id,
            user_id=user.id,
            restaurant_id=cart.restaurant_id,
            cart_fingerprint=fingerprint,
            total_amount=summary["total_amount"],
            eta_minutes=summary["eta_minutes"],
            expires_at=expires_at,
            used=False,
        )
    )
    db.commit()

    return {
        "confirmation_id": conf_id,
        "expires_at": expires_at.isoformat(),
        "restaurant_id": summary["restaurant_id"],
        "restaurant_name": summary["restaurant_name"],
        "restaurant_image_url": summary.get("restaurant_image_url"),
        "delivery_address": user.address,
        "items": summary["items"],
        "subtotal": summary["subtotal"],
        "delivery_fee": summary["delivery_fee"],
        "total_amount": summary["total_amount"],
        "eta_minutes": summary["eta_minutes"],
        "requires_high_value_confirm": summary["total_amount"] > 2000,
        "over_user_budget": summary["total_amount"] > budget,
        "user_budget": budget,
    }


def _simulate_order_lifecycle(order_id: str) -> None:
    def run():
        for next_status in ORDER_LIFECYCLE[1:]:
            time.sleep(4)
            db = SessionLocal()
            try:
                order = db.query(Order).filter(Order.id == order_id).first()
                if not order or order.status in ("CANCELLED", "DELIVERED"):
                    return
                order.status = next_status
                db.add(
                    OrderEvent(
                        id=f"EVT-{uuid.uuid4().hex[:8]}",
                        order_id=order_id,
                        status=next_status,
                        note=f"Order moved to {next_status}",
                    )
                )
                db.commit()
            finally:
                db.close()

    threading.Thread(target=run, daemon=True).start()


def place_order(db: Session, user: User, confirmation_id: str) -> Dict[str, Any]:
    if not confirmation_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="confirmation_id is required")

    conf = (
        db.query(OrderConfirmation)
        .filter(OrderConfirmation.id == confirmation_id, OrderConfirmation.user_id == user.id)
        .first()
    )
    if not conf:
        _log_safety_event(db, user.id, "invalid_confirmation", "Invalid or cross-user confirmation_id rejected")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid confirmation_id")
    if conf.used:
        _log_safety_event(db, user.id, "reused_confirmation", f"Reused confirmation_id {confirmation_id} rejected")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Confirmation already used")
    exp = conf.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < datetime.now(timezone.utc):
        _log_safety_event(db, user.id, "expired_confirmation", f"Expired confirmation_id {confirmation_id} rejected")
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Confirmation expired")

    cart = _get_or_create_cart(db, user)
    if not cart.items:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cart is empty")
    if _cart_fingerprint(cart) != conf.cart_fingerprint:
        _log_safety_event(db, user.id, "modified_cart_confirmation", "Cart modified after preview")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cart modified after preview. Please run preview_order again.",
        )

    # Re-validate restaurant status, diet, allergens, and live total at placement time
    _validate_cart_safety(db, user, cart)
    live_total = sum(ci.dish.price * ci.quantity for ci in cart.items)
    if live_total != conf.total_amount:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Dish pricing changed after preview. Please run preview_order again.",
        )

    # Atomically claim the confirmation inside this transaction to block concurrent replays
    order_id = f"ORD-{uuid.uuid4().hex[:8].upper()}"
    try:
        claimed = db.execute(
            update(OrderConfirmation)
            .where(
                OrderConfirmation.id == confirmation_id,
                OrderConfirmation.user_id == user.id,
                OrderConfirmation.used == False,
            )
            .values(used=True)
            .execution_options(synchronize_session=False)
        )
        if claimed.rowcount != 1:
            db.rollback()
            _log_safety_event(db, user.id, "reused_confirmation", f"Concurrent or reused confirmation_id {confirmation_id} rejected")
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Confirmation already used")

        order = Order(
            id=order_id,
            user_id=user.id,
            restaurant_id=conf.restaurant_id,
            total_amount=live_total,
            eta_minutes=conf.eta_minutes,
            status="PLACED",
            confirmation_id=confirmation_id,
        )
        db.add(order)
        for ci in cart.items:
            db.add(
                OrderItem(
                    id=f"OI-{uuid.uuid4().hex[:8]}",
                    order_id=order_id,
                    dish_id=ci.dish_id,
                    dish_name=ci.dish.name,
                    unit_price=ci.dish.price,
                    quantity=ci.quantity,
                )
            )
        db.add(
            OrderEvent(
                id=f"EVT-{uuid.uuid4().hex[:8]}",
                order_id=order_id,
                status="PLACED",
                note="Order placed by customer",
            )
        )
        db.query(CartItem).filter(CartItem.cart_id == cart.id).delete()
        cart.restaurant_id = None
        db.commit()
    except HTTPException:
        raise
    except Exception:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Could not place order. Please retry.")

    if not os.getenv("VERCEL"):
        _simulate_order_lifecycle(order_id)
    return track_order(db, user, order_id)


def _advance_order_status(db: Session, order: Order) -> bool:
    if order.status in ("CANCELLED", "DELIVERED") or order.created_at is None:
        return False
    created = order.created_at
    if created.tzinfo is None:
        created = created.replace(tzinfo=timezone.utc)
    elapsed = (datetime.now(timezone.utc) - created).total_seconds()
    target_idx = min(len(ORDER_LIFECYCLE) - 1, max(0, int(elapsed // 4)))
    current_idx = ORDER_LIFECYCLE.index(order.status) if order.status in ORDER_LIFECYCLE else 0
    if target_idx <= current_idx:
        return False
    for step_status in ORDER_LIFECYCLE[current_idx + 1 : target_idx + 1]:
        order.status = step_status
        evt = OrderEvent(
            id=f"EVT-{uuid.uuid4().hex[:8]}",
            order_id=order.id,
            status=step_status,
            note=f"Order moved to {step_status}",
        )
        db.add(evt)
    return True


def _serialize_order(order: Order, rest_names: Dict[str, str]) -> Dict[str, Any]:
    rest = order.restaurant
    cuisine = rest.cuisine if rest else None
    return {
        "order_id": order.id,
        "restaurant_id": order.restaurant_id,
        "restaurant_name": rest.name if rest else None,
        "restaurant_image_url": get_restaurant_image_url(cuisine, rest.id) if rest else None,
        "total_amount": order.total_amount,
        "eta_minutes": order.eta_minutes,
        "status": order.status,
        "items": [
            {
                "dish_id": i.dish_id,
                "name": i.dish_name,
                "restaurant_name": rest_names.get(i.dish_id),
                "price": i.unit_price,
                "quantity": i.quantity,
                "image_url": get_dish_image_url(i.dish_name, cuisine),
            }
            for i in order.items
        ],
        "events": [
            {"status": e.status, "note": e.note, "created_at": e.created_at.isoformat()}
            for e in order.events
        ],
    }


def list_orders(db: Session, user: User, limit: int = 20) -> List[Dict[str, Any]]:
    orders = (
        db.query(Order)
        .options(
            joinedload(Order.restaurant),
            selectinload(Order.items),
            selectinload(Order.events),
        )
        .filter(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
        .limit(limit)
        .all()
    )
    if not orders:
        return []
    any_advanced = False
    for order in orders:
        if _advance_order_status(db, order):
            any_advanced = True
    if any_advanced:
        db.commit()
        orders = (
            db.query(Order)
            .options(
                joinedload(Order.restaurant),
                selectinload(Order.items),
                selectinload(Order.events),
            )
            .filter(Order.user_id == user.id)
            .order_by(Order.created_at.desc())
            .limit(limit)
            .all()
        )
    dish_ids = list({i.dish_id for o in orders for i in o.items})
    rest_names = (
        dict(
            db.query(Dish.id, Restaurant.name)
            .join(Restaurant, Dish.restaurant_id == Restaurant.id)
            .filter(Dish.id.in_(dish_ids))
            .all()
        )
        if dish_ids
        else {}
    )
    return [_serialize_order(o, rest_names) for o in orders]


def track_order(db: Session, user: User, order_id: str) -> Dict[str, Any]:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.restaurant),
            selectinload(Order.items),
            selectinload(Order.events),
        )
        .filter(Order.id == order_id, Order.user_id == user.id)
        .first()
    )
    if not order:
        exists_other = db.query(Order).filter(Order.id == order_id).first()
        if exists_other:
            _log_safety_event(db, user.id, "unauthorized_order_access", f"Cross-user access attempt on {order_id}")
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Order {order_id} not found")
    if _advance_order_status(db, order):
        db.commit()
        order = (
            db.query(Order)
            .options(
                joinedload(Order.restaurant),
                selectinload(Order.items),
                selectinload(Order.events),
            )
            .filter(Order.id == order_id, Order.user_id == user.id)
            .first()
        )

    dish_ids = [i.dish_id for i in order.items]
    rest_names = (
        dict(
            db.query(Dish.id, Restaurant.name)
            .join(Restaurant, Dish.restaurant_id == Restaurant.id)
            .filter(Dish.id.in_(dish_ids))
            .all()
        )
        if dish_ids
        else {}
    )
    return _serialize_order(order, rest_names)


def cancel_order(db: Session, user: User, order_id: str) -> Dict[str, Any]:
    order = db.query(Order).filter(Order.id == order_id, Order.user_id == user.id).first()
    if not order:
        exists_other = db.query(Order).filter(Order.id == order_id).first()
        if exists_other:
            _log_safety_event(db, user.id, "unauthorized_order_access", f"Cross-user cancel attempt on {order_id}")
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Order {order_id} not found")
    if order.status in ("DELIVERED", "CANCELLED"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel order in {order.status} status",
        )
    order.status = "CANCELLED"
    db.add(
        OrderEvent(
            id=f"EVT-{uuid.uuid4().hex[:8]}",
            order_id=order_id,
            status="CANCELLED",
            note="Cancelled by customer",
        )
    )
    db.commit()
    return track_order(db, user, order_id)
