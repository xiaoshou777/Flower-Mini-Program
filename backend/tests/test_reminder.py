from datetime import date, timedelta


class TestReminder:
    async def test_reminder_when_yesterday_has_entry(self, async_client):
        from backend.main import app
        from backend.database import get_db
        from backend.models import Entry

        yesterday = date.today() - timedelta(days=1)
        async for session in app.dependency_overrides[get_db]():
            session.add(Entry(date=yesterday, did_today="工作", diary="充实", plan="明天跑步"))
            await session.commit()
            break

        resp = await async_client.get("/api/reminder")
        assert resp.status_code == 200
        data = resp.json()
        assert data["has_reminder"] is True
        assert data["plan"] == "明天跑步"
        assert data["date"] == str(yesterday)

    async def test_reminder_when_yesterday_has_no_entry(self, async_client):
        resp = await async_client.get("/api/reminder")
        assert resp.status_code == 200
        data = resp.json()
        assert data["has_reminder"] is False
        assert data["plan"] == ""
        assert data["date"] == str(date.today() - timedelta(days=1))
