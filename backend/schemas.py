from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


# ── Entry ──────────────────────────────────────────────

class EntryCreate(BaseModel):
    did_today: str = Field(..., min_length=1)
    diary: str = Field(..., min_length=1)
    plan: str = Field(..., min_length=1)


class EntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    date: date
    did_today: str
    diary: str
    plan: str
    created_at: datetime
    updated_at: datetime


class EntryListResponse(BaseModel):
    items: list[EntryResponse]
    total: int
    page: int
    page_size: int


# ── Entry Search ───────────────────────────────────────

class EntrySearchParams(BaseModel):
    date_from: Optional[date] = None
    date_to: Optional[date] = None
    keyword: Optional[str] = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)


# ── Chat ───────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role: str
    content: str
    created_at: datetime


# ── Draft ──────────────────────────────────────────────

class DraftUpdate(BaseModel):
    did_today: str = ""
    diary: str = ""
    plan: str = ""


class DraftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    did_today: str
    diary: str
    plan: str
    updated_at: datetime


# ── Reminder ───────────────────────────────────────────

class ReminderResponse(BaseModel):
    date: date
    plan: str
    has_reminder: bool
