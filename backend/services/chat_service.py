import json
import re
from datetime import datetime

from openai import AsyncOpenAI
from sqlalchemy import and_, or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from backend.config import API_KEY, BASE_URL, MODEL_ID
from backend.models import ChatMessage, Entry


def _extract_keywords(message: str) -> list[str]:
    words = re.split(r"[\s，,。！!？?；;：:、·\.\"\'\(\)（）\[\]【】{}　]+", message)
    return [w for w in words if len(w) > 1]


async def _search_entries(db: AsyncSession, keywords: list[str]) -> list[Entry]:
    if not keywords:
        result = await db.execute(
            select(Entry).order_by(Entry.date.desc()).limit(10)
        )
        return list(result.scalars().all())

    # Build OR conditions per keyword across 3 text fields
    conditions = []
    for kw in keywords:
        like = f"%{kw}%"
        conditions.append(
            or_(Entry.did_today.like(like), Entry.diary.like(like), Entry.plan.like(like))
        )

    result = await db.execute(select(Entry).where(or_(*conditions)))
    entries = list(result.scalars().all())

    # Sort by match degree: keyword hits desc, then field hits desc, then date desc
    def score(e: Entry) -> tuple[int, int, str]:
        kw_hits = 0
        field_hits = 0
        texts = [e.did_today, e.diary, e.plan]
        for kw in keywords:
            for t in texts:
                if kw in t:
                    kw_hits += 1
                    field_hits += 1
        return (-kw_hits, -field_hits, "")

    entries.sort(key=score)
    return entries[:10]


async def generate_chat_stream(message: str, db: AsyncSession):
    keywords = _extract_keywords(message)
    entries = await _search_entries(db, keywords)

    if entries:
        entry_lines = []
        for e in entries:
            entry_lines.append(
                f"[{e.date.isoformat()}] 做了什么：{e.did_today} | 日记：{e.diary} | 计划：{e.plan}"
            )
        diary_context = "\n".join(entry_lines)
    else:
        diary_context = "暂无相关日记记录"

    system_prompt = (
        "你是一个贴心的日记助手。以下是用户最近的日记记录：\n"
        f"{diary_context}\n\n"
        "请基于这些日记内容回答用户的问题。如果日记中没有相关信息，请诚实告知。"
        "不要编造内容。回答使用中文，语气温暖友好。"
    )

    client = AsyncOpenAI(api_key=API_KEY, base_url=BASE_URL)

    full_response = ""

    try:
        stream = await client.chat.completions.create(
            model=MODEL_ID,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": message},
            ],
            stream=True,
        )

        async for chunk in stream:
            delta = chunk.choices[0].delta
            if delta.content:
                full_response += delta.content
                yield f"data: {json.dumps({'content': delta.content})}\n\n"

        yield "data: [DONE]\n\n"

        assistant_msg = ChatMessage(role="assistant", content=full_response)
        db.add(assistant_msg)
        await db.commit()

    except Exception:
        yield f"data: {json.dumps({'error': '出错了，请重试'})}\n\n"
