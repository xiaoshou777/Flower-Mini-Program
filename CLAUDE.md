# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

小鱼日记 — 轻量化个人日常记录 Web 应用。核心功能：每日三记（今天做了什么、一句话日记、明天想干什么）+ 小鱼 emoji 游动可视化 + 基于 DeepSeek API 的 RAG 聊天问答。单用户、本地运行、无需登录。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite + Tailwind CSS |
| 后端 | FastAPI + Python 3.12 + Uvicorn |
| 数据库 | SQLite + SQLAlchemy |
| AI | DeepSeek v4-pro (stream=True, SSE 流式输出) |

## 关键设计决策

- **三栏布局**：录入区(左 25%) / 小鱼区(中 40%) / 聊天区(右 35%)，各自内部滚动
- **前端仅缓存最新 100 条**日记供小鱼渲染，超出不显示；后端永久保留全部数据
- **聊天**：RAG 检索日记条目作为上下文 → DeepSeek API 流式返回。失败时气泡显示"出错了，请重试"。历史保留三个月后定时清理
- **小鱼**：emoji 随机选取（🐟🐠🐡🦈🐳🐋🎏），CSS transform 驱动游动，点击弹出模态框查看当天三记
- **提醒**：次日打开页面时顶部横幅显示昨天的"明天想干什么"，无浏览器通知
- **草稿**：后端 drafts 表单行 upsert，页面刷新可恢复，提交后自动清除
- **无鉴权**：单用户本地工具，API Key 仅用于 DeepSeek 调用，从 `.env` 加载

## 开发命令

```bash
# 后端
cd backend
pip install fastapi uvicorn sqlalchemy python-dotenv openai
uvicorn main:app --reload --port 8000

# 前端
cd frontend
npm install
npm run dev        # Vite dev server + proxy /api → localhost:8000
```

## 测试命令

```bash
# 后端
cd backend
pip install pytest pytest-asyncio httpx
pytest

# 前端
cd frontend
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
npx vitest run
```

## 项目结构（待创建）

```
backend/
├── main.py              # FastAPI 入口
├── config.py            # .env 加载 + 配置
├── database.py          # SQLAlchemy engine + session
├── models.py            # Entry, ChatMessage, Draft
├── schemas.py           # Pydantic 请求/响应模型
├── routers/             # entries, chat, draft, reminder
├── services/
│   ├── chat_service.py  # RAG 检索 + DeepSeek API 调用
│   └── cleanup.py       # 聊天记录定期清理
└── data/
    └── fish.db          # SQLite 数据库文件（gitignore）

frontend/
├── vite.config.ts       # 含 /api 代理配置
├── tailwind.config.js
└── src/
    ├── api/client.ts    # fetch 封装
    ├── components/      # ReminderBanner, InputPanel, FishTank, Fish, EntryModal, ChatPanel, MessageList, ChatInput, SearchPanel
    ├── hooks/           # useEntries, useChat, useDraft
    └── types/index.ts
```

## 关键 API 端点

| 方法 | 路径 | 用途 |
|------|------|------|
| `POST` | `/api/entries` | 提交每日三记（同一天不可重复） |
| `GET` | `/api/entries/latest?limit=100` | 小鱼区数据源 |
| `GET` | `/api/entries?date_from=&date_to=&keyword=&page=` | 日记搜索 |
| `POST` | `/api/chat` | SSE 流式聊天 |
| `GET` | `/api/draft` / `PUT` `/api/draft` | 草稿读写 |
| `GET` | `/api/reminder` | 今日提醒 |

## 数据库表

- `entries`: id, date(UNIQUE), did_today, diary, plan, created_at, updated_at
- `chat_messages`: id, role(user/assistant), content, created_at
- `drafts`: id(=1 单行), did_today, diary, plan, updated_at

## 环境变量 (.env)

- `API_KEY` — DeepSeek API Key
- `MODEL_ID` — `deepseek-v4-pro`
- `BASE_URL` — `https://api.deepseek.com`

`.env` 应加入 `.gitignore`。

## 重要提示

- 写任何代码前必须完整阅读 memory-bank/architecture.md
- 写任何代码前必须完整阅读 memory-bank/design-document.md
- 每完成一个重大功能或里程碑后，必须更新 memory-bank/architecture.md