from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import get_db
from backend.models import Draft, Entry
from backend.schemas import EntryCreate, EntryListResponse, EntryResponse, EntrySearchParams

router = APIRouter()


@router.post("/entries", response_model=EntryResponse, status_code=201)
async def create_entry(body: EntryCreate, db: AsyncSession = Depends(get_db)):
    today = date.today()

    result = await db.execute(select(Entry).where(Entry.date == today))
    if result.scalar_one_or_none() is not None:
        raise HTTPException(status_code=409, detail="今天已经记录过了")

    entry = Entry(date=today, did_today=body.did_today, diary=body.diary, plan=body.plan)
    db.add(entry)

    draft = await db.get(Draft, 1)
    if draft is not None:
        draft.did_today = ""
        draft.diary = ""
        draft.plan = ""

    await db.commit()
    await db.refresh(entry)
    return entry


@router.get("/entries/today", response_model=EntryResponse | None)
async def get_today_entry(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Entry).where(Entry.date == date.today()))
    return result.scalar_one_or_none()


@router.get("/entries", response_model=EntryListResponse)
async def list_entries(
    date_from: date | None = Query(None),
    date_to: date | None = Query(None),
    keyword: str | None = Query(None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    conditions = []
    if date_from is not None:
        conditions.append(Entry.date >= date_from)
    if date_to is not None:
        conditions.append(Entry.date <= date_to)
    if keyword is not None:
        like = f"%{keyword}%"
        conditions.append(or_(Entry.did_today.like(like), Entry.diary.like(like), Entry.plan.like(like)))

    base_query = select(Entry).where(*conditions)

    count_query = select(func.count()).select_from(base_query.subquery())
    total = (await db.execute(count_query)).scalar_one()

    items_query = base_query.order_by(Entry.date.desc()).offset((page - 1) * page_size).limit(page_size)
    items = (await db.execute(items_query)).scalars().all()

    return EntryListResponse(items=list(items), total=total, page=page, page_size=page_size)


@router.get("/entries/latest", response_model=list[EntryResponse])
async def get_latest_entries(
    limit: int = Query(default=100, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Entry).order_by(Entry.date.desc()).limit(limit))
    return result.scalars().all()


@router.get("/entries/{entry_id}", response_model=EntryResponse)
async def get_entry(entry_id: int, db: AsyncSession = Depends(get_db)):
    entry = await db.get(Entry, entry_id)
    if entry is None:
        raise HTTPException(status_code=404, detail="日记不存在")
    return entry
