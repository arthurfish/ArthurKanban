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

## 快速开始

### 安装依赖

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 启动开发服务器

```bash
# 后端
cd backend && npm run dev

# 前端（新终端）
cd frontend && npm run dev
```

后端运行在 http://localhost:3001，前端运行在 http://localhost:9877。

### 填充 Mock 数据

```bash
cd backend
export DATABASE_URL=./data.sqlite
npx tsx src/scripts/seed.ts
```

### 运行测试

```bash
# 后端测试
cd backend && npm test

# E2E 测试（需要先启动前后端）
cd frontend && npx playwright test
```
