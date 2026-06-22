# 开发进度

## 2026-06-06 — 阶段 1 完成：项目脚手架

**执行者**：Claude Code

### 步骤 1.1 — 初始化后端项目 ✅
- 创建 `backend/` 目录结构：`routers/`、`services/`、`data/`
- 创建三个 `__init__.py` 空文件（backend、routers、services）
- 创建 `backend/requirements.txt`，包含 7 个运行时依赖（fastapi、uvicorn、sqlalchemy[asyncio]、aiosqlite、python-dotenv、openai、apscheduler）
- 创建最小 `backend/main.py`，含 FastAPI 实例 + `GET /api/health` 端点
- pip install 完成

### 步骤 1.2 — 初始化前端项目 ✅
- 使用 Vite 5 脚手架创建 React + TypeScript 项目（create-vite@5，因 Node 18 不兼容 v9）
- 安装 Tailwind CSS v3 + PostCSS + Autoprefixer
- 配置 `tailwind.config.js`：content 路径指向 `./index.html` 和 `./src/**/*.{js,ts,jsx,tsx}`
- 替换 `src/index.css` 为 Tailwind 三指令
- 简化 `App.tsx` 为测试页面（"小鱼日记" 红色标题）
- 删除 `src/App.css`

### 步骤 1.3 — 配置 Vite 代理 ✅
- 在 `vite.config.ts` 中添加 server.proxy：`/api` → `http://localhost:8000`

### 步骤 1.4 — 安装测试依赖 ✅
- 后端：追加 pytest、pytest-asyncio、httpx、freezegun 到 requirements.txt 并安装
- 前端：安装 vitest@1（降级因 Node 18 不兼容 vitest@4）、@testing-library/react@14、@testing-library/jest-dom@6、@testing-library/user-event@14、jsdom@24、msw@2
- `vite.config.ts` 中添加 test 配置：environment=jsdom、globals=true、setupFiles='./src/test-setup.ts'
- 创建 `src/test-setup.ts`（导入 @testing-library/jest-dom）

### 环境约束说明
- **Node.js v18.19.0**：必须使用 Vite 5（非 Vite 6+）、vitest@1（非 vitest@4+）、create-vite@5（非 v9+）、Tailwind CSS v3（非 v4+）。后续步骤安装前端包时均需确认 Node 18 兼容性。

## 2026-06-07 — 阶段 2 完成：后端基础设施

**执行者**：Claude Code

### 步骤 2.1 — 配置管理 config.py ✅
- 创建 `backend/config.py`
- 使用 python-dotenv 从项目根目录 `.env` 加载环境变量
- 导出 `API_KEY`、`MODEL_ID`（默认 `deepseek-v4-pro`）、`BASE_URL`（默认 DeepSeek URL）
- `DATABASE_PATH` 使用 `Path(__file__)` 计算绝对路径，指向 `backend/data/fish.db`，确保从任意目录启动均能正确定位

### 步骤 2.2 — 异步数据库引擎 database.py ✅
- 创建 `backend/database.py`
- 使用 `create_async_engine` + `sqlite+aiosqlite:///` 协议
- `async_sessionmaker` 配置 `expire_on_commit=False`
- `Base = declarative_base()` 供模型继承
- `async get_db()` 使用 `async with` 管理会话生命周期

### 步骤 2.3 — ORM 模型 models.py ✅
- 创建 `backend/models.py`，三张表：
  - `Entry`：id / date(UNIQUE) / did_today / diary / plan / created_at / updated_at
  - `ChatMessage`：id / role(CHAR CHECK user/assistant) / content / created_at(index)
  - `Draft`：id(=1 单行) / did_today / diary / plan / updated_at
- 所有时间字段使用 `server_default=func.now()`，updated_at 加 `onupdate=func.now()`

### 步骤 2.4 — Pydantic Schema schemas.py ✅
- 创建 `backend/schemas.py`，9 个 Pydantic v2 模型：
  - EntryCreate / EntryResponse / EntryListResponse
  - ChatRequest / ChatMessageResponse
  - DraftUpdate / DraftResponse
  - ReminderResponse
  - EntrySearchParams（含 page/page_size 参数校验）
- ORM 模型使用 `ConfigDict(from_attributes=True)` 支持 SQLAlchemy 序列化

### 步骤 2.5 — 扩展 main.py + 占位路由 ✅
- 设置 `title="小鱼日记 API"`
- startup 事件中 `run_sync(Base.metadata.create_all)` 自动建表
- 挂载 4 个占位路由模块（entries / chat / draft / reminder），prefix `/api`
- 健康检查端点保留并正常工作

## 2026-06-07 — 阶段 3 + 步骤 4.1 完成：后端路由 + 聊天服务

**执行者**：Claude Code

### 步骤 3.1 — POST /api/entries + GET /api/entries/today ✅
- 实现日记创建端点（校验今日重复、201/409 响应）
- 提交后自动清空 drafts 表中 id=1 的草稿
- `GET /api/entries/today` 返回今日记录或 null
- 6 条 pytest 测试全部通过

### 步骤 3.2 — GET /api/entries 列表查询 ✅
- 支持 date_from / date_to 日期范围筛选
- 支持 keyword 三字段 OR 模糊匹配（LIKE %keyword%）
- 分页参数 page（ge=1）/ page_size（ge=1, le=100）
- 返回 EntryListResponse（items + total + page + page_size）
- 按 date 降序排列
- 6 条 pytest 测试全部通过

### 步骤 3.3 — GET /api/entries/latest + GET /api/entries/{id} ✅
- latest 端点：limit（默认 100, 1~100），按 date 降序
- 单条详情端点：按主键查询，404 处理
- 4 条 pytest 测试全部通过

### 步骤 3.4 — 草稿 GET/PUT /api/draft ✅
- `GET /api/draft`：首次自动创建 id=1 的空草稿行
- `PUT /api/draft`：upsert id=1 行，支持增量更新（未传字段保持原值）、空 body 清空全部字段
- 4 条 pytest 测试全部通过

### 步骤 3.5 — GET /api/reminder ✅
- 查询昨天日期的 Entry，存在返回 has_reminder=true + plan，不存在返回 has_reminder=false + plan=""
- 2 条 pytest 测试全部通过

### 步骤 3.6 — POST /api/chat (SSE) + GET /api/chat/history ✅
- `POST /api/chat`：接收 ChatRequest → 写 user 消息 → 调用 chat_service 生成器 → StreamingResponse(text/event-stream)
- `GET /api/chat/history`：游标分页（before_id）、limit（1~200），返回正序列表
- 路由层仅负责 SSE 转发，不做字符串拼接

### 步骤 4.1 — 聊天服务 chat_service.py ✅
- `generate_chat_stream(db, message)` 异步生成器，承担 RAG 检索 + LLM 流式调用 + 完整回复入库
- RAG：关键词提取（split 空格+标点，过滤 ≤1 字）→ 多关键词 OR LIKE 搜索 → 按匹配度排序（命中关键词数 > 命中字段数 > 日期降序）→ 取前 10 条
- LLM：AsyncOpenAI → DeepSeek API (stream=True) → yield SSE content 片段 → 汇总 full_response 入库
- 异常：yield error 事件，不写 assistant 消息
- 8 条 pytest 测试全部通过（含路由 + 服务）

### 测试基础设施 ✅
- 创建 `pyproject.toml`（asyncio_mode = "auto"）
- 创建 `backend/tests/conftest.py`（async_client fixture：内存 SQLite + 依赖覆盖）
- 创建 `backend/tests/test_entries.py`（16 tests）
- 创建 `backend/tests/test_draft.py`（4 tests）
- 创建 `backend/tests/test_reminder.py`（2 tests）
- 创建 `backend/tests/test_chat.py`（8 tests）
- **全部 30 条测试通过，Swagger 文档显示 9 个端点已验证**

## 2026-06-07 — 步骤 4.2 + 4.3 完成：聊天清理调度

**执行者**：Claude Code

### 步骤 4.2 — 聊天记录清理服务 ✅
- 创建 `backend/services/cleanup.py`
- `cleanup_old_chat_messages(db=None)`：计算 90 天前 cutoff → DELETE 过期 ChatMessage → 日志输出删除数量
- 可选 db 参数：传入则用传入会话，不传则自建 AsyncSessionLocal 会话（适配调度器和测试两种场景）
- `schedule_cleanup()`：APScheduler BackgroundScheduler，cron 每天 02:00 执行清理
- `shutdown_scheduler()`：优雅关闭调度器
- 3 条 pytest 测试全部通过（freezegun 模拟时间）

### 步骤 4.3 — 启动清理调度器 ✅
- `main.py` startup 事件中调用 `schedule_cleanup()`，shutdown 事件中调用 `shutdown_scheduler()`
- **全部 33 条测试通过**

## 2026-06-07 — 阶段 5 完成：前端基础

**执行者**：Claude Code

### 步骤 5.1 — TypeScript 类型定义 ✅
- 创建 `frontend/src/types/index.ts`
- 8 个接口与后端 Pydantic schema 对应：Entry、EntryCreate、EntryListResponse、ChatMessage、ChatRequest、DraftData、Reminder、EntrySearchParams

### 步骤 5.2 — API 客户端封装 ✅
- 创建 `frontend/src/api/client.ts`
- 11 个 API 函数：createEntry、getTodayEntry、searchEntries、getLatestEntries、getEntryById、getDraft、saveDraft、getReminder、getChatHistory、streamChat
- `ApiError` 类（含 status + body），非 2xx 响应自动抛出
- `streamChat` 使用 ReadableStream 解析 SSE 事件：content → onChunk、error → onError、[DONE] → onDone
- 6 条 vitest + MSW 测试全部通过

### 步骤 5.3 — 自定义 Hooks ✅
- 创建 `frontend/src/hooks/useEntries.ts`：管理 latest/today/searchResult/loading，create 成功后自动刷新
- 创建 `frontend/src/hooks/useChat.ts`：管理 messages/streamingText/isStreaming/error，sendMessage 流式更新 + 完成入库，loadHistory 去重合并
- 创建 `frontend/src/hooks/useDraft.ts`：管理 draft/saved，自动挂载加载，saveDraft 显示"已保存"2 秒
- 7 条 vitest + RTL renderHook 测试全部通过

### 测试基础设施 ✅
- **后端 33 tests + 前端 13 tests = 46 tests，全部通过**

## 2026-06-08 — UI 优化：淡蓝风铃花主题

**执行者**：Claude Code

### 需求：整体采用淡蓝色风铃花主题，简约清新 + 治愈梦幻 ✅
- `tailwind.config.js`：新增 `bellflower` 色板（50–700，核心色 #9299e4）和 `petal` 点缀色板（50–400），自定义 `shadow-dreamy` / `shadow-dreamy-lg` 柔和阴影，`rounded-2xl` / `rounded-3xl`
- `index.css`：鱼 emoji 新增 `drop-shadow` 发光效果（静止 6px / hover 12px，bellflower 色调），预留 `@keyframes float-up` / `sparkle`
- 全局色系迁移：所有组件从 `sky/blue/gray/amber` 切换到 `bellflower/petal`
- `WaveBackground.tsx`：波浪颜色从 cyan 改为 bellflower 柔和紫蓝
- `App.tsx`：浮动按钮 `bellflower-400`、modal 毛玻璃效果（`bg-white/95 backdrop-blur-sm`）、`shadow-dreamy-lg`
- `ChatPanel.tsx`：用户气泡 → `bg-bellflower-400`，AI 气泡 → `bg-bellflower-50 text-bellflower-700`
- `ChatInput.tsx`：边框 `bellflower-200`，按钮 `bellflower-400`，背景 `bellflower-50/50`
- `InputPanel.tsx`：输入框 `bellflower` 边框/背景/聚焦环，按钮 bellflower 渐变，错误提示 `petal-400`
- `EntryModal.tsx`：毛玻璃 modal，内容块 `bellflower-50` 背景，放生按钮 `bellflower-100`
- `ReminderBanner.tsx`：`petal-50/80` 花瓣粉背景（与 bellflower 冷暖对比）
- `SearchPanel.tsx`：边框/按钮/搜索结果全部 bellflower 化

### 修改文件
| 文件 | 变更 |
|------|------|
| `tailwind.config.js` | 重写：bellflower/petal 色板 + 自定义阴影/圆角 |
| `index.css` | 新增鱼 glow 效果 + float-up/sparkle keyframes |
| `App.tsx` | bellflower 按钮 + 毛玻璃 modal + 主题底色 |
| `WaveBackground.tsx` | 波浪改为 bellflower 柔和色调 |
| `ChatPanel.tsx` | 气泡/加载更多 bellflower 化 |
| `ChatInput.tsx` | 输入框/按钮 bellflower 化 |
| `InputPanel.tsx` | 重写：全组件 bellflower + petal 主题 |
| `EntryModal.tsx` | 毛玻璃 + bellflower 主题 |
| `ReminderBanner.tsx` | amber → petal |
| `SearchPanel.tsx` | sky/gray → bellflower |
| `ChatPanel.test.tsx` | 更新 CSS class 断言 |
| `EntryModal.test.tsx` | 更新 overlay 选择器 |

### 测试
- **96 tests 全部通过**（前端 63 + 后端 33）

## 2026-06-08 — UI 优化：动态潮水背景

**执行者**：Claude Code

### 需求：为小鱼区添加动态真实潮水背景 ✅
- 新建 `components/WaveBackground.tsx`：三层 SVG 波浪叠加
  - Layer 1（深层）：振幅 ±65，28s 漂移，`rgba(14,116,144,0.18)`
  - Layer 2（中层）：振幅 ±55，18s 漂移，`rgba(6,182,212,0.15)`
  - Layer 3（表层）：振幅 ±40，10s 漂移，`rgba(34,211,238,0.12)`
- SVG viewBox `2880×200`，每 480px 一个完整波峰（6 次重复），`w-[200%]` + `translateX(-50%)` 实现无缝循环
- 底层叠加 `bg-gradient-to-b from-cyan-200/25 via-sky-100/15 to-blue-200/20`
- `pointer-events-none` 确保波浪不拦截鱼的点击
- `index.css` 新增 `@keyframes wave-drift-{slow,mid,fast}` 三个动画
- `FishTank.tsx` 容器内首个子元素渲染 WaveBackground
- `App.tsx` 移除鱼缸容器的旧渐变（`bg-gradient-to-b from-sky-50 to-white`）

### 新增/修改文件
| 文件 | 变更 |
|------|------|
| `components/WaveBackground.tsx` | 新建：三层 SVG 波浪背景组件 |
| `index.css` | 新增 wave-drift 动画 keyframes + utility class |
| `components/FishTank.tsx` | 引入 WaveBackground |
| `App.tsx` | 移除旧渐变 |

### 测试
- **96 tests 全部通过**（前端 63 + 后端 33）

## 2026-06-08 — UI 优化：小鱼视口边界约束

**执行者**：Claude Code

### 需求：限制小鱼游动范围在可视区域内 ✅
- `FishTank.tsx` 重构 `genWaypoints` 函数：从固定像素范围（±250px / ±200px）改为根据每条鱼的位置和容器实际尺寸动态计算边界
- 每条鱼的 `dx` 范围 = `[-distToLeftEdge, +distToRightEdge]`，`dy` 同理，确保 translate 后始终在容器内
- 64px 安全边距（容纳最大 2.5rem emoji + 余量），`Math.max(0, ...)` 防止极端边界出现负范围
- 新增 `useRef` + `ResizeObserver` 追踪容器实际像素尺寸，窗口 resize 时同步更新
- `test-setup.ts` 新增 `ResizeObserver` mock（jsdom 不支持）

### 修改文件
| 文件 | 变更 |
|------|------|
| `components/FishTank.tsx` | 重构 genWaypoints 为视口边界感知，添加 ResizeObserver 容器尺寸追踪 |
| `test-setup.ts` | 添加 ResizeObserver mock |

### 测试
- **96 tests 全部通过**（前端 63 + 后端 33）

## 2026-06-08 — UI 优化：弹窗化 + 富文本聊天

**执行者**：Claude Code

### 需求 1：输入框、聊天框改为弹窗形式 ✅
- `App.tsx` 布局重构：三栏固定布局 → 小鱼缸全屏 + 浮动按钮 + modal 弹窗
- 小鱼区占据整个视口，不再被左右面板遮挡
- 左下浮动按钮"📝 每日三记"→ 打开 InputPanel modal
- 右下浮动按钮"💬 小鱼聊天"→ 打开 ChatPanel + SearchPanel modal
- 提交成功后 InputPanel modal 自动关闭
- 每个 modal 有遮罩层、关闭按钮，点击遮罩可关闭

### 需求 2：聊天回复富文本格式 ✅
- 新建 `components/MarkdownText.tsx`：轻量 Markdown → JSX 渲染器
  - `**bold**` → `<strong>`、`*italic*` → `<em>`
  - `- ` / `* ` 前缀连续行 → `<ul><li>` 列表
  - 双空行段落分隔、单换行 `<br>`
  - `\r\n` 行尾标准化
- `ChatPanel.tsx`：AI 助手消息和流式输出均使用 MarkdownText 渲染
- 用户消息保持原文显示，不做 markdown 解析

### 新增/修改文件
| 文件 | 变更 |
|------|------|
| `App.tsx` | 重写：三栏 → 全屏小鱼 + 浮动按钮 + 弹窗 |
| `components/MarkdownText.tsx` | 新建：rich text 渲染器 |
| `components/MarkdownText.test.tsx` | 新建：8 tests |
| `components/ChatPanel.tsx` | AI 气泡使用 MarkdownText |
| `components/ChatPanel.test.tsx` | 适配新 DOM 结构 |

### 测试
- **96 tests 全部通过**（前端 63 + 后端 33）

## 2026-06-07 — 阶段 6 完成：前端组件

**执行者**：Claude Code

### 步骤 6.1 — ReminderBanner ✅
- 挂载时调 `getReminder()`，`has_reminder=false` 不渲染
- 显示 "📋 今天计划：{plan}" + 关闭按钮

### 步骤 6.2 — InputPanel ✅
- 三个 textarea（今天做了什么呢/一句话日记/明天想干什么）
- 挂载时检查今日是否已提交 → 是则只读展示态；否则恢复草稿
- 保存草稿按钮（2 秒 "已保存 ✓" 提示）、提交按钮
- 空字段前端校验（红色 "请填写此项"）、409 降级（"今天已经记录过了"）
- 提交成功回调 `onSubmitSuccess` 触发鱼列表刷新

### 步骤 6.3a — Fish ✅
- emoji 确定性选取（`EMOJIS[id % 7]`）、font-size 确定性（1.5~2.5rem）
- CSS animation 游动（`--dur` 10~30s，`--delay` 负值确保随机起点）
- wrapper+inner 结构分离动画 transform 和 hover scale
- paused 时 `animation-play-state: paused` + inner scale(1.3)

### 步骤 6.3b — FishTank ✅
- 调用 `getLatestEntries(100)` 加载鱼列表
- 10×10 网格初始定位 + 伪随机 CSS 自定义属性（`--dx1~--dy6`）生成游动轨迹
- `selectedFishId` 追踪被点击的鱼，暂停其动画
- `refreshTrigger` 变化时重新加载

### 步骤 6.4 — EntryModal ✅
- fixed overlay 模态框：日期 + 三记内容只读展示 + "放生"按钮
- 遮罩点击 / Escape 键关闭，body overflow 锁定

### 步骤 6.5 — ChatPanel + ChatInput ✅
- **ChatInput**：Enter 发送 / Shift+Enter 换行，空输入禁用发送，发送后清空
- **ChatPanel**：useChat hook 驱动，user 右蓝泡 / AI 左灰泡，流式输出闪烁光标，error 红色 "出错了，请重试"，"加载更多" 按钮，自动滚底

### 步骤 6.6 — SearchPanel ✅
- 可折叠面板，日期范围 + 关键词搜索
- 分页结果列表（每项显示日期 + 首字段摘要 30 字）
- 空结果 / 加载状态提示，点击结果打开 EntryModal

### 步骤 6.7 — App 布局整合 ✅
- 三栏 flex 布局：ReminderBanner + 左 25% / 中 40% / 右 35%
- useState 管理 selectedEntry / fishRefreshTrigger / modalOpen
- 回调 props 向下传递，EntryModal 在 App 层渲染

### Fish CSS 动画系统
- `@keyframes swim`：6 个中间关键帧，每帧 translate 由 CSS 自定义属性 `--dx1~--dy6` 控制
- 每条鱼独立 duration（10~30s）和 delay（负值），确保视觉上随机游动不同步
- wrapper+inner 结构：外层承载 animation transform，内层承载 hover scale，互不冲突
- paused: `animation-play-state: paused` + inner scale(1.3)

### 测试基础设施 ✅
- `test-setup.ts` 添加 `Element.prototype.scrollIntoView` polyfill（jsdom 缺失）
- `InputPanel` 中 409 错误检测改用 duck-type（`err.status === 409`）替代 `instanceof ApiError`，避免 vitest mock 切断原型链
- **12 个测试文件，55 条前端测试全部通过**
- **总计：后端 33 + 前端 55 = 88 tests**
