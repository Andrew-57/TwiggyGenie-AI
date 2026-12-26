"""Real-Time Intelligence Engine for Twiggy Genie.

Integrates honest live providers (Open-Meteo weather with zero API key required)
and clearly labels dataset-backed commerce data as DATASET mode with verified_at
timestamps. Never pretends static dataset information is live.
"""

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import urllib.request
import json

from sqlalchemy.orm import Session

from . import commerce
from .models import Order, Restaurant, User

CITY_COORDS = {
    "Bengaluru": (12.9716, 77.5946),
    "Mumbai": (19.0760, 72.8777),
    "Delhi": (28.6139, 77.2090),
    "Hyderabad": (17.3850, 78.4867),
    "Chennai": (13.0827, 80.2707),
    "Pune": (18.5204, 73.8567),
}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _meal_period(hour_utc: int) -> str:
    # Approximate IST (UTC+5:30)
    ist_hour = (hour_utc + 5 + (1 if datetime.now(timezone.utc).minute >= 30 else 0)) % 24
    if 6 <= ist_hour < 11:
        return "breakfast"
    if 11 <= ist_hour < 16:
        return "lunch"
    if 16 <= ist_hour < 19:
        return "evening_snack"
    if 19 <= ist_hour < 23:
        return "dinner"
    return "late_night"


def _weather_code_label(code: Optional[int], temp_c: Optional[float]) -> Dict[str, str]:
    if code is None:
        return {"condition": "unknown", "label": "Unavailable", "suggestion": "balanced meals matching your preferences"}
    if code in (51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99):
        return {
            "condition": "rainy",
            "label": "Rainy",
            "suggestion": "warm, comforting dishes like hot soups, dosas, or biryani",
        }
    if temp_c is not None and temp_c >= 31:
        return {
            "condition": "hot",
            "label": "Hot",
            "suggestion": "lighter meals and refreshing options",
        }
    if temp_c is not None and temp_c >= 26:
        return {
            "condition": "warm",
            "label": "Warm",
            "suggestion": "light, fresh meals matching your preferences",
        }
    if temp_c is not None and temp_c < 20:
        return {
            "condition": "cool",
            "label": "Cool",
            "suggestion": "warm bowls, curries, or spicy comfort food",
        }
    return {
        "condition": "pleasant",
        "label": "Pleasant",
        "suggestion": "your favorite dishes from open kitchens nearby",
    }


def get_current_weather(city: str, lat: Optional[float] = None, lng: Optional[float] = None) -> Dict[str, Any]:
    """Fetch current weather from Open-Meteo (free, no API key). Honest fallback on failure."""
    default_lat, default_lng = CITY_COORDS.get(city, (13.0827, 80.2707))
    use_lat = lat if lat is not None else default_lat
    use_lng = lng if lng is not None else default_lng
    url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={use_lat:.4f}&longitude={use_lng:.4f}"
        f"&current=temperature_2m,weather_code"
        f"&timezone=Asia%2FKolkata"
    )
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "TwiggyGenie/1.0"})
        with urllib.request.urlopen(req, timeout=3.0) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        current = data.get("current") or {}
        temp_c = current.get("temperature_2m")
        code = current.get("weather_code")
        meta = _weather_code_label(code, temp_c)
        return {
            "mode": "LIVE",
            "source": "open-meteo",
            "verified_at": _now_iso(),
            "city": city,
            "temperature_c": temp_c,
            "weather_code": code,
            "condition": meta["condition"],
            "label": meta["label"],
            "suggestion": meta["suggestion"],
        }
    except Exception:
        return {
            "mode": "UNAVAILABLE",
            "source": "open-meteo",
            "verified_at": _now_iso(),
            "city": city,
            "temperature_c": None,
            "weather_code": None,
            "condition": "unknown",
            "label": "Weather unavailable",
            "suggestion": "dishes matching your dietary preferences and budget",
        }


def get_current_location_context(user: User) -> Dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "mode": "DATASET",
        "source": "user_profile",
        "verified_at": now.isoformat(),
        "city": user.city,
        "lat": user.lat,
        "lng": user.lng,
        "meal_period": _meal_period(now.hour),
    }


def get_live_restaurants(db: Session, user: User, **kwargs: Any) -> Dict[str, Any]:
    res = commerce.search_restaurants(db, user, **kwargs)
    return {
        "restaurants": res if isinstance(res, list) else res.get("restaurants", []),
        "mode": "DATASET",
        "source": "twiggy_db_dataset",
        "verified_at": _now_iso(),
    }


def get_live_menu(db: Session, user: User, restaurant_id: str, **kwargs: Any) -> Dict[str, Any]:
    res = commerce.get_menu(db, user, restaurant_id, **kwargs)
    return {
        **res,
        "mode": "DATASET",
        "source": "twiggy_db_dataset",
        "verified_at": _now_iso(),
    }


def get_restaurant_availability(db: Session, user: User, restaurant_id: str) -> Dict[str, Any]:
    rest = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not rest:
        return {"found": False, "mode": "DATASET", "source": "twiggy_db_dataset", "verified_at": _now_iso()}
    return {
        "found": True,
        "restaurant_id": rest.id,
        "name": rest.name,
        "is_open": bool(rest.is_open),
        "open_hours": rest.open_hours,
        "mode": "DATASET",
        "source": "twiggy_db_dataset",
        "verified_at": _now_iso(),
    }


def get_delivery_estimate(db: Session, user: User, restaurant_id: str) -> Dict[str, Any]:
    rest = db.query(Restaurant).filter(Restaurant.id == restaurant_id).first()
    if not rest:
        return {"found": False, "mode": "DATASET", "source": "twiggy_db_dataset", "verified_at": _now_iso()}
    travel_min = commerce.estimate_travel_minutes(user.lat, user.lng, rest.lat, rest.lng)
    return {
        "found": True,
        "restaurant_id": rest.id,
        "travel_minutes": travel_min,
        "mode": "DATASET",
        "source": "haversine_estimate",
        "verified_at": _now_iso(),
    }


def get_live_order_status(db: Session, user: User, order_id: Optional[str] = None) -> Dict[str, Any]:
    if order_id:
        res = commerce.track_order(db, user, order_id)
    else:
        latest = (
            db.query(Order)
            .filter(Order.user_id == user.id)
            .order_by(Order.created_at.desc())
            .first()
        )
        res = commerce.track_order(db, user, latest.id) if latest else {"order": None}
    return {
        **res,
        "mode": "LIVE_DB",
        "source": "twiggy_orders_db",
        "verified_at": _now_iso(),
    }


def get_available_offers() -> Dict[str, Any]:
    return {
        "offers": [],
        "mode": "UNAVAILABLE",
        "source": "none_configured",
        "verified_at": _now_iso(),
        "note": "No live promotions provider is configured yet.",
    }


def search_external_restaurant_information(query: str) -> Dict[str, Any]:
    return {
        "query": query,
        "results": [],
        "mode": "UNAVAILABLE",
        "source": "none_configured",
        "verified_at": _now_iso(),
        "note": "External web search provider is not configured in this environment.",
    }


def get_personalized_recommendations(db: Session, user: User, limit: int = 3) -> Dict[str, Any]:
    loc = get_current_location_context(user)
    weather = get_current_weather(user.city, user.lat, user.lng)
    raw = commerce.search_restaurants(db, user, city=user.city, is_open=True, limit=limit)
    rests = raw if isinstance(raw, list) else raw.get("restaurants", [])
    return {
        "location": loc,
        "weather": weather,
        "restaurants": rests,
        "mode": weather["mode"] if weather["mode"] == "LIVE" else "DATASET",
        "source": f"{weather['source']}+twiggy_db_dataset",
        "verified_at": _now_iso(),
    }
