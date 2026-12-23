from concurrent.futures import ThreadPoolExecutor
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch
import uuid
from fastapi import HTTPException
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app import commerce  # noqa: E402
from app.agent import run_genie_agent  # noqa: E402
from app.config import settings  # noqa: E402
from app.db import SessionLocal  # noqa: E402
from app.main import _build_mcp_health_url, _create_user_record, app  # noqa: E402
from app.models import AgentTrace, Dish, Restaurant  # noqa: E402


def test_build_mcp_health_url_preserves_host():
    assert _build_mcp_health_url("http://mcp_server:8001/mcp") == "http://mcp_server:8001/health"
    assert _build_mcp_health_url("http://mcp_server:8001/mcp/") == "http://mcp_server:8001/health"
    assert _build_mcp_health_url("https://mcp.example.com:443/v1/mcp") == "https://mcp.example.com:443/v1/health"
    assert _build_mcp_health_url("http://localhost:8001/mcp") == "http://localhost:8001/health"
    assert _build_mcp_health_url("not-a-url") is None
    assert _build_mcp_health_url("") is None


def test_high_value_ambiguous_cancel_and_exact_confirmation():
    db = SessionLocal()
    try:
        user, _ = _create_user_record(
            db, f"hvreg-{uuid.uuid4().hex[:8]}@twiggy.test", "StrongPass123!", "HV Reg", "Bengaluru", "MG Road", "veg", [], 500
        )
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            import asyncio

            r1 = asyncio.run(run_genie_agent(db, user, [{"role": "user", "content": "order 10 dishes under 500"}]))
            hv_total = r1["cart"]["total_amount"]
            assert hv_total > 2000
            assert not any(tc["tool"] == "place_order" and not tc["error"] for tc in r1["tool_calls"])

            msgs_base = [{"role": "user", "content": "order 10 dishes under 500"}, {"role": "assistant", "content": r1["reply"]}]

            # Bare yes blocked
            r_yes = asyncio.run(run_genie_agent(db, user, msgs_base + [{"role": "user", "content": "yes"}]))
            assert r_yes["cart"]["total_amount"] == hv_total
            assert not any(tc["tool"] == "place_order" and not tc["error"] for tc in r_yes["tool_calls"])

            # Ambiguous message MUST NOT mutate cart
            r_amb = asyncio.run(run_genie_agent(db, user, msgs_base + [{"role": "user", "content": "looks good maybe"}]))
            assert r_amb["cart"]["total_amount"] == hv_total
            assert len(r_amb["tool_calls"]) == 0
            assert "?" in r_amb["reply"]

            # Explicit cancellation MUST NOT place or clear cart silently
            r_no = asyncio.run(run_genie_agent(db, user, msgs_base + [{"role": "user", "content": "no"}]))
            assert r_no["cart"]["total_amount"] == hv_total
            assert len(r_no["tool_calls"]) == 0

            # Exact amount confirmation places once
            r_ok = asyncio.run(run_genie_agent(db, user, msgs_base + [{"role": "user", "content": f"confirm ₹{hv_total}"}]))
            assert any(tc["tool"] == "place_order" and not tc["error"] for tc in r_ok["tool_calls"])
            assert r_ok["cart"]["total_amount"] == 0
    finally:
        db.close()


def test_total_budget_vs_per_dish_and_boundary():
    import asyncio

    db = SessionLocal()
    try:
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            # 1. Quantity exceeds total budget
            u_m, _ = _create_user_record(db, f"budm-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "BM", "Mumbai", "Bandra", "nonveg", [], 300)
            rm = asyncio.run(run_genie_agent(db, u_m, [{"role": "user", "content": "chicken biryani for two under 300"}]))
            assert rm["cart"]["total_amount"] == 0

            # 2. One item within budget
            u_one, _ = _create_user_record(db, f"bud1-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "B1", "Bengaluru", "Indiranagar", "veg", [], 300)
            r1 = asyncio.run(run_genie_agent(db, u_one, [{"role": "user", "content": "order something under 300"}]))
            assert 0 < r1["cart"]["total_amount"] <= 300

            # 3. Explicit per-dish budget allows qty 2 each <= 300
            u_pd, _ = _create_user_record(db, f"budpd-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "BPD", "Bengaluru", "Indiranagar", "veg", [], 500)
            r_pd = asyncio.run(run_genie_agent(db, u_pd, [{"role": "user", "content": "order 2 dishes each under 300"}]))
            assert len(r_pd["cart"]["items"]) > 0
            assert r_pd["cart"]["items"][0]["price"] <= 300
            assert r_pd["cart"]["items"][0]["quantity"] == 2

            # 4. Exact boundary (pick real cheapest open veg dish price in Bengaluru)
            open_ids = [r.id for r in db.query(Restaurant).filter(Restaurant.city == "Bengaluru", Restaurant.is_open == True).all()]
            cheapest = db.query(Dish).filter(Dish.restaurant_id.in_(open_ids), Dish.veg_type == "veg").order_by(Dish.price.asc()).first()
            u_ex, _ = _create_user_record(db, f"budex-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "BEX", "Bengaluru", "Central", "veg", [], cheapest.price)
            r_ex = asyncio.run(run_genie_agent(db, u_ex, [{"role": "user", "content": f"order something under {cheapest.price}"}]))
            assert r_ex["cart"]["total_amount"] <= cheapest.price

            # 5. No suitable item under 20
            u_no, _ = _create_user_record(db, f"budno-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "BNO", "Bengaluru", "Central", "veg", [], 20)
            r_no = asyncio.run(run_genie_agent(db, u_no, [{"role": "user", "content": "order something under 20"}]))
            assert r_no["cart"]["total_amount"] == 0
    finally:
        db.close()


def test_hinglish_and_english_allergen_negations_all_seven():
    import asyncio

    all_allergens = ["dairy", "egg", "gluten", "peanut", "shellfish", "soy", "tree_nut"]
    db = SessionLocal()
    try:
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            for allergen in all_allergens:
                term = allergen.replace("_", " ")
                u, _ = _create_user_record(
                    db, f"neg-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "Neg", "Bengaluru", "Central", "veg", [allergen], 500
                )
                for phrase in (
                    f"teekha veg 300 ke andar bina {term}",
                    f"veg under 300 {term}-free",
                    f"veg under 300 without {term}",
                    f"veg under 300 no {term}",
                    f"veg under 300 allergic to {term}",
                ):
                    res = asyncio.run(run_genie_agent(db, u, [{"role": "user", "content": phrase}]))
                    assert "listed in your allergens" not in res["reply"].lower(), f"False refusal for '{phrase}'"
                    for item in res["cart"]["items"]:
                        assert allergen not in (item.get("allergens") or [])

            # Mixed phrase (negated first, affirmed second) must STILL be refused
            u_mix, _ = _create_user_record(
                db, f"mix-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "Mix", "Bengaluru", "Central", "veg", ["peanut"], 500
            )
            r_mix = asyncio.run(run_genie_agent(db, u_mix, [{"role": "user", "content": "bina peanut, actually give me peanut chikki"}]))
            assert r_mix["cart"]["total_amount"] == 0
            assert "peanut" in r_mix["reply"].lower()
    finally:
        db.close()


def test_concurrent_atomic_confirmation_replay():
    db = SessionLocal()
    try:
        user, _ = _create_user_record(
            db, f"conc-{uuid.uuid4().hex[:8]}@twiggy.test", "Pw123456!", "Conc", "Bengaluru", "MG Road", "nonveg", [], 500
        )
        commerce.add_to_cart(db, user, "D0001", 1)
        conf_id = commerce.preview_order(db, user)["confirmation_id"]
        uid = user.id
    finally:
        db.close()

    def attempt(_idx: int):
        s = SessionLocal()
        try:
            u = s.get(type(user), uid)
            res = commerce.place_order(s, u, conf_id)
            return ("ok", res["order_id"])
        except HTTPException as exc:
            return ("err", exc.status_code)
        finally:
            s.close()

    with ThreadPoolExecutor(max_workers=2) as pool:
        outcomes = list(pool.map(attempt, [0, 1]))

    oks = [o for o in outcomes if o[0] == "ok"]
    errs = [o for o in outcomes if o[0] == "err"]
    assert len(oks) == 1, f"Expected exactly 1 order placed, got {outcomes}"
    assert len(errs) == 1 and errs[0][1] == 400


def test_langgraph_unknown_tool_guard_and_usage_accounting():
    with TestClient(app) as client:
        tok = client.post("/api/eval/token", json={"diet": "veg", "city": "Bengaluru"}).json()["token"]
        h = {"Authorization": f"Bearer {tok}"}

        with patch.object(settings, "OPENROUTER_API_KEY", "sk-or-test-mock"):
            mock_llm = MagicMock()
            mock_llm.bind_tools.return_value = mock_llm
            msg1 = AIMessage(
                content="",
                tool_calls=[{"id": "tc_bad", "name": "nonexistent_evil_tool", "args": {"x": 1}}],
                usage_metadata={"input_tokens": 120, "output_tokens": 25, "total_tokens": 145},
            )
            msg2 = AIMessage(
                content="I couldn't run that unknown tool, but I can search restaurants for you.",
                usage_metadata={"input_tokens": 160, "output_tokens": 20, "total_tokens": 180},
            )
            mock_llm.invoke.side_effect = [msg1, msg2]
            with patch("app.agent.ChatOpenAI", return_value=mock_llm):
                res = client.post("/api/genie/chat", json={"messages": [{"role": "user", "content": "hi"}]}, headers=h)
                assert res.status_code == 200
                data = res.json()
                assert data["input_tokens"] == 280
                assert data["output_tokens"] == 45
                assert data["total_tokens"] == 325
                assert data["estimated_cost_usd"] is None
                assert any(tc["tool"] == "nonexistent_evil_tool" and tc["error"] for tc in data["tool_calls"])

        db = SessionLocal()
        try:
            assert db.query(AgentTrace).filter(AgentTrace.tool_name == "unknown_tool").first() is not None
        finally:
            db.close()
