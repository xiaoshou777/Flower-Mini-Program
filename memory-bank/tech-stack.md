# 小鱼日记 — 技术栈推荐

## 总览

| 类别 | 选择 | 一句话理由 |
|------|------|------------|
| Application Framework | React 18 + TypeScript + Vite + Tailwind CSS | 组件化 + 类型安全 + 极速 HMR + 原子化样式 |
| Backend / Runtime | FastAPI + Python 3.12 + Uvicorn | 异步原生、SSE 流式天然支持、自动 OpenAPI 文档 |
| Storage | SQLite + SQLAlchemy | 单文件零配置，单用户无并发瓶颈 |
| Auth | 无 | 单用户本地工具，无需登录体系 |
| Deployment | 本地双进程 (Vite dev server + Uvicorn) | 个人工具，开发/使用同一套启动方式 |
| Testing | pytest + httpx + Vitest + React Testing Library | 后端 API 测试 + 前端组件测试，同一生态 |

---

## 1. Application Framework — React 18 + TypeScript + Vite + Tailwind CSS

**选型理由**：

- **React**：三栏布局 + 小鱼动画 + 实时聊天都是典型的交互密集型 UI，React 的组件模型和 hooks 天然匹配。虚拟 DOM 对 100 条鱼的位置更新足够高效。
- **TypeScript**：API 类型与后端 Pydantic schema 可共享定义，聊天消息、日记条目等核心数据结构有类型校验后，重构和迭代更安全。
- **Vite**：冷启动 < 1s，HMR 即时生效。内置代理配置可一键将 `/api` 转发到后端，无跨域问题。
- **Tailwind CSS**：三栏 flex 布局用 utility class 写比手写 CSS 快得多。`w-1/4` `flex-[0.4]` `w-[35%]` 直接描述比例，不需要额外 CSS 文件。

**不选**：
- Vue：同样可行，但 React 生态的 AI/聊天组件库更多，流式渲染社区方案更成熟。
- Next.js：SSR 对纯 SPA 个人工具是负担，且增加部署复杂度。
- CSS-in-JS：Tailwind 更轻，无运行时开销。

---

## 2. Backend / Runtime — FastAPI + Python 3.12 + Uvicorn

**选型理由**：

- **FastAPI**：async/await 原生支持，SSE 流式响应用 `StreamingResponse` 三行代码搞定。Pydantic 做请求校验与 SQLAlchemy 模型天然互补。自动生成 Swagger 文档，调试 API 无需 Postman。
- **Python 3.12**：项目目录已是 Python 生态，`.env` 中 DeepSeek API 的 Python SDK 可以直接用。3.12 的 asyncio 性能足够单用户场景。
- **Uvicorn**：FastAPI 官方推荐的 ASGI server，单进程即可跑，无需 Gunicorn + 多 worker（单用户无并发压力）。

**不选**：
- Node.js/Express：也能做，但 SSE + RAG 检索 + SQLite 在 Python 生态下更简洁（openai SDK、sqlalchemy 都更成熟）。
- Django + DRF：过重，ORM、中间件、认证体系大部分用不上。
- Go/Rust：性能远超需求，开发速度不如 Python。

---

## 3. Storage — SQLite + SQLAlchemy

**选型理由**：

- **SQLite**：单文件 `fish.db`，零进程、零配置、零运维。数据和应用在一起，备份就是复制一个文件。单用户场景下写入串行化的限制完全不影响使用。
- **SQLAlchemy**：ORM 层统一建模，自动建表 (create_all)，查询用原生 SQL 或 ORM 查询都行。轻量场景用 aiosqlite driver 即可适配 FastAPI 异步。

**数据文件位置**：`backend/data/fish.db`

**不选**：
- PostgreSQL/MySQL：单用户个人工具部署数据库服务是浪费。
- 纯 JSON 文件：查询和分页需要全量加载到内存，数据多了会慢。
- SQLite 裸写 SQL：SQLAlchemy 让模型变更和迁移更安全，且代码可读性更好。

---

## 4. Auth — 无

**选型理由**：

产品定位为**单用户本地工具**，运行在 `localhost`，不与公网交互（除 DeepSeek API 调用外）。不需要用户注册、登录、session 管理。

如果需要远程访问或多人使用，再加一层简单的 **API Key**（从 `.env` 读取一个预设 key，前端请求头携带）即可，无需 OAuth/JWT。

---

## 5. Deployment — 本地双进程

**选型理由**：

目标用户是个人，最简单的方式就是两个终端分别启动前后端，或者一个脚本一次启动两个进程。

**开发 / 日常使用**：

```bash
# 终端 1 — 后端
cd backend
uvicorn main:app --reload --port 8000

# 终端 2 — 前端
cd frontend
npm run dev
```

**一键启动脚本**（可选）：

```bash
# start.sh / start.bat
cd backend && uvicorn main:app --port 8000 &
cd frontend && npm run dev
```

**不选**：
- Docker：单用户本地工具用 Docker 是多一层抽象，调试和日志查看反而不方便。
- Nginx 反向代理：Vite dev server 内置 proxy，无需额外 web server。
- 云部署（Vercel/Railway）：个人日记数据放云端有隐私顾虑，且需要处理数据库托管。

---

## 6. Testing

### 6.1 后端 — pytest + httpx

```
pip install pytest pytest-asyncio httpx
```

- **pytest**：Python 标准测试框架，fixture 机制管理数据库初始化和清理。
- **httpx**：FastAPI 的 `TestClient` (基于 httpx) 可同步测试所有 API 端点，无需启动实际 server。
- **测试策略**：
  - 单元测试：`chat_service.py` 的 RAG 检索逻辑、`cleanup.py` 的过期清理。
  - API 集成测试：所有路由的请求/响应、边界条件（重复提交、空字段校验、SSE 流式响应）。
  - 数据库：每个测试使用临时 SQLite 内存库 (`sqlite:///:memory:`)，测试结束自动销毁。

### 6.2 前端 — Vitest + React Testing Library

```
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

- **Vitest**：与 Vite 共享配置，无需额外构建工具。兼容 Jest API。
- **React Testing Library**：按用户行为测试组件（点击鱼 → 弹出模态框、提交表单 → 按钮禁用）。
- **测试策略**：
  - 组件测试：`InputPanel`（表单校验、提交流程）、`FishTank`（100 条鱼渲染、点击事件）、`ChatPanel`（SSE 消息追加、错误提示）。
  - Hook 测试：`useEntries`、`useChat`、`useDraft` 的 API 调用和状态更新。
  - Mock API：使用 `msw` (Mock Service Worker) 拦截 fetch 请求，避免测试依赖后端。

### 6.3 E2E（可选）— Playwright

```
npm install -D @playwright/test
```

- 覆盖关键端到端流程：提交日记 → 小鱼出现 → 点击小鱼查看 → 发送聊天消息 → 查看流式回复。
- 非必需，但可在功能稳定后补上 3-5 条核心流程。

---

## 7. 不引入的技术（刻意规避）

| 技术 | 不引入原因 |
|------|------------|
| Redux / Zustand | 应用状态简单（3 个 hook 即够），React 内置 useState + useContext 足够 |
| Redis | 单用户无缓存共享需求，SQLite 查询已够快 |
| Docker | 单用户本地工具，增加复杂度无收益 |
| Nginx | Vite proxy 已解决开发期跨域 |
| Celery / 消息队列 | 无异步任务需求（定时清理用 APScheduler 线程即可） |
| WebSocket | 聊天用 SSE 单向流式足够，无需双向实时通信 |
| CI/CD | 个人项目，本地跑测试即可 |
