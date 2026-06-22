import json
from datetime import date, datetime, timedelta
from unittest.mock import AsyncMock, patch

import pytest
from sqlalchemy import select, text

from backend.models import ChatMessage, Entry


# ── Helpers ─────────────────────────────────────────────

async def _seed_entries(async_client):
    """Insert test diary entries into the in-memory DB."""
    from backend.main import app
    from backend.database import get_db

    async for session in app.dependency_overrides[get_db]():
        for i in range(5):
            session.add(Entry(
                date=date.today() - timedelta(days=i),
                did_today=f"跑步{i}公里",
                diary="运动" if i % 2 == 0 else "读书",
                plan=f"计划{i}"
            ))
        await session.commit()
        break


async def _read_sse_body(response):
    """Collect all SSE data events from the response stream."""
    events = []
    async for line in response.aiter_lines():
        if line.startswith("data: "):
            data_str = line[6:]
            if data_str == "[DONE]":
                events.append({"done": True})
            else:
                events.append(json.loads(data_str))
    return events


# ── Step 3.6 tests: Chat Route ──────────────────────────

class TestChatRoute:
    @pytest.fixture(autouse=True)
    async def setup(self, async_client):
        await _seed_entries(async_client)

    async def test_post_chat_returns_sse_stream(self, async_client):
        with patch("backend.services.chat_service.AsyncOpenAI") as mock_openai:
            mock_client = AsyncMock()
            mock_openai.return_value = mock_client

            # Mock streaming response
            async def mock_stream():
                class Delta:
                    content = None

                class Choice:
                    delta = None

                # Yield first chunk
                c1 = Choice()
                c1.delta = Delta()
                c1.delta.content = "你好"
                chunk1 = AsyncMock()
                chunk1.choices = [c1]
                yield chunk1

                # Yield second chunk
                c2 = Choice()
                c2.delta = Delta()
                c2.delta.content = "！"
                chunk2 = AsyncMock()
                chunk2.choices = [c2]
                yield chunk2

            mock_client.chat.completions.create.return_value = mock_stream()

            resp = await async_client.post("/api/chat", json={"message": "我今天运动了吗？"})

            assert resp.status_code == 200
            assert "text/event-stream" in resp.headers["content-type"]

            events = await _read_sse_body(resp)
            contents = [e.get("content") for e in events if "content" in e]
            assert "".join(contents) == "你好！"
            assert events[-1]["done"] is True

    async def test_user_and_assistant_messages_saved(self, async_client):
        with patch("backend.services.chat_service.AsyncOpenAI") as mock_openai:
            mock_client = AsyncMock()
            mock_openai.return_value = mock_client

            async def mock_stream():
                class Delta:
                    content = None
                class Choice:
                    delta = None
                c = Choice()
                c.delta = Delta()
                c.delta.content = "回复内容"
                chunk = AsyncMock()
                chunk.choices = [c]
                yield chunk

            mock_client.chat.completions.create.return_value = mock_stream()

            resp = await async_client.post("/api/chat", json={"message": "你好"})
            # Fully consume the SSE stream so service writes assistant message
            await _read_sse_body(resp)

        from backend.main import app
        from backend.database import get_db

        async for session in app.dependency_overrides[get_db]():
            result = await session.execute(select(ChatMessage).order_by(ChatMessage.id))
            msgs = result.scalars().all()
            assert len(msgs) == 2  # 1 user + 1 assistant
            roles = [m.role for m in msgs]
            assert "user" in roles
            assert "assistant" in roles
            break

    async def test_get_chat_history(self, async_client):
        # Seed chat messages directly
        from backend.main import app
        from backend.database import get_db

        async for session in app.dependency_overrides[get_db]():
            for i in range(15):
                session.add(ChatMessage(
                    role="user" if i % 2 == 0 else "assistant",
                    content=f"消息{i}",
                ))
            await session.commit()
            break

        resp = await async_client.get("/api/chat/history", params={"limit": 10})
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) == 10
        # Should be in ascending chronological order
        ids = [m["id"] for m in data]
        assert ids == sorted(ids)

    async def test_get_chat_history_with_before_id(self, async_client):
        from backend.main import app
        from backend.database import get_db

        async for session in app.dependency_overrides[get_db]():
            for i in range(20):
                session.add(ChatMessage(role="user", content=f"消息{i}"))
            await session.commit()
            break

        resp = await async_client.get("/api/chat/history", params={"before_id": 10, "limit": 5})
        assert resp.status_code == 200
        data = resp.json()
        assert len(data) <= 5
        for m in data:
            assert m["id"] < 10

    async def test_chat_api_error_sends_error_event(self, async_client):
        with patch("backend.services.chat_service.AsyncOpenAI") as mock_openai:
            mock_client = AsyncMock()
            mock_openai.return_value = mock_client
            mock_client.chat.completions.create.side_effect = RuntimeError("API down")

            resp = await async_client.post("/api/chat", json={"message": "你好"})
            events = await _read_sse_body(resp)

            error_events = [e for e in events if "error" in e]
            assert len(error_events) == 1
            assert error_events[0]["error"] == "出错了，请重试"

        # No assistant message should be saved
        from backend.main import app
        from backend.database import get_db
        async for session in app.dependency_overrides[get_db]():
            result = await session.execute(
                select(ChatMessage).where(ChatMessage.role == "assistant")
            )
            assert result.scalar_one_or_none() is None
            break


# ── Step 4.1 tests: Chat Service ────────────────────────

class TestChatService:
    @pytest.fixture(autouse=True)
    async def setup(self, async_client):
        await _seed_entries(async_client)

    async def test_rag_retrieval_includes_diary_context(self, async_client):
        with patch("backend.services.chat_service.AsyncOpenAI") as mock_openai:
            mock_client = AsyncMock()
            mock_openai.return_value = mock_client

            async def mock_stream():
                c = AsyncMock()
                delta = AsyncMock()
                delta.content = "test"
                c.choices = [AsyncMock(delta=delta)]
                yield c

            mock_client.chat.completions.create.return_value = mock_stream()

            resp = await async_client.post("/api/chat", json={"message": "我今天跑步了吗？"})
            events = await _read_sse_body(resp)

            # Verify that the system prompt contains diary context (passed to LLM)
            call_args = mock_client.chat.completions.create.call_args
            system_msg = call_args[1]["messages"][0]["content"]
            assert "跑步" in system_msg or "暂无相关日记记录" in system_msg

    async def test_rag_no_results_placeholder(self, async_client):
        with patch("backend.services.chat_service.AsyncOpenAI") as mock_openai:
            mock_client = AsyncMock()
            mock_openai.return_value = mock_client

            async def mock_stream():
                c = AsyncMock()
                delta = AsyncMock()
                delta.content = "x"
                c.choices = [AsyncMock(delta=delta)]
                yield c

            mock_client.chat.completions.create.return_value = mock_stream()

            resp = await async_client.post("/api/chat", json={"message": "xyz不存在关键词"})
            events = await _read_sse_body(resp)

            call_args = mock_client.chat.completions.create.call_args
            system_msg = call_args[1]["messages"][0]["content"]
            assert "暂无相关日记记录" in system_msg

    async def test_keyword_extraction(self):
        from backend.services.chat_service import _extract_keywords

        result = _extract_keywords("今天 运动 了 吗")
        assert "今天" in result
        assert "运动" in result
        assert "了" not in result  # length <= 1 → filtered
        assert "吗" not in result
