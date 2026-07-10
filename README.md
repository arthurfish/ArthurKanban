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

## 关键设计文档

DESIGN-CONTRACT.md: 设计契约，整个项目最重要的文档，包含了系统的所有重要设计，在Vibe Coding时保证系统的确定性和可维护性。在单次迭代中仅追加，保证设计和代码的一致性。
TESTING-PLAN.md: 测试大纲，用来保证代码实际上与设计契约相符
INCREMENT-1.md: 第一次增量设计，增加诸如“暗色模式”，渐进式应用之类的功能点。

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

## API 文档

由于此项目使用的是tRPC进行前后端的耦合，所以 API 均为tRPC函数

## 设计决策

SQLite: SQLite可以非常方便的在应用中实现ACID，不需要引入Docker，或预先安装数据库这些外部依赖。在AI辅助开发时可以大幅降低数据库配置的复杂性。而且SQLite的性能基本够用，即使是后续数据增多，再考虑PostgreSQL或其他数据库也问题不大。

Node.js: 相同的语言统一前端后端，无论是编码还是测试都方便。如果引入其他语言并且不用rpc的话，跨语言的REST接口文档可能带来额外的复杂度。

tRPC：减少了RESTful API开发的复杂度，并且实现了类型系统的跨端共用，而且内部还通过调用 Tanstack Query实现了服务端数据缓存功能，降低了应用在服务端状态管理上的复杂度

## 挑战和解决方案

因为这个项目是全程LLM Vibe Coding的，所以最大的问题是如何保证项目不会失控。失控不光只代码逻辑的失控，还包括样式的失控，功能的失控，复杂度的失控，对于人类来说理解难度的失控。

为了解决这个问题，我在粗粒度的层次上进行代码的控制，要求AI必须按照我的粗粒度设计完成组件。这样的好处是即降低了AI完成人物的难度，又增加了人类程序员对于项目的控制程度。得益于设计，项目加入诸如“暗色模式”的增量功能时修改非常顺畅，少有把项目改崩的可能性。

测试驱动开发是让AI能够无人值守开发的关键。当测试大纲被固定了下来，测试代码也就隐形的被固定了下来。我可以通过检验测试大纲是否和项目设计相一致，检验测试代码是否和测试大纲相一致的方式控制整个程序，保证产出的是可以工作的代码而非空洞的充斥着正确的废话的文档。

项目的总设计思路是契约驱动，降低复杂性，让项目更加简单易于理解。关键数据结构，关键函数被契约锁定，AI改不了。组件层次，粗粒度样式和职责也被契约锁定，AI不应该改偏。我不打算提早考虑性能问题。我尽量降低了编码时的不确定性，让AI产出的代码可以理解，可以作为基础进行修改，避免成为屎山代码或大泥球。

契约不仅定义了逻辑的边界，更定义了错误的边界。只要保证契约的内部一致性，代码就是随时可替换的。这样就让代码的质量不依赖于LLM的抽卡式设计，并且可以维护，可以理解。

就像React中界面是状态的函数一样，代码本质上也是设计的函数，应该被设计决定。就像React中的单向数据流保证了逻辑的易于理解，单向的设计代码流保证了代码的可维护性。

## 未来改进

这个项目没有考虑多少性能问题，比如在Task的order属性的连续正整数的保证会带来大量数据库读写，比如搜索是直接在前端搜索对于大量数据来说可能造成性能瓶颈，比如SQLite不像PostgreSQL那样支持多版本并发控制。

但是关键是，这些问题在这个阶段都不重要。可交付可维护的产品是最重要，灵活的对外界的需求作出反应是最重要的。只要数据还在，性能出现瓶颈了，可以改的。

首先要做正确的事情，然后让事情作对，然后让事情做快，应该是这样的顺序，而不是一股脑全都干。