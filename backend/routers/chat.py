from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.database import get_db
from backend.models import ChatMessage
from backend.schemas import ChatMessageResponse, ChatRequest
from backend.services.chat_service import generate_chat_stream

router = APIRouter()


@router.post("/chat")
async def chat(body: ChatRequest, db: AsyncSession = Depends(get_db)):
    user_msg = ChatMessage(role="user", content=body.message)
    db.add(user_msg)
    await db.commit()

    stream = generate_chat_stream(body.message, db)

    return StreamingResponse(
        stream,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/chat/history", response_model=list[ChatMessageResponse])
async def get_chat_history(
    limit: int = Query(default=50, ge=1, le=200),
    before_id: int | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    query = select(ChatMessage)
    if before_id is not None:
        query = query.where(ChatMessage.id < before_id)
    query = query.order_by(ChatMessage.created_at.desc()).limit(limit)

    result = await db.execute(query)
    messages = list(result.scalars().all())

    # Return in ascending chronological order for frontend rendering
    messages.reverse()
    return messages
