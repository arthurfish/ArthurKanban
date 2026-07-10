# ArthurKanban

一个类似 Trello 的简单看板应用。

## 技术栈

- 后端：Node.js + Express + tRPC + Drizzle ORM + SQLite
- 前端：React + TypeScript + TailwindCSS + MUI + Zustand + dnd-kit
- 测试：Vitest（后端） + Playwright（E2E）

## 项目结构

```
arthur-kanban
├── backend
│   └── src
│       ├── db          # Drizzle schema + DB setup
│       ├── domain      # Zod schemas + Task types
│       ├── trpc        # tRPC router
│       ├── tests       # Vitest tests
│       └── scripts     # seed script
└── frontend
    └── src
        ├── api         # tRPC client + mock router
        ├── components  # React components
        ├── context     # TasksContext + ToastContext
        ├── hooks       # task helpers
        ├── store       # Zustand store
        └── types.ts
```

## 安装说明

### 1. 前置条件

| 依赖 | 最低版本 | 说明 |
| --- | --- | --- |
| Node.js | ≥ 20 | 推荐使用 LTS 版本（项目在 Node 24 上验证通过） |
| npm | ≥ 10 | 随 Node 一起安装 |
| Git | 任意 | 克隆仓库 |
| Chrome | 任意 | E2E 测试使用系统 Chrome（`C:\Program Files\Google\Chrome\Application\chrome.exe`），见 `frontend/playwright.config.ts` |

> Windows 用户注意：Vite 默认端口 5173 在部分 Windows 环境会被系统拦截（EACCES），本项目已将前端固定为 **9877** 端口规避此问题。

### 2. 安装步骤

```bash
# 1. 克隆仓库
git clone <repo-url> arthur-kanban
cd arthur-kanban

# 2. 安装后端依赖
cd backend
npm install

# 3. 安装前端依赖
cd ../frontend
npm install
```

前端依赖较多（MUI、dnd-kit、ECharts、vite-plugin-pwa），首次安装约需 1–2 分钟。

### 3. 配置

项目通过环境变量配置，均为可选项，缺省即可运行：

**后端（`backend/`）**

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | `:memory:` | SQLite 数据库路径。**开发/验收建议设为文件路径**（如 `./data.sqlite`），否则进程重启数据丢失 |
| `PORT` | `3001` | 后端监听端口 |
| `NODE_ENV` | — | 设为 `development` 时会打印 tRPC 错误日志 |

**前端（`frontend/`）**

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| — | — | 前端通过 Vite dev proxy 把 `/trpc` 转发到 `http://localhost:3001`，见 `vite.config.ts`，无需额外配置 |

Windows (Git Bash) 设置环境变量的推荐写法：

```bash
export DATABASE_URL=./data.sqlite   # 仅对当前 shell 生效
```

如需切换前端端口，修改 `frontend/vite.config.ts` 中的 `server.port`，并同步修改 `playwright.config.ts` 的 `baseURL`。

### 4. 运行应用

需要**两个终端**分别运行前后端：

```bash
# 终端 1 —— 启动后端（带持久化数据库）
cd backend
export DATABASE_URL=./data.sqlite
npm run dev
# → Backend server listening on http://localhost:3001

# 终端 2 —— 启动前端
cd frontend
npx vite --port 9877
# → Local: http://localhost:9877/
```

浏览器打开 **http://localhost:9877** 即可使用。

**填充 Mock 数据（可选，方便手动验收）：**

```bash
cd backend
export DATABASE_URL=./data.sqlite
npx tsx src/scripts/seed.ts
# → Mock data seeded
```

**验证：**

```bash
curl http://localhost:3001/health          # {"status":"ok"}
curl http://localhost:3001/trpc/task.getAll  # 返回任务列表
```

**构建生产版本：**

```bash
cd frontend && npm run build    # 产物输出到 frontend/dist，含 PWA Service Worker
cd backend  && npm run build    # 产物输出到 backend/dist
```

