# 小鱼日记 — 产品设计文档

## 1. 产品概览

- **产品名称**：小鱼日记
- **产品定位**：轻量化个人日常记录工具
- **核心玩法**：每日三记 + 小鱼游动可视化 + AI 聊天问答
- **平台**：Web 单页应用
- **用户模型**：单用户，无需登录

---

## 2. 技术选型

| 层级 | 技术 | 选型理由 |
|------|------|----------|
| 前端框架 | React + TypeScript | 组件化开发，状态管理清晰 |
| 构建工具 | Vite | 快速开发、HMR |
| UI 样式 | Tailwind CSS | 快速构建三栏布局 |
| 后端框架 | FastAPI (Python) | 轻量、异步、自动生成 API 文档 |
| 数据库 | SQLite | 单用户场景，零配置，单文件存储 |
| ORM | SQLAlchemy | 与 FastAPI 配合成熟 |
| AI 模型 | DeepSeek v4-pro | 通过 DeepSeek API 调用 |
| 前端缓存 | 内存状态 (React state) | 仅缓存最新 100 条供小鱼渲染 |

---

## 3. 界面布局

三栏式布局，录入区 / 小鱼区 / 聊天区从左到右排列：

```
+-------------------+----------------------+-------------------+
|     录入区        |       小鱼区          |      聊天区        |
|     (25%)         |       (40%)          |      (35%)        |
|                   |                      |                   |
|  📝 今天做了      |    🐟 🐟 🐟 🐟      |  聊天消息列表      |
|  什么呢？         |                      |                   |
|  [___________]    |   🐟  🐟   🐟       |  + 输入框          |
|                   |                      |                   |
|  📝 一句话日记    |     🐟   🐟         |                   |
|  [___________]    |                      |                   |
|                   |    🐟 🐟  🐟        |                   |
|  📝 明天想干      |                      |                   |
|  什么？           |   鱼在区域范围内     |                   |
|  [___________]    |   随机游动           |                   |
|                   |                      |                   |
|  [保存草稿]       |                      |                   |
|  [提交]           |                      |                   |
+-------------------+----------------------+-------------------+
```

- **顶部横幅**：次日打开时显示前一天的"明天想干什么"提醒
- **三栏高度**：撑满视口，各自内部滚动
- **小鱼区域**：独立画布，不遮挡录入区和聊天区

---

## 4. 功能模块

### 4.1 每日三记（录入区 / 左侧）

**字段**：
- 今天做了什么呢（文本，必填）
- 一句话日记（文本，必填）
- 明天想干什么（文本，必填）

**交互规则**：
- 每天只能提交一次，提交后当天录入区变为已提交状态（显示内容，不可编辑）
- 支持草稿缓存：输入过程中自动保存到后端，页面刷新后可恢复
- "保存草稿"按钮手动触发，"提交"按钮提交当日记录
- 提交成功后，小鱼区新增一条鱼

### 4.2 小鱼可视化（中间区域）

**视觉表现**：
- 每条鱼 = 一个鱼 emoji（🐟 🐠 🐡 🦈 🐳 🐋 🎏 等随机选取），代表一天的记录
- 每种鱼 emoji 出现概率相等，鱼的品种与记录内容无关（纯装饰）
- 最多显示最近 **100 天**的记录，超出后旧鱼自动消失
- 鱼在区域内随机游动（CSS animation / requestAnimationFrame），方向、速度各不同
- 鱼的大小可微调 (font-size: 1.5rem ~ 2.5rem 随机)

**交互**：
- 鼠标悬停：鱼放大 + 显示日期 tooltip
- 点击鱼：弹出模态框，展示当天三记内容
- 模态框内可关闭（即"放生"），鱼回到区域继续游动
- 已被查看过的鱼和未查看的鱼不做视觉区分（简化）

**性能**：
- 最多渲染 100 个 emoji DOM 节点，不会造成前端卡顿
- 使用 CSS transform 做位移，避免重排

### 4.3 AI 聊天（右侧）

**能力**：
- 基于用户日记内容的 RAG 问答（不做外网搜索）
- 每次用户发消息时，后端检索相关日记条目作为上下文，调用 DeepSeek API 生成回复
- 保留最近 **三个月** 的聊天历史记录

**RAG 策略**：
- 用户提问 → 后端关键词匹配 + 日期范围过滤检索日记条目
- 检索到的条目作为 system prompt 的一部分传给模型
- 模型基于日记内容回答问题，不做外网搜索

**聊天界面**：
- 消息气泡列表（用户靠右、AI 靠左）
- 底部输入框 + 发送按钮
- 支持 Enter 发送
- AI 回复采用**流式输出**（SSE），逐字渲染

**错误处理**：
- API 调用失败时，AI 气泡显示 "出错了，请重试"
- 不阻塞输入框，用户可重新发送

### 4.4 提醒机制

- 第二天用户打开页面时，顶部横幅显示："📋 今天计划：{昨天填的'明天想干什么'}"
- 可点击关闭横幅
- 不涉及浏览器通知 / 邮件通知

### 4.5 日记查询

- 支持**日期范围**筛选（开始日期 → 结束日期）
- 支持**关键词搜索**（模糊匹配三记文本）
- 查询结果以列表形式展示（可在聊天区或独立面板中呈现）
- 分页加载，每次返回 20 条

### 4.6 草稿缓存

- 录入区内容实时或手动保存到后端 drafts 表
- 页面刷新 / 重新打开时自动恢复草稿
- 提交成功后清除对应草稿

---

## 5. 数据库设计

### 5.1 表结构

```sql
-- 每日三记
CREATE TABLE entries (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    date        DATE NOT NULL UNIQUE,        -- 记录日期，唯一
    did_today   TEXT NOT NULL,               -- 今天做了什么呢
    diary       TEXT NOT NULL,               -- 一句话日记
    plan        TEXT NOT NULL,               -- 明天想干什么
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 聊天记录（保留三个月，定时清理）
CREATE TABLE chat_messages (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    role        TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
    content     TEXT NOT NULL,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 草稿缓存（仅一行，upsert 更新）
CREATE TABLE drafts (
    id          INTEGER PRIMARY KEY CHECK(id = 1),  -- 单行约束
    did_today   TEXT DEFAULT '',
    diary       TEXT DEFAULT '',
    plan        TEXT DEFAULT '',
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### 5.2 索引

```sql
CREATE INDEX idx_entries_date ON entries(date);
CREATE INDEX idx_entries_text ON entries(did_today, diary, plan);  -- 全文模糊搜索
CREATE INDEX idx_chat_created ON chat_messages(created_at);
```

### 5.3 数据清理策略

- 聊天记录：后端定时任务每天检查，删除超过 3 个月的记录
- 日记条目：不自动删除，永久保留
- 数据库文件位置：`./data/fish.db`（项目根目录下）

---

## 6. API 设计

Base URL: `http://localhost:8000/api`

### 6.1 日记条目

| 方法 | 路径 | 说明 |
|------|------|------|
| `POST` | `/entries` | 创建今日记录（一天只能一条） |
| `GET` | `/entries` | 列表查询，支持 `?date_from=&date_to=&keyword=&page=&page_size=` |
| `GET` | `/entries/today` | 获取今日记录（检查是否已提交） |
| `GET` | `/entries/latest?limit=100` | 获取最新 N 条（供小鱼渲染） |
| `GET` | `/entries/{id}` | 获取单条详情 |

### 6.2 聊天

| 方法 | 路径 | 说明 |
|------|------|------|
| `POST` | `/chat` | 发送消息，SSE 流式返回 AI 回复 |
| `GET` | `/chat/history?limit=&before_id=` | 获取聊天历史（游标分页） |

### 6.3 草稿

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/draft` | 获取当前草稿 |
| `PUT` | `/draft` | 保存 / 更新草稿 |

### 6.4 提醒

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/reminder` | 获取昨天的"明天计划"作为今日提醒 |

---

## 7. 前端组件树

```
App
├── ReminderBanner              # 顶部提醒横幅
└── div (全屏小鱼缸容器)
    ├── FishTank (全屏)         # 小鱼游动主视觉区域
    │   └── Fish[]              # 多条鱼的 DOM 节点，CSS 动画驱动游动
    │       └── (onClick → EntryModal)
    ├── button (左下浮动)       # "📝 每日三记" → 打开 InputPanel modal
    ├── button (右下浮动)       # "💬 小鱼聊天" → 打开 ChatPanel modal
    ├── InputPanel (modal)      # 条件渲染：录入表单弹窗
    │   ├── TodayInput          # "今天做了什么呢"
    │   ├── DiaryInput          # "一句话日记"
    │   ├── PlanInput           # "明天想干什么"
    │   ├── DraftButton         # 保存草稿
    │   └── SubmitButton        # 提交
    ├── ChatPanel (modal)       # 条件渲染：聊天弹窗
    │   ├── SearchPanel         # 日记查询面板（可折叠）
    │   ├── MessageList         # 聊天消息列表（AI 消息用 MarkdownText 渲染）
    │   └── ChatInput           # 聊天输入框
    └── EntryModal              # 点击鱼弹出的日记详情模态框
```

---

## 8. 后端项目结构

```
backend/
├── main.py                 # FastAPI 入口，挂载路由
├── config.py               # 配置（数据库路径、API Key 加载）
├── database.py             # SQLAlchemy engine + session
├── models.py               # ORM 模型 (Entry, ChatMessage, Draft)
├── schemas.py              # Pydantic 请求/响应模型
├── routers/
│   ├── entries.py          # 日记条目路由
│   ├── chat.py             # 聊天路由
│   ├── draft.py            # 草稿路由
│   └── reminder.py         # 提醒路由
├── services/
│   ├── chat_service.py     # RAG 检索 + DeepSeek API 调用
│   └── cleanup.py          # 聊天记录定期清理
└── data/
    └── fish.db             # SQLite 数据库文件
```

---

## 9. 前端项目结构

```
frontend/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── api/
│   │   └── client.ts       # fetch 封装，统一请求
│   ├── components/
│   │   ├── ReminderBanner.tsx
│   │   ├── InputPanel.tsx
│   │   ├── FishTank.tsx
│   │   ├── Fish.tsx         # 单条鱼组件
│   │   ├── EntryModal.tsx
│   │   ├── ChatPanel.tsx
│   │   ├── MessageList.tsx
│   │   ├── ChatInput.tsx
│   │   └── SearchPanel.tsx
│   ├── hooks/
│   │   ├── useEntries.ts
│   │   ├── useChat.ts
│   │   └── useDraft.ts
│   └── types/
│       └── index.ts         # TypeScript 类型定义
```

---

## 10. 关键交互流程

### 10.1 每日记录提交流程

```
用户输入三记 → 点击"提交"
  → POST /api/entries
  → 后端校验今日是否已提交
    → 未提交：写入 entries 表，删除对应草稿，返回成功
    → 已提交：返回 409 Conflict
  → 前端刷新小鱼区（新鱼出现）
  → 录入区变为已提交状态
```

### 10.2 聊天问答流程

```
用户发送消息
  → POST /api/chat { message: "..." }
  → 后端检索相关日记条目（关键词 + 日期范围）
  → 拼接 system prompt: "你是一个日记助手，以下是用户的日记记录：{检索结果}。请基于这些内容回答用户问题。"
  → 调用 DeepSeek API (stream=True)
  → SSE 流式返回 AI 回复片段
  → 前端逐字渲染 AI 气泡
  → 流式结束后，双方消息写入 chat_messages 表
  → 若 API 调用失败 → 前端气泡显示 "出错了，请重试"
```

### 10.3 小鱼交互流程

```
页面加载
  → GET /api/entries/latest?limit=100
  → 渲染 100 条鱼在 FishTank 中
  → 鱼开始随机游动

用户点击一条鱼
  → 暂停该鱼的动画
  → 打开 EntryModal，展示当天三记
  → 用户关闭模态框 → 鱼恢复游动（放生）
```

---

## 11. 环境配置 (.env)

```env
API_KEY="sk-xxx"              # DeepSeek API Key
MODEL_ID="deepseek-v4-pro"   # 模型 ID
BASE_URL="https://api.deepseek.com"
```

- .env 文件加入 `.gitignore`
- 后端启动时从 .env 加载配置

---

## 12. 开发与部署

### 本地开发

```bash
# 后端
cd backend
pip install fastapi uvicorn sqlalchemy python-dotenv openai
uvicorn main:app --reload --port 8000

# 前端
cd frontend
npm install
npm run dev    # Vite dev server, proxy /api → localhost:8000
```

### 前端代理配置

Vite 配置中将 `/api` 请求代理到后端 8000 端口，避免跨域问题。

---

## 13. 已确认决策

| 事项 | 决策 |
|------|------|
| 小鱼 emoji | 🐟 🐠 🐡 🦈 🐳 🐋 🎏 等多种混用，随机选取 |
| 聊天输出方式 | SSE 流式输出，逐字渲染 |
| API 失败降级 | 显示 "出错了，请重试"，不阻塞 UI |
