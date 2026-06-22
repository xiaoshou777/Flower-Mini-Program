from datetime import date, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import get_db
from backend.models import Entry
from backend.schemas import ReminderResponse

router = APIRouter()


@router.get("/reminder", response_model=ReminderResponse)
async def get_reminder(db: AsyncSession = Depends(get_db)):
    yesterday = date.today() - timedelta(days=1)
    result = await db.execute(select(Entry).where(Entry.date == yesterday))
    entry = result.scalar_one_or_none()

    if entry is not None:
        return ReminderResponse(date=yesterday, plan=entry.plan, has_reminder=True)
    else:
        return ReminderResponse(date=yesterday, plan="", has_reminder=False)
