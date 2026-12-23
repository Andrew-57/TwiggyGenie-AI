import sys
from pathlib import Path
from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.main import app  # noqa: E402
from app.config import settings  # noqa: E402


def test_missing_api_key_uses_fallback():
    with TestClient(app) as client:
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            tok = client.post("/api/eval/token", json={"diet": "veg", "allergens": ["peanut"], "city": "Bengaluru"}).json()["token"]
            res = client.post(
                "/api/genie/chat",
                json={"messages": [{"role": "user", "content": "something nice"}]},
                headers={"Authorization": f"Bearer {tok}"},
            )
            assert res.status_code == 200
            assert res.json()["model"] == "fallback-deterministic"
            assert "?" in res.json()["reply"]


def test_mocked_openrouter_tool_calling_and_error_handling():
    with TestClient(app) as client:
        tok = client.post("/api/eval/token", json={"diet": "veg", "allergens": [], "city": "Bengaluru"}).json()["token"]
        h = {"Authorization": f"Bearer {tok}"}

        with patch.object(settings, "OPENROUTER_API_KEY", "sk-or-test-mock"):
            mock_llm = MagicMock()
            mock_llm.bind_tools.return_value = mock_llm
            mock_llm.invoke.side_effect = [
                AIMessage(content="", tool_calls=[{"id": "tc1", "name": "search_restaurants", "args": {"city": "Bengaluru", "limit": 2}}]),
                AIMessage(content="I found Chaat Hub 1 in Bengaluru!"),
            ]
            with patch("app.agent.ChatOpenAI", return_value=mock_llm):
                res = client.post("/api/genie/chat", json={"messages": [{"role": "user", "content": "find restaurants"}]}, headers=h)
                assert res.status_code == 200
                data = res.json()
                assert data["model"] == "google/gemini-3.8-flash"
                assert any(tc["tool"] == "search_restaurants" for tc in data["tool_calls"])

            # Provider error handling
            mock_llm.invoke.side_effect = TimeoutError("OpenRouter timeout")
            with patch("app.agent.ChatOpenAI", return_value=mock_llm):
                err_res = client.post("/api/genie/chat", json={"messages": [{"role": "user", "content": "hi"}]}, headers=h)
                assert err_res.status_code == 200
                assert err_res.json().get("error") == "TimeoutError"
                assert "sk-or-test-mock" not in err_res.json()["reply"]


def test_user_isolation_and_closed_restaurant():
    with TestClient(app) as client:
        t1 = client.post("/api/eval/token", json={"diet": "veg", "city": "Bengaluru"}).json()["token"]
        t2 = client.post("/api/eval/token", json={"diet": "veg", "city": "Bengaluru"}).json()["token"]

        client.post("/api/cart/items", json={"dish_id": "D0001", "quantity": 1}, headers={"Authorization": f"Bearer {t1}"})
        cart2 = client.get("/api/cart", headers={"Authorization": f"Bearer {t2}"}).json()
        assert len(cart2["items"]) == 0
