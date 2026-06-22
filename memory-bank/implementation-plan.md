# 小鱼日记 — 实施计划

> 本文档为 AI 开发者提供分步实施指令。每一步小而具体，包含验证测试，不含任何代码。

---

## 阶段 1：项目脚手架

### 步骤 1.1 — 初始化后端项目

**任务**：
1. 在项目根目录创建 `backend/` 目录
2. 在 `backend/` 下创建 `routers/`、`services/`、`data/` 三个子目录
3. 在 `backend/` 下创建空的 `__init__.py`，在 `routers/` 和 `services/` 下也各创建空的 `__init__.py`
4. 创建 `backend/requirements.txt`，包含以下依赖及版本下限：`fastapi>=0.115.0`、`uvicorn[standard]>=0.32.0`、`sqlalchemy[asyncio]>=2.0.0`、`aiosqlite>=0.20.0`、`python-dotenv>=1.0.0`、`openai>=1.50.0`、`apscheduler>=3.10.0`
5. 安装依赖：`pip install -r backend/requirements.txt`
6. 创建最小 `backend/main.py`：仅包含 FastAPI 实例创建和 `GET /api/health` 端点（返回 `{"status": "ok"}`），不涉及数据库和路由挂载（后续步骤再扩展此文件）

**验证**：
- 运行 `python -c "import fastapi; import uvicorn; import sqlalchemy; import aiosqlite; import dotenv; import openai; import apscheduler; print('OK')"`，输出 `OK` 且无报错
- 运行 `uvicorn backend.main:app --port 8000`，访问 `http://localhost:8000/api/health`，返回 200 和 `{"status": "ok"}`

---

### 步骤 1.2 — 初始化前端项目

**任务**：
1. 在项目根目录下使用 Vite 创建 React + TypeScript 项目，项目目录名为 `frontend`
2. 安装 Tailwind CSS v3 并完成初始化（生成 `tailwind.config.js`，在 CSS 入口文件中注入 `@tailwind base/components/utilities` 指令）
3. 安装前端运行依赖：`react@18`、`react-dom@18`
4. 在 `package.json` 中确认 `dev` 脚本为 `vite`

**验证**：
- 运行 `npm run dev`，浏览器访问 `http://localhost:5173`，能看到 Vite + React 默认欢迎页
- 在 `App.tsx` 中写一个带有 Tailwind class（如 `className="text-red-500"`）的元素，浏览器中确认样式生效

---

### 步骤 1.3 — 配置 Vite 代理

**任务**：
1. 编辑 `frontend/vite.config.ts`，添加开发服务器代理规则：将所有 `/api` 开头的请求转发到 `http://localhost:8000`

**验证**：
- 确认后端已按步骤 1.1 启动（`uvicorn backend.main:app --port 8000`）
- 前端 `fetch('/api/health')` 能成功拿到 `{"status": "ok"}`，且浏览器 Network 面板显示请求 URL 仍是 `/api/health`（无跨域错误）

---

### 步骤 1.4 — 安装测试依赖

**任务**：
1. 在 `backend/requirements.txt` 中追加测试依赖：`pytest>=8.0.0`、`pytest-asyncio>=0.24.0`、`httpx>=0.28.0`、`freezegun>=1.5.0`
2. 安装测试依赖：`pip install -r backend/requirements.txt`
3. 在 `frontend/` 目录下安装前端测试依赖：`npm install -D vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom msw`
4. 在 `frontend/vite.config.ts` 中追加 Vitest 配置：test 环境设为 `jsdom`，globals 设为 `true`，setup 文件路径指向 `src/test-setup.ts`
5. 创建 `frontend/src/test-setup.ts`，内容为导入 `@testing-library/jest-dom` 以扩展 expect 断言

**验证**：
- 后端：运行 `pytest --version`，输出版本号无报错
- 前端：运行 `npx vitest --version`，输出版本号无报错
- 前端：运行 `npx vitest run`（无测试文件时），提示 "No test files found" 而非配置错误

---

## 阶段 2：后端基础设施

### 步骤 2.1 — 配置管理 (config.py)

**任务**：
1. 创建 `backend/config.py`
2. 使用 `python-dotenv` 从项目根目录的 `.env` 文件加载环境变量
3. 读取并导出三个配置项：`API_KEY`、`MODEL_ID`（默认值 `"deepseek-v4-pro"`）、`BASE_URL`（默认值 `"https://api.deepseek.com"`）
4. 读取并导出数据库文件路径，默认为 `backend/data/fish.db`（使用相对于 `config.py` 所在目录的路径计算，确保无论从哪个目录启动都能正确定位）

**验证**：
- 编写并运行一个临时脚本：调用 config 模块，打印四个配置值，确认与 `.env` 内容一致

---

### 步骤 2.2 — 数据库引擎与会话 (database.py)

**任务**：
1. 创建 `backend/database.py`
2. 使用 SQLAlchemy 异步引擎创建 SQLite 连接，连接字符串协议为 `sqlite+aiosqlite:///`，路径指向 config 中定义的数据库文件位置
3. 创建 `async_sessionmaker` 作为异步会话工厂，配置 `expire_on_commit=False`
4. 创建 `Base = declarative_base()` 供模型继承
5. 实现 `async get_db()` 异步依赖注入函数：使用 `async with` 管理会话生命周期，yield 会话后自动关闭

**验证**：
- 编写临时异步测试脚本：调用 `async for db in get_db()` 获取会话，执行 `SELECT 1`，确认数据库连接正常
- 检查 `backend/data/` 目录下是否生成了 `fish.db` 文件

---

### 步骤 2.3 — ORM 模型定义 (models.py)

**任务**：
1. 创建 `backend/models.py`，从 `database.py` 导入 `Base`
2. 定义 `Entry` 模型（表名 `entries`），包含 6 个字段：
   - `id`: Integer, 主键, 自增
   - `date`: Date, 非空, 唯一索引
   - `did_today`: Text, 非空
   - `diary`: Text, 非空
   - `plan`: Text, 非空
   - `created_at`: DateTime, 默认当前时间
   - `updated_at`: DateTime, 默认当前时间，更新时自动刷新
3. 定义 `ChatMessage` 模型（表名 `chat_messages`），包含 4 个字段：
   - `id`: Integer, 主键, 自增
   - `role`: String(16), 非空，仅允许 `"user"` 或 `"assistant"`
   - `content`: Text, 非空
   - `created_at`: DateTime, 默认当前时间，建索引
4. 定义 `Draft` 模型（表名 `drafts`），包含 5 个字段：
   - `id`: Integer, 主键，固定为 1（单行设计）
   - `did_today`: Text, 默认空字符串
   - `diary`: Text, 默认空字符串
   - `plan`: Text, 默认空字符串
   - `updated_at`: DateTime, 默认当前时间

**验证**：
- 编写临时脚本：调用 `Base.metadata.create_all(engine)`，确认三张表在 SQLite 中创建成功
- 使用 SQLite 命令行或 DB Browser 检查表结构，确认字段类型和约束与需求一致

---

### 步骤 2.4 — Pydantic Schema 定义 (schemas.py)

**任务**：
1. 创建 `backend/schemas.py`
2. 定义以下 Pydantic v2 模型：

**条目相关**：
- `EntryCreate`: did_today(str)、diary(str)、plan(str) 三个必填字段，每个字段最小长度 1
- `EntryResponse`: 包含 Entry 全部字段 + id + date + created_at，配置 `model_config = ConfigDict(from_attributes=True)`
- `EntryListResponse`: 包含 `items: list[EntryResponse]` + `total: int` + `page: int` + `page_size: int`

**聊天相关**：
- `ChatRequest`: message(str) 必填，最小长度 1
- `ChatMessageResponse`: id(int)、role(str)、content(str)、created_at(datetime)，配置 `from_attributes=True`

**草稿相关**：
- `DraftUpdate`: did_today(str, 默认 "")、diary(str, 默认 "")、plan(str, 默认 "")
- `DraftResponse`: 包含 Draft 全部字段，配置 `from_attributes=True`

**提醒相关**：
- `ReminderResponse`: date(date)、plan(str)、has_reminder(bool)

**搜索参数**：
- `EntrySearchParams`: date_from(可选 date)、date_to(可选 date)、keyword(可选 str)、page(int, 默认 1, ge=1)、page_size(int, 默认 20, ge=1, le=100)

**验证**：
- 编写临时测试脚本（不依赖 FastAPI，纯 Pydantic 单元测试）：
  - 用合法数据创建 `EntryCreate`，确认验证通过
  - 用空字符串创建 `EntryCreate`，确认抛出 `ValidationError`
  - 测试 `EntrySearchParams` 默认值：不传参数时 page=1, page_size=20
  - 测试 `page_size` 边界：传 0 应报错，传 101 应报错

---

### 步骤 2.5 — 扩展 FastAPI 应用入口 (main.py)

**任务**：
1. 在步骤 1.1 创建的 `backend/main.py` 基础上扩展：
   - 为 FastAPI 实例设置 `title="小鱼日记 API"`
   - 在应用启动事件 (`@app.on_event("startup")`) 中使用异步引擎调用 `Base.metadata.create_all` 自动建表（注意：需使用 `run_sync` 包裹同步的 create_all，因为 SQLAlchemy 的 create_all 是同步方法）
   - 从 `database.py` 导入 `get_db`
2. 创建四个占位路由文件（每个文件只创建一个 `APIRouter` 实例，路由函数后续步骤补充），在 `main.py` 中挂载：
   - `routers/entries.py` → prefix `/api`
   - `routers/chat.py` → prefix `/api`
   - `routers/draft.py` → prefix `/api`
   - `routers/reminder.py` → prefix `/api`
3. 健康检查端点已在步骤 1.1 创建，确认其仍正常工作

**验证**：
- 运行 `uvicorn backend.main:app --port 8000`
- 浏览器访问 `http://localhost:8000/docs`，确认 Swagger 文档页面正常显示，且能列出 health 端点和四个路由模块的占位
- 请求 `GET /api/health`，确认返回 200 和 `{"status": "ok"}`

---

## 阶段 3：后端路由实现

### 步骤 3.1 — 日记创建 + 今日查询路由

**任务**：
1. 在 `routers/entries.py` 中实现两个端点：

**`POST /api/entries`**：
- 接收 `EntryCreate` JSON body
- 获取当前日期（当地时间），查询 entries 表今日是否已有记录
- 如已有记录，返回 HTTP 409，body 为 `{"detail": "今天已经记录过了"}`
- 如无记录，创建新 Entry 写入数据库，同时删除 drafts 表中的草稿（草稿 id=1 的那行重置为空字符串）
- 返回 HTTP 201 + `EntryResponse`

**`GET /api/entries/today`**：
- 查询 entries 表中 date 等于今日日期的记录
- 如存在返回 200 + `EntryResponse`，如不存在返回 200 + `null`

**验证**：
- 编写 pytest 测试（使用 FastAPI TestClient + 内存 SQLite）：
  - 测试 1：`POST /api/entries` 合法数据 → 返回 201，响应体包含 id、date、内容
  - 测试 2：同一天再次 `POST` → 返回 409
  - 测试 3：`GET /api/entries/today` 已提交的日期 → 返回 200 + 完整记录
  - 测试 4：`GET /api/entries/today` 未提交的日期 → 返回 200 + null
  - 测试 5：提交日记后草稿被清空 → 查询 draft 表，三字段均为空字符串
  - 测试 6：必填字段为空字符串 → 返回 422

---

### 步骤 3.2 — 日记列表查询路由

**任务**：
1. 在 `routers/entries.py` 中实现 `GET /api/entries`

查询参数：
- `date_from` (可选, date 格式)
- `date_to` (可选, date 格式)
- `keyword` (可选, str)
- `page` (int, 默认 1, ≥1)
- `page_size` (int, 默认 20, 1~100)

逻辑：
- 从 entries 表查询，默认按 date 降序排列
- 如传入 date_from，筛选 date ≥ date_from
- 如传入 date_to，筛选 date ≤ date_to
- 如传入 keyword，对 did_today、diary、plan 三个字段做模糊匹配（LIKE %keyword%），三个字段任一匹配即可
- 统计符合条件的总数 total
- 计算 OFFSET = (page - 1) * page_size，LIMIT = page_size
- 返回 `EntryListResponse`（items + total + page + page_size）

**验证**：
- 测试 1：写入 5 条测试数据（不同日期），不带参数查询 → 返回 5 条，按日期降序
- 测试 2：`?date_from=2026-01-01&date_to=2026-01-31` → 仅返回范围内的记录
- 测试 3：`?keyword=运动` → 仅返回三字段中任一包含"运动"的记录
- 测试 4：`?page=1&page_size=2` → 返回第 1 页 2 条 + total=5
- 测试 5：`?page=3&page_size=2` → 返回第 3 页 1 条
- 测试 6：`?page_size=0` → 返回 422

---

### 步骤 3.3 — 日记获取最新 + 单条详情路由

**任务**：
1. 在 `routers/entries.py` 中实现两个端点：

**`GET /api/entries/latest`**：
- 查询参数 `limit`（int, 默认 100, 范围 1~100）
- 按 date 降序返回最近 N 条记录
- 返回 `list[EntryResponse]`

**`GET /api/entries/{id}`**：
- 根据主键 id 查询单条记录
- 存在返回 200 + `EntryResponse`，不存在返回 404

**验证**：
- 测试 1：最新查询 `?limit=3` → 返回最近 3 条
- 测试 2：最新查询 `?limit=200` → 返回 422（超出范围）
- 测试 3：`GET /api/entries/1` 存在 → 200
- 测试 4：`GET /api/entries/99999` 不存在 → 404

---

### 步骤 3.4 — 草稿路由

**任务**：
1. 在 `routers/draft.py` 中实现两个端点：

**`GET /api/draft`**：
- 查询 drafts 表中 id=1 的行
- 如行不存在（首次），创建一行全空字符串的草稿
- 返回 `DraftResponse`

**`PUT /api/draft`**：
- 接收 `DraftUpdate` JSON body
- upsert id=1 的行（不存在则创建，存在则更新）
- 更新 `updated_at` 为当前时间
- 返回更新后的 `DraftResponse`

**验证**：
- 测试 1：全新环境 `GET /api/draft` → 返回 200 + 三个空字符串字段
- 测试 2：`PUT /api/draft` 写入内容 → 返回 200 + 写入的内容
- 测试 3：再次 `GET /api/draft` → 返回上一步写入的内容（确认持久化）
- 测试 4：`PUT /api/draft` 仅更新 plan 字段 → did_today 和 diary 保持原值
- 测试 5：`PUT /api/draft` 空 body → 三个字段被清空为空字符串

---

### 步骤 3.5 — 提醒路由

**任务**：
1. 在 `routers/reminder.py` 中实现 `GET /api/reminder`
2. 计算昨天的日期：`date.today() - timedelta(days=1)`
3. 查询 entries 表中 date 等于昨天的记录
4. 如存在该记录：
   - 返回 200，body 为 `{"date": "昨天日期", "plan": "该记录的plan字段值", "has_reminder": true}`
5. 如不存在（昨天没有记录）：
   - 返回 200，body 为 `{"date": "昨天日期", "plan": "", "has_reminder": false}`

**验证**：
- 测试 1：昨天有记录（在测试库中插入一条 date=昨天 的记录）→ has_reminder=true, plan 有内容
- 测试 2：昨天无记录 → has_reminder=false, plan 为空字符串

---

### 步骤 3.6 — 聊天路由（仅负责 SSE 转发）

**任务**：
1. 在 `routers/chat.py` 中实现两个端点：

**`POST /api/chat`**：
- 接收 `ChatRequest` JSON body（含 message 字段）
- 将用户消息存入 chat_messages 表（role="user"，使用 `await db.add()` + `await db.commit()`）
- 调用 `services/chat_service.py` 中的 `generate_chat_stream()` 异步生成器，传入用户消息和数据库会话
- 用 FastAPI 的 `StreamingResponse` 返回生成器，media_type 设为 `"text/event-stream"`
- 设置 SSE 响应头：`Cache-Control: no-cache`、`Connection: keep-alive`、`X-Accel-Buffering: no`
- **注意：路由只负责 SSE 分片转发，不拼接字符串。AI 回复的完整文本拼接和入库由 Service 层在生成器内部完成。**

**`GET /api/chat/history`**：
- 查询参数：`limit`（int, 默认 50, 范围 1~200）、`before_id`（可选 int, 游标分页）
- 如传入 before_id，查询 id < before_id 的消息
- 按 created_at 降序排列，LIMIT = limit
- 返回 `list[ChatMessageResponse]`（按时间正序排列，方便前端直接渲染）

**验证**：
- 测试 1：`POST /api/chat` 发送消息 → 返回 200，Content-Type 为 `text/event-stream`，响应体包含 SSE 格式数据（`data: {...}\n\n`）
- 测试 2：流式响应结束后查 chat_messages 表 → user 消息和 assistant 消息各一条，assistant 消息 content 为完整回复文本
- 测试 3：`GET /api/chat/history?limit=10` → 返回最近 10 条消息，按时间正序
- 测试 4：`GET /api/chat/history?before_id=50&limit=5` → 返回 id<50 的最近 5 条消息
- 测试 5：DeepSeek API 不可用时（mock 异常）→ SSE 流中返回 error 事件，chat_messages 表中仅有 user 消息（无 assistant 消息）

---

## 阶段 4：后端服务层

### 步骤 4.1 — 聊天服务 (chat_service.py)

**任务**：
1. 创建 `backend/services/chat_service.py`
2. 实现 `generate_chat_stream(message: str, db: AsyncSession)` 异步生成器函数。**此函数承担三个职责：RAG 检索、LLM 流式调用、完整回复入库。**

**RAG 检索部分**：
- 对用户消息做关键词提取（简单分词：按空格和常见标点切分，过滤长度 ≤1 的词）
- 用提取的关键词构造多个 `LIKE` 条件，每个关键词对 did_today、diary、plan 三个字段做模糊匹配
- 匹配度排序规则：**同时命中多个关键词 + 命中多个字段的条目优先**。具体：
  - 优先按命中关键词数量降序（3 个关键词都命中 > 命中 2 个 > 命中 1 个）
  - 同等关键词命中数下，按命中字段数量降序（3 个字段都命中 > 命中 2 个 > 命中 1 个）
  - 同等匹配度下，按日期降序（最新的在前）
- 返回排序后的前 10 条匹配条目
- 将匹配条目格式化为文本片段，每条包含日期和三记内容
- 检索无结果时，文本部分填充"暂无相关日记记录"

**LLM 调用 + 入库部分**：
- 使用 `openai` SDK 创建异步客户端（base_url 和 api_key 从 config 取）
- 构造 messages：
  - system: "你是一个贴心的日记助手。以下是用户最近的日记记录：{检索到的条目文本}。请基于这些日记内容回答用户的问题。如果日记中没有相关信息，请诚实告知。不要编造内容。回答使用中文，语气温暖友好。"
  - user: 用户的消息原文
- 调用 `client.chat.completions.create()`，model 使用 config 中的 MODEL_ID，`stream=True`
- 创建空字符串 `full_response = ""`
- 遍历 stream 的 chunk，提取 `delta.content`：
  - 如 content 非空：追加到 `full_response`，用 SSE 格式 `data: {"content": "片段"}\n\n` yield 出去
- 流正常结束后：yield `data: [DONE]\n\n`，然后将 `full_response` 作为一条 role="assistant" 的消息写入 chat_messages 表并 commit
- 整个 try/except 包裹：LLM 调用异常时 yield `data: {"error": "出错了，请重试"}\n\n`，**不**写入 assistant 消息

**验证**：
- 编写异步单元测试（mock DeepSeek API 调用，使用内存 SQLite）：
  - 测试 1：RAG 检索命中 → 验证生成器产生 SSE 格式的 content 事件，且系统指令中包含匹配的日记内容
  - 测试 2：多条记录匹配度不同 → 验证返回顺序按匹配度 + 日期排序（高匹配度在前）
  - 测试 3：RAG 检索无结果 → system prompt 中日记内容部分显示"暂无相关日记记录"
  - 测试 4：流正常结束 → chat_messages 表中新增一条 role="assistant" 的消息，content 为完整回复
  - 测试 5：mock LLM 抛出异常 → 生成器 yield 包含 error 字段的事件，chat_messages 表中无 assistant 消息
  - 测试 6：关键词提取 → 输入"我今天运动了吗？"，提取出["今天", "运动"]，过滤掉"了""吗"

---

### 步骤 4.2 — 聊天记录清理服务 (cleanup.py)

**任务**：
1. 创建 `backend/services/cleanup.py`
2. 实现 `cleanup_old_chat_messages()` 函数：
   - 计算三个月前的日期（`datetime.now() - timedelta(days=90)`）
   - 删除 chat_messages 表中 `created_at < 三个月前日期` 的记录
   - 打印日志：`"清理了 X 条过期聊天记录"`（X 为实际删除数量）
3. 实现 `schedule_cleanup()` 函数：
   - 使用 APScheduler 的 `BackgroundScheduler`
   - 添加一个 cron 任务：每天凌晨 2:00 执行 `cleanup_old_chat_messages`
   - 启动 scheduler

**验证**：
- 编写单元测试（使用内存 SQLite + freezegun 模拟时间）：
  - 测试 1：插入 5 条聊天记录，其中 2 条 created_at 为 100 天前 → 调用清理函数 → 2 条被删除，3 条保留
  - 测试 2：无过期记录 → 调用清理函数 → 0 条被删除，日志输出"清理了 0 条过期聊天记录"
  - 测试 3：全部记录过期 → 调用清理函数 → 全部删除，chat_messages 表为空

---

### 步骤 4.3 — 启动清理调度器

**任务**：
1. 在 `main.py` 的 startup 事件中调用 `schedule_cleanup()` 启动后台定时任务
2. 在 `main.py` 的 shutdown 事件中关闭 scheduler

**验证**：
- 启动应用，检查启动日志确认 scheduler 已启动
- 停止应用，确认 scheduler 正常关闭无异常日志

---

## 阶段 5：前端基础

### 步骤 5.1 — TypeScript 类型定义

**任务**：
1. 创建 `frontend/src/types/index.ts`
2. 根据后端 Pydantic schema 定义对应的 TypeScript 接口：

```
- Entry: { id, date, did_today, diary, plan, created_at, updated_at }
- EntryCreate: { did_today, diary, plan }
- EntryListResponse: { items: Entry[], total, page, page_size }
- ChatMessage: { id, role: 'user' | 'assistant', content, created_at }
- ChatRequest: { message }
- DraftData: { did_today, diary, plan }
- Reminder: { date, plan, has_reminder }
- EntrySearchParams: { date_from?, date_to?, keyword?, page?, page_size? }
```

3. 所有字段使用正确的 TypeScript 类型（string、number、boolean、Date、联合类型等）

**验证**：
- 运行 `npx tsc --noEmit`，确认类型定义文件无编译错误
- 在任意 `.tsx` 文件中导入这些类型，VS Code 能正确提供智能提示

---

### 步骤 5.2 — API 客户端封装

**任务**：
1. 创建 `frontend/src/api/client.ts`
2. 实现基于 `fetch` 的 API 客户端，导出以下函数：

| 函数名 | HTTP 方法 | 路径 | 请求体 | 返回值类型 |
|--------|-----------|------|--------|-----------|
| `createEntry` | POST | `/api/entries` | EntryCreate | Entry |
| `getTodayEntry` | GET | `/api/entries/today` | — | Entry or null |
| `searchEntries` | GET | `/api/entries` | 查询参数拼接到 URL | EntryListResponse |
| `getLatestEntries` | GET | `/api/entries/latest?limit=N` | — | Entry[] |
| `getEntryById` | GET | `/api/entries/{id}` | — | Entry |
| `getDraft` | GET | `/api/draft` | — | DraftData |
| `saveDraft` | PUT | `/api/draft` | DraftData | DraftData |
| `getReminder` | GET | `/api/reminder` | — | Reminder |
| `getChatHistory` | GET | `/api/chat/history?limit=&before_id=` | — | ChatMessage[] |

3. 所有 GET 请求的查询参数使用 `new URLSearchParams()` 构建
4. 所有请求包含 `Content-Type: application/json`（GET 除外）
5. 非 2xx 响应抛出包含 status 和 body 的错误对象
6. `createEntry` 在 409 时抛出特定错误（方便前端做"今日已提交"判断）

**流式聊天**：
7. 实现 `streamChat(message: string, onChunk: (text: string) => void, onError: (err: string) => void, onDone: () => void)` 函数
   - 使用 `fetch` POST `/api/chat`
   - 读取 `response.body` 的 ReadableStream
   - 逐行解析 SSE 事件（`data: {...}\n\n`）
   - content 事件 → 调用 onChunk
   - error 事件 → 调用 onError("出错了，请重试")
   - [DONE] 事件 → 调用 onDone

**验证**：
- 使用 `msw` (Mock Service Worker) 拦截请求，编写测试：
  - 测试 1：`createEntry` 返回 201 → 正确解析 JSON
  - 测试 2：`createEntry` 返回 409 → 抛出包含 status 409 的错误
  - 测试 3：`searchEntries` 传入参数 → URL 包含正确的 query string
  - 测试 4：`streamChat` → mock SSE 流式响应，确认 onChunk 被逐次调用，onDone 最后调用
  - 测试 5：`streamChat` → mock 返回 error 事件，确认 onError 被调用且参数为"出错了，请重试"
  - 测试 6：`getTodayEntry` 返回 null → 函数返回 null

---

### 步骤 5.3 — 自定义 Hooks

**任务**：
创建三个自定义 React Hook：

**`hooks/useEntries.ts`**：
- 管理 entries 相关状态：最新 100 条列表、今日记录、搜索结果、加载状态
- 暴露方法：`fetchLatest()`、`fetchToday()`、`searchEntries(params)`、`createEntry(data)`、`fetchById(id)`
- `createEntry` 成功后自动刷新 latest 和 today 状态

**`hooks/useChat.ts`**：
- 管理聊天状态：消息列表、当前流式消息文本、是否正在流式输出、是否出错
- 暴露方法：`sendMessage(text)`、`loadHistory(beforeId?)`
- `sendMessage` 执行流程：先将 user 消息加入列表 → 调用 streamChat → 流式更新当前 AI 消息 → 完成后固化到消息列表
- 出错时：AI 气泡就地显示"出错了，请重试"

**`hooks/useDraft.ts`**：
- 管理草稿状态：三个字段的当前值
- 暴露方法：`loadDraft()`、`saveDraft(data)`、`clearDraft()`
- `loadDraft()` 在组件挂载时自动调用一次

**验证**：
- 使用 `@testing-library/react` 的 `renderHook` + `msw` 编写测试：
  - `useEntries`：调用 `fetchLatest()` → 返回 100 条 → state.items.length = 100
  - `useEntries`：调用 `createEntry()` → 成功后 state.today 更新为新条目
  - `useChat`：调用 `sendMessage("你好")` → state.messages 增加一条 user 消息
  - `useChat`：mock SSE 流 → state.streamingText 逐段更新，完成后追加 assistant 消息
  - `useChat`：mock SSE error → state.error 为 true
  - `useDraft`：调用 `loadDraft()` → state 反映后端返回的三个字段值
  - `useDraft`：调用 `saveDraft({...})` → API 调用成功后无报错

---

## 阶段 6：前端组件

### 步骤 6.1 — ReminderBanner 组件

**任务**：
1. 创建 `components/ReminderBanner.tsx`
2. 组件挂载时调用 `getReminder()` API
3. 如果 `has_reminder === false`，不渲染任何内容
4. 如果 `has_reminder === true`，渲染一个顶部横幅：
   - 显示 "📋 今天计划：{plan}"（plan 取自昨天的记录）
   - 右侧有关闭按钮（×）
   - 点击关闭按钮后横幅消失（local state 控制 visible）
   - 关闭动画可选（opacity transition 即可）
5. 横幅样式：顶部固定或页面流内，带背景色（暖黄色/浅蓝色），宽度撑满，z-index 高于其他区域

**验证**：
- 用 React Testing Library 渲染组件，mock `getReminder` 返回：
  - 测试 1：`has_reminder: false` → 组件不渲染任何 DOM 节点
  - 测试 2：`has_reminder: true, plan: "跑步"` → 组件渲染，文本包含"跑步"
  - 测试 3：点击关闭按钮 → 横幅消失（DOM 中不再存在）

---

### 步骤 6.2 — InputPanel 组件

**任务**：
1. 创建 `components/InputPanel.tsx`
2. 包含三个 `<textarea>` 输入区域：
   - "今天做了什么呢"（绑定 did_today）
   - "一句话日记"（绑定 diary）
   - "明天想干什么"（绑定 plan）
3. 两个按钮："保存草稿" 和 "提交"
4. 逻辑：
   - 挂载时：调用 `getTodayEntry()`，如已有今日记录，三个输入框展示已提交内容且设为 disabled，按钮隐藏
   - 挂载时：如无今日记录，调用 `loadDraft()` 恢复草稿内容
   - "保存草稿"：调用 `saveDraft()`，显示短暂的成功提示（"已保存" 2 秒后消失）
   - "提交"：三个字段均非空时才能提交（前端校验），调用 `createEntry()`，成功后输入框变为 disabled 状态并显示已提交内容
   - 空字段提交：在对应输入框下方显示红色提示"请填写此项"
   - 提交失败（409）：提示"今天已经记录过了"，刷新为已提交状态
5. 样式：
   - 左侧面板，占视口宽度 25%
   - 输入框宽度撑满，高度合理（3-4 行）
   - 右侧面板无边框干扰

**验证**：
- 用 RTL 渲染组件，mock 所有 API 函数：
  - 测试 1：今日已提交 → 三个 textarea 均为 disabled，按钮不显示，显示已提交内容
  - 测试 2：今日未提交 + 有草稿 → textarea 显示草稿内容，可编辑
  - 测试 3：今日未提交 + 无草稿 → textarea 为空，可编辑
  - 测试 4：留空字段点提交 → 显示"请填写此项"
  - 测试 5：全部填写点提交 → `createEntry` 被调用，成功后 textarea 变为 disabled
  - 测试 6：点"保存草稿" → `saveDraft` 被调用，显示"已保存"
  - 测试 7：提交返回 409 → 显示"今天已经记录过了"

---

### 步骤 6.3 — Fish 组件

**任务**：
1. 创建 `components/Fish.tsx`（单条鱼组件）
2. Props 接口：
   - `entry: Entry`（含 id、date、did_today、diary、plan）
   - `onClick: (entry: Entry) => void`
   - `isPaused: boolean`
3. 渲染一个鱼 emoji，从预定义数组中通过 entry.id 确定性随机选取：`['🐟', '🐠', '🐡', '🦈', '🐳', '🐋', '🎏']`（同一 id 始终同一 emoji）
4. font-size：使用 entry.id 映射到 1.5rem ~ 2.5rem 之间的值（确定性）
5. 移动动画：使用 **CSS animation**（`@keyframes`），每个鱼绑定独立的 `animation-duration`（10~30s 随机）和 `animation-delay`（随机），运动路径为在容器内沿 X/Y 轴随机移动并在边界反弹。动画通过 `transform: translate(x, y)` 控制位置
6. 交互：
   - `onMouseEnter` → 缩放 1.3 倍 + 显示日期 tooltip（title 属性）
   - `onClick` → 调用 `onClick(entry)`
   - `isPaused === true` → 添加 CSS class `paused`（`animation-play-state: paused`）

**Fish 组件验证**：
- 用 RTL 渲染 Fish，传入 mock entry：
  - 测试 1：渲染出一个 emoji 元素
  - 测试 2：同一条 entry 两次渲染 → emoji 相同（确定性随机）
  - 测试 3：hover 时 → 元素 scale 为 1.3，title 属性包含日期
  - 测试 4：`isPaused=false` → 无 paused class
  - 测试 5：`isPaused=true` → 元素包含 paused class（animation-play-state: paused）
  - 测试 6：点击 emoji → `onClick` 被调用，参数为 entry

---

### 步骤 6.3b — FishTank 组件

**任务**：
1. 创建 `components/FishTank.tsx`（鱼缸容器）
2. Props：`onFishClick: (entry: Entry) => void`、`refreshTrigger: number`（每次变化时重新加载鱼列表）
3. 挂载时和 `refreshTrigger` 变化时：调用 `getLatestEntries(100)` 加载最近 100 条记录
4. 容器使用 `position: relative` + 固定高度（撑满父容器），每条鱼使用 `position: absolute`
5. 初始位置分配：使用网格布局（将容器划分为 10×10 网格，100 条鱼分别占据不同格子中心 + 微小随机偏移），确保初始状态下鱼不重叠
6. 每条鱼使用独立的 CSS animation keyframes，运动范围限制在容器边界内
7. 追踪 `selectedFishId: number | null` 状态
8. 点击某条鱼 → 设置 `selectedFishId` 为该鱼 id，该鱼暂停动画
    
**FishTank 组件验证**：
- 用 RTL 渲染 FishTank，mock `getLatestEntries`：
  - 测试 1：返回 0 条 → 容器为空，无报错
  - 测试 2：返回 5 条 → 渲染 5 个 emoji 元素
  - 测试 3：返回 100 条 → 渲染 100 个 emoji 元素
  - 测试 4：点击一条鱼 → `onFishClick` 被调用，参数为该鱼对应的 Entry
  - 测试 5：`refreshTrigger` 变化 → `getLatestEntries` 被再次调用
  - 测试 6：两条不同 id 的鱼 → emoji 或大小不同

---

### 步骤 6.4 — EntryModal 组件

**任务**：
1. 创建 `components/EntryModal.tsx`
2. Props：`entry: Entry`、`isOpen: boolean`、`onClose: () => void`
3. 模态框覆盖在页面中央（fixed + overlay + z-index）
4. 背景半透明遮罩，点击遮罩也触发 onClose
5. 内容区域：
   - 日期显示（YYYY-MM-DD 格式）
   - 三个字段依次显示：标签 + 内容（只读）
   - 底部一个"放生"按钮 → 触发 onClose
6. 按 Escape 键也触发 onClose
7. 弹窗打开时禁止页面背景滚动（body overflow: hidden）

**验证**：
- 测试 1：`isOpen=true` → 模态框可见，三记内容正确展示
- 测试 2：`isOpen=false` → 模态框不渲染
- 测试 3：点击"放生"按钮 → `onClose` 被调用
- 测试 4：点击背景遮罩 → `onClose` 被调用
- 测试 5：按 Escape 键 → `onClose` 被调用
- 测试 6：弹窗打开时 body 的 overflow 为 hidden

---

### 步骤 6.5 — ChatPanel 组件（含 MessageList + ChatInput）

**任务**：
创建两个组件：

**`components/ChatInput.tsx`**：
- 一个文本输入框 + 发送按钮
- 支持 Enter 发送（Shift+Enter 换行）
- Props：`onSend: (text: string) => void`、`disabled: boolean`
- 发送后清空输入框
- 输入框为空时发送按钮 disabled

**`components/ChatPanel.tsx`**：
- 使用 `useChat` hook 管理所有聊天状态
- 上部：MessageList（消息气泡列表）
  - 用户消息：靠右，蓝色/深色气泡
  - AI 消息：靠左，浅色气泡
  - 流式输出中：AI 气泡内容逐字增长，末尾显示闪烁光标
  - 出错时：AI 气泡显示"出错了，请重试"（红色文字）
- 下部：ChatInput
- 发送中时输入框 disabled
- 消息列表自动滚动到底部（新消息到来时）
- 加载旧消息：列表顶部有"加载更多"按钮，点击调用 `loadHistory(最早消息的id)`

**验证**：
- 测试 1：输入框为空 → 发送按钮 disabled
- 测试 2：输入文字点发送 → `onSend` 被调用，输入框清空
- 测试 3：按 Enter → `onSend` 被调用
- 测试 4：按 Shift+Enter → 不触发发送，输入框换行
- 测试 5：消息列表渲染 user 和 assistant 两种气泡，样式不同
- 测试 6：流式输出中 → AI 气泡显示 streamText，末尾有光标动画元素
- 测试 7：出错状态 → AI 气泡包含"出错了，请重试"
- 测试 8：新消息到达 → 列表自动滚动到底部
- 测试 9：点击"加载更多" → `loadHistory` 被调用，旧消息出现在顶部

---

### 步骤 6.6 — SearchPanel 组件

**任务**：
1. 创建 `components/SearchPanel.tsx`
2. 可折叠面板，默认收起（一个"搜索日记"按钮/图标）
3. 展开后显示：
   - 日期范围选择器：开始日期 + 结束日期（两个 `<input type="date">`）
   - 关键词输入框
   - "搜索"按钮 + "重置"按钮
4. 搜索结果列表：分页显示
   - 每条结果显示日期 + 三记摘要（各截取前 30 字）
   - 点击某条 → 打开 EntryModal 查看详情
5. 分页：上一页 / 下一页按钮，显示"第 X 页，共 Y 页"
6. 搜索结果为空时显示"没有找到匹配的日记"
7. 搜索中显示加载状态

**验证**：
- 测试 1：初始状态 → 面板收起，看不到搜索表单
- 测试 2：点击"搜索日记" → 面板展开，表单可见
- 测试 3：输入关键词 + 点击搜索 → `searchEntries` 被调用，传入正确参数
- 测试 4：返回结果多条 → 列表渲染，每条有日期和摘要
- 测试 5：返回结果为空 → 显示"没有找到匹配的日记"
- 测试 6：点击一条结果 → 打开 EntryModal 显示该条目详情
- 测试 7：点击"下一页" → 查询参数 page+1
- 测试 8：点击"重置" → 输入框清空，结果清除
- 测试 9：日期范围选择后搜索 → URL 参数包含 date_from 和 date_to

---

### 步骤 6.7 — App 布局 + 整合

**任务**：
1. 创建 `App.tsx`，组合所有组件

**状态管理**（所有共享状态在 App 层用 `useState` + 回调管理，不引入 Context 或状态库）：
- `selectedEntry: Entry | null` — 当前选中的日记条目，传给 EntryModal；FishTank 的 `onFishClick` 和 SearchPanel 的点击结果均设置此状态
- `fishRefreshTrigger: number` — 传给 FishTank，InputPanel 提交成功后递增此值以触发鱼列表刷新
- `modalOpen: boolean` — 控制 EntryModal 开关

**布局结构**：
```
App
├── ReminderBanner
└── div (flex, h-screen)
    ├── InputPanel (w-1/4, 即 25%)
    │     └── Props: onSubmitSuccess (回调, 用于递增 fishRefreshTrigger)
    ├── FishTank (flex-[0.4], 即 40%)
    │     └── Props: onFishClick (回调, 设置 selectedEntry + 打开模态框),
    │                refreshTrigger (number)
    └── div (flex-[0.35], 即 35%, flex-col)
        ├── SearchPanel (可折叠)
        │     └── Props: onEntryClick (回调, 设置 selectedEntry + 打开模态框)
        └── ChatPanel (flex-1, 撑满剩余高度)
EntryModal (App 层渲染)
    └── Props: entry={selectedEntry}, isOpen={modalOpen}, onClose(关闭模态框, 不清空 selectedEntry)
```

3. 确保鱼游动区域不遮挡左侧录入区和右侧聊天区（各区域有明确边界和内部滚动）

**验证**：
- 完整渲染 App（mock 所有 API）：
  - 测试 1：三栏布局正确 → 左边 25%、中间 40%、右边 35%（用 getBoundingClientRect 验证宽度比例）
  - 测试 2：ReminderBanner 在页面顶部
  - 测试 3：InputPanel 中提交日记 → `fishRefreshTrigger` 递增，FishTank 重新加载
  - 测试 4：点击鱼 → `selectedEntry` 更新，`modalOpen=true`，EntryModal 显示该鱼对应的日记
  - 测试 5：SearchPanel 中点击搜索结果 → 同一个 `selectedEntry` 被更新，同一个 EntryModal 打开
  - 测试 6：关闭 EntryModal → `modalOpen=false`，三栏视图恢复正常
  - 测试 7：ChatPanel 发送消息 → 流式回复出现在气泡中

---

## 阶段 7：端到端集成验证

### 步骤 7.1 — 手动端到端验证清单

**任务**：
在完成所有步骤后，启动后端和前端，按以下清单逐项手动验证：

1. **日记提交流程**：
   - [ ] 打开页面，录入区三个输入框为空
   - [ ] 填写三记内容，点击"保存草稿"→ 提示"已保存"
   - [ ] 刷新页面 → 草稿内容恢复
   - [ ] 点击"提交"→ 提交成功，输入框变为只读，显示已提交内容
   - [ ] 再次刷新 → 录入区保持已提交状态（不可编辑）

2. **小鱼可视化**：
   - [ ] 提交后小鱼区出现一条新鱼
   - [ ] 鱼在区域内随机移动，不超出区域边界
   - [ ] 鼠标悬停鱼上 → 鱼放大，显示日期
   - [ ] 点击鱼 → 弹出模态框，显示当天三记
   - [ ] 点击"放生"→ 模态框关闭，鱼恢复游动
   - [ ] 多天提交多条记录 → 最多显示 100 条鱼

3. **聊天功能**：
   - [ ] 聊天区输入消息，按 Enter 发送
   - [ ] AI 回复以流式方式逐字出现
   - [ ] 刷新页面后，之前的聊天记录仍然存在
   - [ ] 发送多条消息后，"加载更多"按钮出现并能加载历史

4. **提醒功能**：
   - [ ] 在有昨天记录的情况下打开页面 → 顶部横幅显示昨天的计划
   - [ ] 点击关闭按钮 → 横幅消失

5. **搜索功能**：
   - [ ] 展开搜索面板
   - [ ] 输入关键词搜索 → 返回匹配结果
   - [ ] 选择日期范围搜索 → 仅返回范围内的记录
   - [ ] 点击搜索结果 → 弹出模态框查看详情
   - [ ] 分页功能正常

6. **错误处理**：
   - [ ] 停掉后端，前端发送聊天消息 → 显示"出错了，请重试"
   - [ ] 停掉后端，前端提交日记 → 显示适当的错误提示

7. **性能**：
   - [ ] 100 条鱼同时游动 → 页面流畅，无明显卡顿（可用浏览器 Performance 面板确认 FPS）
