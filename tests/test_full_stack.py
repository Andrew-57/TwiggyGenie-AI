import sys
from pathlib import Path
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.main import app  # noqa: E402


def test_customer_guardrails_and_confirmation():
    with TestClient(app) as client:
        tok = client.post("/api/eval/token", json={"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru", "budget": 500}).json()["token"]
        h = {"Authorization": f"Bearer {tok}"}

        # Diet guardrail: D0002 is nonveg
        bad = client.post("/api/cart/items", json={"dish_id": "D0002", "quantity": 1}, headers=h)
        assert bad.status_code == 400

        # Valid dish D0001
        ok = client.post("/api/cart/items", json={"dish_id": "D0001", "quantity": 1}, headers=h)
        assert ok.status_code == 200

        prev = client.post("/api/orders/preview", headers=h).json()
        placed = client.post("/api/orders/place", json={"confirmation_id": prev["confirmation_id"]}, headers=h)
        assert placed.status_code == 201
        assert placed.json()["status"] == "PLACED"


def test_rbac_admin_and_developer():
    with TestClient(app) as client:
        cust_tok = client.post("/api/eval/token", json={"role": "customer"}).json()["token"]
        admin_tok = client.post("/api/eval/token", json={"role": "admin"}).json()["token"]
        dev_tok = client.post("/api/eval/token", json={"role": "developer"}).json()["token"]

        assert client.get("/api/admin/stats", headers={"Authorization": f"Bearer {cust_tok}"}).status_code == 403
        assert client.get("/api/admin/stats", headers={"Authorization": f"Bearer {admin_tok}"}).status_code == 200
        assert client.get("/api/developer/overview", headers={"Authorization": f"Bearer {cust_tok}"}).status_code == 403
        assert client.get("/api/developer/overview", headers={"Authorization": f"Bearer {dev_tok}"}).status_code == 200
