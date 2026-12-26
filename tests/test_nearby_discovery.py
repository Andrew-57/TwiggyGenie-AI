import asyncio
import uuid
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.agent import run_genie_agent
from app.config import settings
from app.db import SessionLocal
from app.main import _create_user_record, app
from app.security import create_access_token


def test_nearby_search_returns_multiple_restaurants_without_mutating_cart():
    db = SessionLocal()
    try:
        user, _ = _create_user_record(
            db,
            f"nearby-{uuid.uuid4().hex[:8]}@twiggy.test",
            "StrongPass123!",
            "Nearby Tester",
            "Bengaluru",
            "MG Road",
            "veg",
            [],
            500,
        )
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            res = asyncio.run(
                run_genie_agent(db, user, [{"role": "user", "content": "Show restaurants near me."}])
            )
        assert res["cart"]["items"] == []
        assert any(tc["tool"] == "search_nearby_restaurants" and not tc["error"] for tc in res["tool_calls"])
        assert not any(tc["tool"] in ("add_to_cart", "place_order") for tc in res["tool_calls"])
        assert "DATASET_SNAPSHOT" in res["reply"]
    finally:
        db.close()


def test_nearby_endpoint_validates_coordinates_and_returns_distances():
    db = SessionLocal()
    try:
        user, _ = _create_user_record(
            db,
            f"nearby-api-{uuid.uuid4().hex[:8]}@twiggy.test",
            "StrongPass123!",
            "Nearby API",
            "Chennai",
            "Adyar",
            "veg",
            [],
            500,
        )
        token = create_access_token(user.id)
    finally:
        db.close()

    client = TestClient(app)
    headers = {"Authorization": f"Bearer {token}"}

    bad = client.get("/api/restaurants/nearby?lat=999&lng=80.2", headers=headers)
    assert bad.status_code == 400

    ok = client.get("/api/restaurants/nearby?lat=13.0827&lng=80.2707&radius_km=3&limit=10", headers=headers)
    assert ok.status_code == 200
    body = ok.json()
    assert body["freshness"] == "DATASET_SNAPSHOT"
    assert body["source"] == "twiggy_db_dataset"
    assert "effective_radius_km" in body
    assert isinstance(body["restaurants"], list)
    for r in body["restaurants"]:
        assert "distance_km" in r
        assert "travel_minutes" in r


def test_chat04_dietary_discovery_never_mutates_cart_or_previews():
    db = SessionLocal()
    try:
        user, _ = _create_user_record(
            db,
            f"diet-{uuid.uuid4().hex[:8]}@twiggy.test",
            "StrongPass123!",
            "Diet Tester",
            "Chennai",
            "Adyar",
            "veg",
            ["peanut"],
            500,
        )
        prompts = [
            "Find Jain-friendly food",
            "Recommend food without peanuts",
            "Find vegetarian restaurants",
            "Show spicy dishes under ₹300",
        ]
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            for p in prompts:
                res = asyncio.run(run_genie_agent(db, user, [{"role": "user", "content": p}]))
                assert res["cart"]["items"] == [], f"Cart mutated for prompt: {p}"
                assert not any(
                    tc["tool"] in ("add_to_cart", "preview_order", "place_order")
                    for tc in res["tool_calls"]
                ), f"Forbidden tool called for prompt: {p}"
    finally:
        db.close()
