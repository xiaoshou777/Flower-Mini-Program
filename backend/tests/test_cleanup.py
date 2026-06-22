from datetime import datetime, timedelta

import pytest
from freezegun import freeze_time
from sqlalchemy import select

from backend.database import Base
from backend.models import ChatMessage
from backend.services.cleanup import cleanup_old_chat_messages


def make_msg(role="user", content="test", created_at=None):
    return ChatMessage(role=role, content=content, created_at=created_at)


@pytest.fixture
async def db_session():
    from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

    engine = create_async_engine("sqlite+aiosqlite:///:memory:", echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    test_session = async_sessionmaker(engine, expire_on_commit=False)
    async with test_session() as session:
        yield session

    await engine.dispose()


@pytest.mark.asyncio
async def test_cleanup_removes_expired_messages(db_session):
    """2 of 5 messages are 100 days old → deleted; 3 are recent → kept."""
    now = datetime(2026, 6, 7, 12, 0, 0)
    old = now - timedelta(days=100)
    recent = now - timedelta(days=10)

    db_session.add_all([
        make_msg(content="old 1", created_at=old),
        make_msg(content="old 2", created_at=old - timedelta(days=5)),
        make_msg(content="recent 1", created_at=recent),
        make_msg(content="recent 2", created_at=now - timedelta(days=1)),
        make_msg(content="recent 3", created_at=now),
    ])
    await db_session.commit()

    with freeze_time(now):
        await cleanup_old_chat_messages(db=db_session)

    result = await db_session.execute(select(ChatMessage).order_by(ChatMessage.id))
    remaining = result.scalars().all()
    contents = {m.content for m in remaining}
    assert contents == {"recent 1", "recent 2", "recent 3"}
    assert len(remaining) == 3


@pytest.mark.asyncio
async def test_cleanup_no_expired_messages(db_session):
    """All messages are recent → 0 deleted."""
    now = datetime(2026, 6, 7, 12, 0, 0)
    db_session.add_all([
        make_msg(content="msg 1", created_at=now - timedelta(days=5)),
        make_msg(content="msg 2", created_at=now - timedelta(days=1)),
    ])
    await db_session.commit()

    with freeze_time(now):
        await cleanup_old_chat_messages(db=db_session)

    result = await db_session.execute(select(ChatMessage))
    remaining = result.scalars().all()
    assert len(remaining) == 2


@pytest.mark.asyncio
async def test_cleanup_all_expired_messages(db_session):
    """All messages are > 90 days old → all deleted, table empty."""
    now = datetime(2026, 6, 7, 12, 0, 0)
    db_session.add_all([
        make_msg(content="old 1", created_at=now - timedelta(days=91)),
        make_msg(content="old 2", created_at=now - timedelta(days=120)),
        make_msg(content="old 3", created_at=now - timedelta(days=200)),
    ])
    await db_session.commit()

    with freeze_time(now):
        await cleanup_old_chat_messages(db=db_session)

    result = await db_session.execute(select(ChatMessage))
    remaining = result.scalars().all()
    assert len(remaining) == 0
