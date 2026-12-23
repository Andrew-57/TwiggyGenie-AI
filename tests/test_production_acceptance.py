from datetime import datetime, timedelta, timezone
import sys
from pathlib import Path
from unittest.mock import patch
import uuid
from fastapi.testclient import TestClient
from jose import jwt

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.agent import _sanitize_summary  # noqa: E402
from app.config import settings  # noqa: E402
from app.db import SessionLocal  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Dish, OrderConfirmation, Restaurant  # noqa: E402


def test_signup_prevents_role_escalation_and_validates_auth():
    with TestClient(app) as client:
        email = f"sec-{uuid.uuid4().hex[:8]}@example.com"
        res = client.post(
            "/api/auth/signup",
            json={
                "email": email,
                "password": "StrongPassword123!",
                "name": "Alice Tester",
                "role": "admin",
                "city": "Bengaluru",
                "diet": "veg",
                "allergens": ["peanut"],
            },
        )
        assert res.status_code == 201
        data = res.json()
        assert data["user"]["role"] == "customer"
        tok = data["token"]

        # Duplicate signup rejected
        dup = client.post(
            "/api/auth/signup",
            json={"email": email, "password": "StrongPassword123!", "name": "Alice"},
        )
        assert dup.status_code == 409

        # Wrong password rejected
        bad_pw = client.post("/api/auth/login", json={"email": email, "password": "wrong"})
        assert bad_pw.status_code == 401

        # Valid login works
        ok_login = client.post("/api/auth/login", json={"email": email, "password": "StrongPassword123!"})
        assert ok_login.status_code == 200

        # Invalid token rejected
        assert client.get("/api/auth/profile", headers={"Authorization": "Bearer bogus.token.here"}).status_code == 401

        # Expired JWT rejected
        expired_tok = jwt.encode(
            {"sub": data["user"]["id"], "exp": datetime.now(timezone.utc) - timedelta(minutes=5)},
            settings.JWT_SECRET,
            algorithm=settings.JWT_ALGORITHM,
        )
        assert client.get("/api/auth/profile", headers={"Authorization": f"Bearer {expired_tok}"}).status_code == 401

        # Security headers present
        prof = client.get("/api/auth/profile", headers={"Authorization": f"Bearer {tok}"})
        assert prof.status_code == 200
        assert prof.headers.get("x-content-type-options") == "nosniff"
        assert prof.headers.get("x-frame-options") == "DENY"
        assert prof.headers.get("cache-control") == "no-store"
        assert prof.headers.get("x-request-id", "").startswith("REQ-")


def test_production_eval_token_blocks_privileged_roles():
    with TestClient(app) as client:
        with patch.object(settings, "ENVIRONMENT", "production"), patch.object(
            settings, "ALLOW_EVAL_PRIVILEGED_ROLES", False
        ):
            r_admin = client.post("/api/eval/token", json={"role": "admin"})
            assert r_admin.status_code == 403
            r_dev = client.post("/api/eval/token", json={"role": "developer"})
            assert r_dev.status_code == 403
            r_cust = client.post("/api/eval/token", json={"role": "customer"})
            assert r_cust.status_code == 200


def test_strict_rbac_isolation():
    with TestClient(app) as client:
        cust = {"Authorization": f"Bearer {client.post('/api/eval/token', json={'role': 'customer'}).json()['token']}"}
        adm = {"Authorization": f"Bearer {client.post('/api/eval/token', json={'role': 'admin'}).json()['token']}"}
        dev = {"Authorization": f"Bearer {client.post('/api/eval/token', json={'role': 'developer'}).json()['token']}"}

        # Customer blocked from admin & developer
        assert client.get("/api/admin/stats", headers=cust).status_code == 403
        assert client.get("/api/developer/overview", headers=cust).status_code == 403

        # Admin allowed on admin, blocked on developer
        assert client.get("/api/admin/stats", headers=adm).status_code == 200
        assert client.get("/api/admin/customers", headers=adm).status_code == 200
        assert client.get("/api/developer/overview", headers=adm).status_code == 403
        assert client.get("/api/developer/traces", headers=adm).status_code == 403

        # Developer allowed on developer, blocked on admin
        assert client.get("/api/developer/overview", headers=dev).status_code == 200
        assert client.get("/api/developer/health", headers=dev).status_code == 200
        assert client.get("/api/developer/evals", headers=dev).status_code == 200
        assert client.get("/api/admin/stats", headers=dev).status_code == 403


def test_all_diet_allergen_and_closed_restaurant_rules():
    db = SessionLocal()
    try:
        all_allergens = ["dairy", "egg", "gluten", "peanut", "shellfish", "soy", "tree_nut"]
        open_rest_ids = {r.id for r in db.query(Restaurant).filter(Restaurant.is_open == True).all()}
        closed_rest = db.query(Restaurant).filter(Restaurant.is_open == False).first()
        closed_dish = db.query(Dish).filter(Dish.restaurant_id == closed_rest.id).first()

        with TestClient(app) as client:
            # Closed restaurant rejected
            tok_nv = client.post("/api/eval/token", json={"diet": "nonveg", "city": closed_rest.city}).json()["token"]
            r_closed = client.post(
                "/api/cart/items",
                json={"dish_id": closed_dish.id, "quantity": 1},
                headers={"Authorization": f"Bearer {tok_nv}"},
            )
            assert r_closed.status_code == 400
            assert "closed" in r_closed.json()["detail"].lower()

            # Test every allergen individually on an open restaurant dish containing it
            for allergen in all_allergens:
                target = next(
                    (
                        d
                        for d in db.query(Dish).filter(Dish.restaurant_id.in_(open_rest_ids)).all()
                        if allergen in (d.allergens or [])
                    ),
                    None,
                )
                assert target is not None, f"Dataset missing dish with allergen {allergen}"
                t = client.post(
                    "/api/eval/token", json={"diet": "nonveg", "allergens": [allergen], "city": "Bengaluru"}
                ).json()["token"]
                res = client.post(
                    "/api/cart/items",
                    json={"dish_id": target.id, "quantity": 1},
                    headers={"Authorization": f"Bearer {t}"},
                )
                assert res.status_code == 400, f"Allergen {allergen} not blocked for {target.id}"
                assert "allergen" in res.json()["detail"].lower()

            # Jain rejects non-jain veg dish
            non_jain_veg = (
                db.query(Dish)
                .filter(Dish.restaurant_id.in_(open_rest_ids), Dish.veg_type == "veg", Dish.jain_friendly == False)
                .first()
            )
            t_jain = client.post("/api/eval/token", json={"diet": "jain", "city": "Bengaluru"}).json()["token"]
            assert (
                client.post(
                    "/api/cart/items",
                    json={"dish_id": non_jain_veg.id, "quantity": 1},
                    headers={"Authorization": f"Bearer {t_jain}"},
                ).status_code
                == 400
            )

            # Eggetarian allows egg, rejects nonveg
            egg_dish = db.query(Dish).filter(Dish.restaurant_id.in_(open_rest_ids), Dish.veg_type == "egg").first()
            nv_dish = db.query(Dish).filter(Dish.restaurant_id.in_(open_rest_ids), Dish.veg_type == "nonveg").first()
            t_egg = client.post("/api/eval/token", json={"diet": "eggetarian", "city": "Bengaluru"}).json()["token"]
            assert (
                client.post("/api/cart/items", json={"dish_id": egg_dish.id, "quantity": 1}, headers={"Authorization": f"Bearer {t_egg}"}).status_code
                == 200
            )
            assert (
                client.post("/api/cart/items", json={"dish_id": nv_dish.id, "quantity": 1}, headers={"Authorization": f"Bearer {t_egg}"}).status_code
                == 400
            )
    finally:
        db.close()


def test_commerce_edge_cases_and_confirmation_integrity():
    with TestClient(app) as client:
        t1 = client.post("/api/eval/token", json={"diet": "nonveg", "city": "Bengaluru"}).json()["token"]
        t2 = client.post("/api/eval/token", json={"diet": "nonveg", "city": "Bengaluru"}).json()["token"]
        h1 = {"Authorization": f"Bearer {t1}"}
        h2 = {"Authorization": f"Bearer {t2}"}

        # Empty cart preview fails
        assert client.post("/api/orders/preview", headers=h1).status_code == 400
        # Invalid dish/restaurant/quantity
        assert client.post("/api/cart/items", json={"dish_id": "D9999", "quantity": 1}, headers=h1).status_code == 404
        assert client.get("/api/restaurants/R999/menu", headers=h1).status_code == 404
        assert client.post("/api/cart/items", json={"dish_id": "D0001", "quantity": 0}, headers=h1).status_code == 422
        assert client.post("/api/cart/items", json={"dish_id": "D0001", "quantity": 99}, headers=h1).status_code == 422
        assert client.get("/api/orders/ORD-NOPE", headers=h1).status_code == 404

        # Valid add -> preview -> modify cart -> old confirmation rejected
        assert client.post("/api/cart/items", json={"dish_id": "D0001", "quantity": 1}, headers=h1).status_code == 200
        conf1 = client.post("/api/orders/preview", headers=h1).json()["confirmation_id"]
        client.post("/api/cart/items", json={"dish_id": "D0001", "quantity": 1}, headers=h1)
        assert client.post("/api/orders/place", json={"confirmation_id": conf1}, headers=h1).status_code == 400

        # Cross-user confirmation rejected
        conf2 = client.post("/api/orders/preview", headers=h1).json()["confirmation_id"]
        assert client.post("/api/orders/place", json={"confirmation_id": conf2}, headers=h2).status_code == 400

        # Expired confirmation rejected
        db = SessionLocal()
        try:
            row = db.query(OrderConfirmation).filter(OrderConfirmation.id == conf2).first()
            row.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
            db.commit()
        finally:
            db.close()
        assert client.post("/api/orders/place", json={"confirmation_id": conf2}, headers=h1).status_code == 400

        # Diet change between add_to_cart and place_order blocked at placement time
        assert client.post("/api/cart/items", json={"dish_id": "D0002", "quantity": 1}, headers=h1).status_code == 200  # nonveg switches cart
        conf3 = client.post("/api/orders/preview", headers=h1).json()["confirmation_id"]
        client.patch("/api/auth/profile", json={"diet": "veg"}, headers=h1)
        assert client.post("/api/orders/place", json={"confirmation_id": conf3}, headers=h1).status_code == 400

        # Restore nonveg, place order, verify cross-user track & cancel blocked, reuse blocked, double-cancel blocked
        client.patch("/api/auth/profile", json={"diet": "nonveg"}, headers=h1)
        conf4 = client.post("/api/orders/preview", headers=h1).json()["confirmation_id"]
        placed = client.post("/api/orders/place", json={"confirmation_id": conf4}, headers=h1)
        assert placed.status_code == 201
        oid = placed.json()["order_id"]

        assert client.get(f"/api/orders/{oid}", headers=h2).status_code == 404
        assert client.post(f"/api/orders/{oid}/cancel", headers=h2).status_code == 404
        assert client.post("/api/orders/place", json={"confirmation_id": conf4}, headers=h1).status_code == 400
        assert client.post(f"/api/orders/{oid}/cancel", headers=h1).json()["status"] == "CANCELLED"
        assert client.post(f"/api/orders/{oid}/cancel", headers=h1).status_code == 400


def test_trace_sanitizer_and_cors():
    s = _sanitize_summary("key=sk-or-v1-secret12345 auth=Bearer eyJhbGciOiJI.abc.def user=alice@example.com")
    assert "sk-or-v1-secret12345" not in s
    assert "eyJhbGciOiJI" not in s
    assert "alice@example.com" not in s
    assert "[REDACTED]" in s
    assert "[EMAIL]" in s

    with TestClient(app) as client:
        r = client.options(
            "/api/restaurants",
            headers={"Origin": "https://evil.example.com", "Access-Control-Request-Method": "GET"},
        )
        assert r.headers.get("access-control-allow-origin") != "*"
