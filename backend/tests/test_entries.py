from datetime import date, timedelta

import pytest
from sqlalchemy import text
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine


# ── Step 3.1 tests ──────────────────────────────────────

class TestCreateEntry:
    async def test_create_entry_success(self, async_client):
        resp = await async_client.post("/api/entries", json={
            "did_today": "跑步", "diary": "心情不错", "plan": "早起"
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["id"] == 1
        assert data["date"] == str(date.today())
        assert data["did_today"] == "跑步"
        assert data["diary"] == "心情不错"
        assert data["plan"] == "早起"

    async def test_create_duplicate_same_day(self, async_client):
        body = {"did_today": "x", "diary": "y", "plan": "z"}
        r1 = await async_client.post("/api/entries", json=body)
        assert r1.status_code == 201
        r2 = await async_client.post("/api/entries", json=body)
        assert r2.status_code == 409
        assert r2.json()["detail"] == "今天已经记录过了"

    async def test_get_today_when_submitted(self, async_client):
        body = {"did_today": "x", "diary": "y", "plan": "z"}
        await async_client.post("/api/entries", json=body)
        resp = await async_client.get("/api/entries/today")
        assert resp.status_code == 200
        data = resp.json()
        assert data["did_today"] == "x"

    async def test_get_today_when_not_submitted(self, async_client):
        resp = await async_client.get("/api/entries/today")
        assert resp.status_code == 200
        assert resp.json() is None

    async def test_submit_clears_draft(self, async_client):
        # Manually insert a draft row into the in-memory DB
        engine = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)
        # We need to use the same DB as async_client; the test DB is the one from the fixture
        # Instead, we seed the draft through a raw approach: access the app's dependency
        from backend.main import app
        from backend.database import get_db

        # Seed draft into the test database
        async for session in app.dependency_overrides[get_db]():
            await session.execute(
                text("INSERT OR REPLACE INTO drafts (id, did_today, diary, plan) VALUES (1, '草稿1', '草稿2', '草稿3')")
            )
            await session.commit()
            break

        body = {"did_today": "x", "diary": "y", "plan": "z"}
        await async_client.post("/api/entries", json=body)

        async for session in app.dependency_overrides[get_db]():
            result = await session.execute(text("SELECT did_today, diary, plan FROM drafts WHERE id = 1"))
            row = result.fetchone()
            assert row[0] == ""
            assert row[1] == ""
            assert row[2] == ""
            break

        await engine.dispose()

    async def test_empty_field_rejected(self, async_client):
        resp = await async_client.post("/api/entries", json={
            "did_today": "", "diary": "y", "plan": "z"
        })
        assert resp.status_code == 422


# ── Step 3.2 tests ──────────────────────────────────────

class TestListEntries:
    @pytest.fixture(autouse=True)
    async def setup_data(self, async_client):
        from backend.main import app
        from backend.database import get_db
        from backend.models import Entry

        async for session in app.dependency_overrides[get_db]():
            for i in range(5):
                session.add(Entry(
                    date=date.today() - timedelta(days=i),
                    did_today=f"第{i}记录",
                    diary="运动" if i % 2 == 0 else "读书",
                    plan=f"计划{i}"
                ))
            await session.commit()
            break

    async def test_list_all(self, async_client):
        resp = await async_client.get("/api/entries")
        assert resp.status_code == 200
        data = resp.json()
        assert data["total"] == 5
        assert len(data["items"]) == 5
        dates = [item["date"] for item in data["items"]]
        assert dates == sorted(dates, reverse=True)

    async def test_date_filter(self, async_client):
        today = str(date.today())
        resp = await async_client.get("/api/entries", params={
            "date_from": today, "date_to": today
        })
        data = resp.json()
        assert data["total"] == 1
        assert data["items"][0]["date"] == today

    async def test_keyword_filter(self, async_client):
        resp = await async_client.get("/api/entries", params={"keyword": "运动"})
        data = resp.json()
        assert data["total"] >= 2
        for item in data["items"]:
            texts = item["did_today"] + item["diary"] + item["plan"]
            assert "运动" in texts

    async def test_pagination_page1(self, async_client):
        resp = await async_client.get("/api/entries", params={"page": 1, "page_size": 2})
        data = resp.json()
        assert data["total"] == 5
        assert len(data["items"]) == 2
        assert data["page"] == 1

    async def test_pagination_page3(self, async_client):
        resp = await async_client.get("/api/entries", params={"page": 3, "page_size": 2})
        data = resp.json()
        assert len(data["items"]) == 1

    async def test_invalid_page_size(self, async_client):
        resp = await async_client.get("/api/entries", params={"page_size": 0})
        assert resp.status_code == 422


# ── Step 3.3 tests ──────────────────────────────────────

class TestLatestAndGetById:
    @pytest.fixture(autouse=True)
    async def setup_data(self, async_client):
        from backend.main import app
        from backend.database import get_db
        from backend.models import Entry

        async for session in app.dependency_overrides[get_db]():
            for i in range(5):
                session.add(Entry(
                    date=date.today() - timedelta(days=i),
                    did_today=f"day{i}", diary="x", plan="y"
                ))
            await session.commit()
            break

    async def test_latest_limit_3(self, async_client):
        resp = await async_client.get("/api/entries/latest", params={"limit": 3})
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 3

    async def test_latest_limit_exceeds_max(self, async_client):
        resp = await async_client.get("/api/entries/latest", params={"limit": 200})
        assert resp.status_code == 422

    async def test_get_by_id_exists(self, async_client):
        resp = await async_client.get("/api/entries/1")
        assert resp.status_code == 200
        assert resp.json()["id"] == 1

    async def test_get_by_id_not_found(self, async_client):
        resp = await async_client.get("/api/entries/99999")
        assert resp.status_code == 404
        assert resp.json()["detail"] == "日记不存在"
