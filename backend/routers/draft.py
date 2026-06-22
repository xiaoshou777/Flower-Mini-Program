from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import get_db
from backend.models import Draft
from backend.schemas import DraftResponse, DraftUpdate

router = APIRouter()


@router.get("/draft", response_model=DraftResponse)
async def get_draft(db: AsyncSession = Depends(get_db)):
    draft = await db.get(Draft, 1)
    if draft is None:
        draft = Draft(id=1, did_today="", diary="", plan="")
        db.add(draft)
        await db.commit()
        await db.refresh(draft)
    return draft


@router.put("/draft", response_model=DraftResponse)
async def save_draft(body: DraftUpdate, db: AsyncSession = Depends(get_db)):
    draft = await db.get(Draft, 1)
    if draft is None:
        draft = Draft(id=1)
        db.add(draft)

    draft.did_today = body.did_today
    draft.diary = body.diary
    draft.plan = body.plan
    await db.commit()
    await db.refresh(draft)
    return draft
