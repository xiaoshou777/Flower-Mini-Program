from fastapi import FastAPI

from backend.database import Base, engine
from backend.routers import chat, draft, entries, reminder
from backend.services.cleanup import schedule_cleanup, shutdown_scheduler

app = FastAPI(title="小鱼日记 API")


@app.on_event("startup")
async def on_startup():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    schedule_cleanup()


@app.on_event("shutdown")
async def on_shutdown():
    shutdown_scheduler()


app.include_router(entries.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(draft.router, prefix="/api")
app.include_router(reminder.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}
