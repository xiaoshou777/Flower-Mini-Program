# 架构说明

> 本文档随开发推进持续更新，记录每个文件的作用与关键设计决策。

---

## 后端 (backend/)

### 应用核心

| 文件 | 作用 |
|------|------|
| `main.py` | FastAPI 入口，title="小鱼日记 API"，startup 事件自动建表 + 启动清理调度器，shutdown 事件关闭调度器，挂载 4 个路由模块 + `/api/health` |
| `config.py` | 从项目根 `.env` 加载 API_KEY / MODEL_ID / BASE_URL，计算 `DATABASE_PATH` 绝对路径 |
| `database.py` | 异步 SQLAlchemy 引擎（sqlite+aiosqlite），`async_sessionmaker`（expire_on_commit=False），`Base`，`async get_db()` 依赖注入 |

### 数据层

| 文件 | 作用 |
|------|------|
| `models.py` | Entry（date UNIQUE, 3 文本字段, 时间戳含 onupdate）、ChatMessage（role CHECK user/assistant, created_at 索引）、Draft（id=1 单行） |
| `schemas.py` | 9 个 Pydantic v2 模型：EntryCreate/Response/ListResponse、ChatRequest/MessageResponse、DraftUpdate/Response、ReminderResponse、EntrySearchParams（含参数校验） |
| `data/fish.db` | SQLite 数据库文件，包含 entries / chat_messages / drafts 三表 |

### 路由层

| 文件 | 端点 | 关键行为 |
|------|------|----------|
| `routers/entries.py` | `POST /api/entries` | 校验今日唯一性（409），提交后清空草稿 |
| | `GET /api/entries/today` | 返回今日记录或 null |
| | `GET /api/entries` | 日期范围 + 关键词 OR LIKE + 分页，date 降序 |
| | `GET /api/entries/latest` | limit 1~100，按 date 降序 |
| | `GET /api/entries/{id}` | 单条查询，404 处理 |
| `routers/draft.py` | `GET /api/draft` | 首次自动创建空草稿，返回 id=1 行 |
| | `PUT /api/draft` | upsert id=1，支持增量更新和空 body 清空 |
| `routers/reminder.py` | `GET /api/reminder` | 查询昨天 Entry → has_reminder + plan |
| `routers/chat.py` | `POST /api/chat` | 写 user 消息 → 调 chat_service 生成器 → StreamingResponse(SSE) |
| | `GET /api/chat/history` | before_id 游标分页，返回正序列表 |

### 服务层

| 文件 | 作用 |
|------|------|
| `services/chat_service.py` | `generate_chat_stream(message, db)` 异步生成器。三个职责：(1) 关键词提取 + RAG 检索（匹配度排序，取前 10）；(2) AsyncOpenAI 流式调用 DeepSeek；(3) 拼接 full_response 写入 assistant ChatMessage |
| `services/cleanup.py` | `cleanup_old_chat_messages(db=None)` 删除 90 天前的聊天记录；`schedule_cleanup()` 使用 APScheduler 每天 02:00 执行；`shutdown_scheduler()` 优雅关闭 | ✅ |

### 测试

| 文件 | 内容 |
|------|------|
| `tests/conftest.py` | `async_client` fixture：为每个测试创建独立内存 SQLite 库，覆盖 get_db 依赖注入 |
| `tests/test_entries.py` | 16 tests：创建（201/409/422）、今日查询、列表（筛选/分页/排序）、latest、单条（200/404） |
| `tests/test_draft.py` | 4 tests：首次 GET、保存后读取、增量更新、空 body 清空 |
| `tests/test_reminder.py` | 2 tests：昨天有记录/无记录 |
| `tests/test_chat.py` | 8 tests：SSE 流式、消息入库、历史分页、API 错误降级、RAG 上下文、无结果占位、关键词提取 |
| `tests/test_cleanup.py` | 3 tests：删除过期消息（部分过期/无过期/全过期） |
| `src/api/client.test.ts` | 6 tests：201 解析、409 错误、查询参数拼装、今日 null、SSE content/error 事件 |
| `src/hooks/useEntries.test.ts` | 2 tests：fetchLatest 100 条、create 更新 today |
| `src/hooks/useChat.test.ts` | 3 tests：user 消息追加、流式更新+assistant 入库、error 状态 |
| `src/hooks/useDraft.test.ts` | 2 tests：挂载加载草稿、saveDraft 调用 API |
| `src/components/ReminderBanner.test.tsx` | 3 tests：无提醒不渲染、有提醒显示 plan、点击关闭消失 |
| `src/components/InputPanel.test.tsx` | 7 tests：已提交态只读、草稿恢复、空字段校验、提交成功、onSubmitSuccess 回调、保存草稿、409 降级 |
| `src/components/Fish.test.tsx` | 6 tests：emoji 渲染、确定性随机、title 日期、paused class、无 paused、点击回调 |
| `src/components/FishTank.test.tsx` | 5 tests：空容器、5 条鱼、点击回调、refreshTrigger 重载、不同鱼不同 emoji |
| `src/components/EntryModal.test.tsx` | 6 tests：关闭不渲染、内容展示、放生关闭、遮罩关闭、Escape 关闭、body overflow 锁定 |
| `src/components/ChatInput.test.tsx` | 4 tests：空输入禁用、发送清空、Enter 发送、disabled prop |
| `src/components/ChatPanel.test.tsx` | 5 tests：气泡渲染、流式显示、error 提示、loadHistory 调用、sendMessage 调用 |
| `src/components/SearchPanel.test.tsx` | 6 tests：初始收起、展开、关键词搜索、空结果、点击回调、重置 |
| **总计** | **后端 33 tests + 前端 55 tests = 88 tests，全部通过** |

---

## 前端 (frontend/)

| 文件 | 作用 | 状态 |
|------|------|------|
| `vite.config.ts` | React 插件 + `/api` 代理 → `localhost:8000` + Vitest 配置（jsdom, globals, setup） | ✅ |
| `tailwind.config.js` | Tailwind CSS v3 + 自定义 `bellflower` 色板（7 级：50–700，核心 #9299e4）+ `petal` 点缀色板（4 级）+ `shadow-dreamy`/`shadow-dreamy-lg` 柔和阴影 + 扩展圆角 `rounded-2xl`/`rounded-3xl` | ✅ |
| `src/main.tsx` | 入口，渲染 `<App />`，导入 Tailwind CSS | ✅ |
| `src/App.tsx` | 全屏小鱼缸布局：`bg-bellflower-50` 底色，ReminderBanner + FishTank 全屏（背景由 WaveBackground 接管），两个 bellflower 浮动按钮打开毛玻璃 modal（`backdrop-blur-sm` + `shadow-dreamy-lg`），useState 管理 5 个状态，回调 props 向下传递 | ✅ |
| `src/test-setup.ts` | 导入 @testing-library/jest-dom + Element.prototype.scrollIntoView polyfill + ResizeObserver mock（jsdom 不支持） | ✅ |
| `src/types/index.ts` | Entry, EntryCreate, EntryListResponse, ChatMessage, ChatRequest, DraftData, Reminder, EntrySearchParams | ✅ |
| `src/api/client.ts` | 11 个 API 函数（createEntry / getTodayEntry / searchEntries / getLatestEntries / getEntryById / getDraft / saveDraft / getReminder / getChatHistory / streamChat）+ ApiError 类 | ✅ |
| `src/hooks/useEntries.ts` | 管理 latest/today/searchResult/loading 状态，暴露 fetchLatest/fetchToday/search/create/fetchById | ✅ |
| `src/hooks/useChat.ts` | 管理 messages/streamingText/isStreaming/error 状态，暴露 sendMessage/loadHistory | ✅ |
| `src/hooks/useDraft.ts` | 管理 draft/saved 状态，自动挂载加载草稿，暴露 loadDraft/saveDraft/clearDraft | ✅ |
| `src/components/ReminderBanner.tsx` | 顶部提醒横幅：`petal-50/80` 花瓣粉半透明背景，挂载时调 getReminder，has_reminder=false 不渲染，可关闭 | ✅ |
| `src/components/InputPanel.tsx` | 日记录入表单：三个 textarea + 保存草稿/提交按钮。bellflower 边框/聚焦环/按钮，petal 错误提示。已提交变为只读展示态。通过 App 层 modal 容器按需挂载 | ✅ |
| `src/components/Fish.tsx` | 单条鱼：emoji 确定选取（id%7），font-size 1.5~2.5rem，CSS animation 游动，hover 1.3x + glow，paused 暂停 + glow。全局 `drop-shadow` 发光效果 | ✅ |
| `src/components/FishTank.tsx` | 鱼缸容器：WaveBackground 子组件 + getLatestEntries(100) + 10×10 网格 + 边界感知 waypoints + ResizeObserver。全屏主视觉 | ✅ |
| `src/components/EntryModal.tsx` | 日记详情模态框：`bg-white/95 backdrop-blur-sm` 毛玻璃 + `shadow-dreamy-lg`，bellflower 标签/内容块，bellflower 放生按钮 | ✅ |
| `src/components/ChatInput.tsx` | 聊天输入：Enter 发送/Shift+Enter 换行，bellflower 边框/聚焦环/按钮，`bg-bellflower-50/50` 半透明背景 | ✅ |
| `src/components/ChatPanel.tsx` | 聊天面板：useChat hook 驱动，user 靠右 `bg-bellflower-400` 白字泡 / AI 靠左 `bg-bellflower-50` 泡，MarkdownText 渲染，流式光标，petal 错误提示，loadHistory 加载更多，自动滚底 | ✅ |
| `src/components/MarkdownText.tsx` | 轻量 Markdown → JSX 渲染器：`**bold**` → `<strong>`、`*italic*` → `<em>`、`- `/`* ` 开头的连续行 → `<ul><li>`、双空行段落分隔、单换行 `<br>`、`\r\n` 行尾标准化。Fragment 包裹避免额外 DOM 节点 | ✅ |
| `src/components/WaveBackground.tsx` | 潮水背景：三层 SVG 波浪叠加（2880×200 viewBox，每 480px 一个波峰 ×6 重复），`w-[200%]` + `translateX(-50%)` 无缝漂移。bellflower 柔和色调 + 淡紫渐变基底。`pointer-events-none` 不拦截点击 | ✅ |
| `src/components/SearchPanel.tsx` | 可折叠搜索：日期范围 + 关键词，bellflower 边框/按钮/分页。分页结果列表，点击打开 EntryModal。嵌入 ChatPanel modal 顶部 | ✅ |

---

## 关键架构决策

1. **异步 SQLite**：`sqlalchemy[asyncio]` + `aiosqlite`，协议 `sqlite+aiosqlite:///`。路由/服务均为 async def。建表需 `run_sync(Base.metadata.create_all)` 包裹同步方法
2. **SSE 职责分离**：Service 层（chat_service.py）负责 RAG 检索 + LLM 流式调用 + 完整回复入库；路由层（chat.py）仅将生成器包装为 StreamingResponse 转发，不拼接字符串
3. **RAG 排序**：三级优先级 — 命中关键词数降序 > 命中字段数降序 > 日期降序。简单分词（空格+标点拆分，过滤长度 ≤1），不引入 jieba 等分词库
4. **测试数据库隔离**：每个测试独立的 `sqlite+aiosqlite:///:memory:` 数据库，通过 `app.dependency_overrides` 注入，测试间完全隔离
5. **App 状态管理**：不引入 Redux/Context，三个 useState（selectedEntry、fishRefreshTrigger、modalOpen）在 App 层通过回调 props 向下传递
6. **小鱼动画**：纯 CSS animation（@keyframes），每条鱼独立 animation-duration（10~30s）和 animation-delay，通过 transform: translate 控制位置
7. **Node 18 兼容**：Vite 5、vitest@1、Tailwind CSS v3、create-vite@5。后续新增 npm 包时需先确认 Node 18 兼容性
8. **创建端点强制当天日期**：`POST /api/entries` 始终使用 `date.today()`，不接受客户端传入日期。过往数据只能通过直接 DB 操作插入（测试中即如此）
9. **Fish 动画分离架构**：wrapper（`.fish`）承载 CSS animation transform，inner（`.fish-emoji`）承载 hover scale。两层分离避免 CSS transform 单值冲突：animation 的 translate 和 hover 的 scale 无法共存于同一元素的 transform 属性
10. **Duck-type 错误检查**：组件中使用 `err.status === 409` 而非 `e instanceof ApiError`。vitest `vi.mock()` 自动 mock 会替换 class 构造函数，使 mock 实例无法通过真实的 `instanceof` 检查
11. **jsdom polyfill**：`test-setup.ts` 中添加 `Element.prototype.scrollIntoView` 空实现。ChatPanel 的 `bottomRef.current?.scrollIntoView()` 在 jsdom 中不存在，需 polyfill 避免测试崩溃
12. **弹窗化布局**：InputPanel 和 ChatPanel 不再固定在左右两侧，改为通过浮动按钮触发的 modal 弹窗。小鱼缸全屏展示为主视觉。每个弹窗通过条件渲染（`{open && <Modal>}`）按需挂载，关闭时组件完全卸载，下次打开时重新 mount 并拉取最新数据
13. **Markdown 富文本渲染**：聊天 AI 回复使用 MarkdownText 组件将轻量 markdown 标记转换为 JSX。Fragment 包裹确保不产生额外 DOM 层级，避免影响 CSS 选择器（如 `.parentElement` 在测试中的使用）
14. **视口边界感知游动**：每条鱼的 CSS translate waypoint 不再使用固定像素范围，改为根据容器实际尺寸和鱼当前位置动态计算：`dx ∈ [-distToLeftEdge, +distToRightEdge]`，`dy` 同理。ResizeObserver 保证窗口缩放时同步更新。64px 安全边距容纳最大 emoji。确保鱼始终在可视区域内
15. **SVG 波浪背景**：三层 SVG 正弦波叠加实现潮水效果，每层宽 200% 容器，`translateX(-50%)` + pattern 整数倍对齐实现无缝循环漂移。各层振幅/速度/透明度递变营造深度感。`pointer-events: none` 确保不拦截下层鱼点击事件。纯 CSS animation 驱动，零 JS 开销
16. **风铃花主题系统**：通过 Tailwind `extend.colors` 定义 `bellflower`（7 级蓝紫）和 `petal`（4 级暖粉）双色板，配合 `shadow-dreamy` 柔和阴影、`backdrop-blur` 毛玻璃、`drop-shadow` 鱼发光，实现统一治愈风格。所有组件通过 Tailwind utility class 引用色板，无需硬编码色值。暖冷对比（bellflower 蓝紫 vs petal 粉）形成视觉层次
