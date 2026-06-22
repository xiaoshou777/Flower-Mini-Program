import logging
from datetime import datetime, timedelta

from apscheduler.schedulers.background import BackgroundScheduler
from sqlalchemy import delete

from backend.database import AsyncSessionLocal
from backend.models import ChatMessage

logger = logging.getLogger(__name__)

_scheduler: BackgroundScheduler | None = None


async def cleanup_old_chat_messages(db=None):
    cutoff = datetime.now() - timedelta(days=90)

    async def _do_cleanup(session):
        result = await session.execute(
            delete(ChatMessage).where(ChatMessage.created_at < cutoff)
        )
        await session.commit()
        deleted = result.rowcount
        logger.info(f"清理了 {deleted} 条过期聊天记录")

    if db is not None:
        await _do_cleanup(db)
    else:
        async with AsyncSessionLocal() as session:
            await _do_cleanup(session)


def schedule_cleanup():
    global _scheduler
    _scheduler = BackgroundScheduler()
    _scheduler.add_job(
        cleanup_old_chat_messages,
        trigger="cron",
        hour=2,
        minute=0,
        id="cleanup_chat",
    )
    _scheduler.start()
    logger.info("聊天记录清理调度器已启动（每天 02:00 执行）")


def shutdown_scheduler():
    global _scheduler
    if _scheduler:
        _scheduler.shutdown(wait=False)
        _scheduler = None
        logger.info("聊天记录清理调度器已关闭")
