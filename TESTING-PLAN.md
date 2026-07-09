# ArthurKanban 系统测试大纲

## 一、后端测试大纲

> **技术栈**：Vitest + 真实 SQLite 数据库（每个测试文件使用独立的临时 `.sqlite` 文件，测试后自动清理）  
> **绝对不 Mock 数据库层**，直接走 Drizzle ORM → SQLite 全链路  
> **Zod 校验**：所有 tRPC 入参强制校验，不符合的必须拒绝并返回明确的错误

---

### 1. `getAll` — 获取全部任务

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| 1.1 | 空数据库查询 | 返回 `[]`，无报错 | 数据库零行 |
| 1.2 | 多任务查询 | 返回所有任务，字段完整 | — |
| 1.3 | 返回结果按 `status` → `order` 排序 | pending 在前，completed 在后；同 status 内按 order 升序 | 多泳道混合 |
| 1.4 | 时间戳为 UNIX 毫秒整数 | `created_at` / `updated_at` 是 `number` 类型 | — |
| 1.5 | `tags` 字段反序列化正确 | 数据库中逗号分隔字符串 → 返回 `string[]` | 空字符串 → `[]`；含特殊字符的 tag |
| 1.6 | 大量数据（100+ 条） | 全部返回，无分页遗漏，性能可接受 | 压力边界 |

---

### 2. `create` — 创建任务

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| 2.1 | 仅传 `title`（最小输入） | 成功创建；`description=""`、`status="pending"`、`priority="medium"`、`tags=[]`、`order=0` | 所有可选字段缺省值验证 |
| 2.2 | 传全部字段 | 全部字段按传入值保存 | — |
| 2.3 | 自动生成 `id`（UUID v4 格式） | 返回的 `id` 匹配 UUID v4 正则 | — |
| 2.4 | 自动生成 `created_at` 和 `updated_at` | 二者为当前时间附近的毫秒时间戳，差值 <100ms | — |
| 2.5 | `order` 自动设为目标泳道最大值 +1 | 创建 3 个 pending 任务，order 依次为 0, 1, 2 | — |
| 2.6 | 在不同 status 泳道创建 | 各自泳道的 order 独立从 0 开始 | pending 有 2 个时，创建 in_progress 的 order 应为 0 |
| 2.7 | **`title` 为空字符串 `""`** | **Zod 拒绝**，返回校验错误 | 核心约束 |
| 2.8 | **`title` 为纯空格 `"   "`** | **Zod 拒绝**（trim 后为空） | SQL CHECK 也要求 `length(trim(title)) > 0` |
| 2.9 | **`title` 缺失（`undefined`）** | **Zod 拒绝**，required 字段缺失 | — |
| 2.10 | `status` 为非法值 `"done"` | **Zod 拒绝**，enum 校验失败 | — |
| 2.11 | `priority` 为非法值 `"urgent"` | **Zod 拒绝** | — |
| 2.12 | `tags` 中包含空字符串 `["", "valid"]` | 拒绝或过滤（取决于 Zod schema 定义） | 边界输入 |
| 2.13 | `tags` 中包含逗号 `"tag,with,comma"` | 正确处理（因为存储用逗号分隔，需验证不会导致读取错误） | 存储边界 |
| 2.14 | `title` 超长字符串（10000 字符） | 成功保存或合理拒绝 | 存储上限 |
| 2.15 | `title` 包含特殊字符（emoji、中文、HTML 标签） | 原样保存，无注入风险 | — |
| 2.16 | **额外字段注入**（传入 `{ title: "x", __proto__: ..., admin: true }`） | Zod `strict()` 拒绝未知字段 | 安全边界 |

---

### 3. `update` — 更新任务基本信息

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| 3.1 | 仅更新 `title` | title 变更，其他字段不变 | — |
| 3.2 | 仅更新 `description` | description 变更 | — |
| 3.3 | 仅更新 `priority` | priority 变更 | — |
| 3.4 | 仅更新 `tags` | tags 变更，数据库存储正确更新 | — |
| 3.5 | 同时更新多个字段 | 所有指定字段变更 | — |
| 3.6 | **`updated_at` 自动更新** | 更新后 `updated_at > created_at`，且为当前时间附近 | — |
| 3.7 | **`created_at` 不被修改** | 更新前后 `created_at` 相同 | — |
| 3.8 | **`status` 不可通过 update 修改** | 传入 status 字段被 Zod 忽略或拒绝 | 契约约束 |
| 3.9 | **`order` 不可通过 update 修改** | 传入 order 字段被 Zod 忽略或拒绝 | 契约约束 |
| 3.10 | **`id` 不存在** | 返回明确错误（如 404 或 NOT_FOUND） | — |
| 3.11 | **`id` 缺失** | **Zod 拒绝**，required 字段缺失 | — |
| 3.12 | **`id` 为非字符串（数字、null）** | **Zod 拒绝** | 类型安全 |
| 3.13 | **`title` 更新为空字符串 `""`** | **Zod 拒绝** | 核心约束 |
| 3.14 | **`title` 更新为纯空格** | **Zod 拒绝** | — |
| 3.15 | `priority` 为非法值 | **Zod 拒绝** | — |
| 3.16 | **不传任何可更新字段**（只传 id） | 要么拒绝，要么 no-op 但 `updated_at` 仍更新 | 边界 |
| 3.17 | **额外字段注入** | Zod `strict()` 拒绝 | 安全 |

---

### 4. `delete` — 删除任务

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| 4.1 | 正常删除存在的任务 | 返回 `{ success: true }`，数据库中不再存在该任务 | — |
| 4.2 | 删除后 `getAll` 不包含该任务 | 验证端到端一致性 | — |
| 4.3 | **删除后 order 连续性** | 删除 pending 中 order=1 的任务后，原 order=2 变为 1，order=3 变为 2，… | **核心约束**：order 必须是从 0 开始的连续整数序列 |
| 4.4 | 删除泳道中第一个任务（order=0） | 后续所有任务 order -1 | 边界 |
| 4.5 | 删除泳道中最后一个任务 | 其他任务 order 不变 | 边界 |
| 4.6 | 删除泳道中唯一任务 | 泳道清空，无 order 重排问题 | 边界 |
| 4.7 | **`id` 不存在** | 返回 `{ success: false }` 或抛出 NOT_FOUND 错误 | — |
| 4.8 | **`id` 缺失** | **Zod 拒绝** | — |
| 4.9 | **`id` 为非字符串** | **Zod 拒绝** | 类型安全 |
| 4.10 | **`id` 为空字符串 `""`** | **Zod 拒绝**（不匹配 UUID 格式） | — |
| 4.11 | 重复删除同一 id | 第二次返回失败 | 幂等性 |

---

### 5. `move` — 移动任务（拖拽核心）

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| **同泳道重排** | | | |
| 5.1 | 同泳道内：从 order=0 移到 order=2 | 原 1→0, 2→1, 被移任务→2；order 序列仍连续 | — |
| 5.2 | 同泳道内：从末尾移到开头 | 其他元素后移 | — |
| 5.3 | 同泳道内：移到原位 | no-op 或 order 不变，无数据损坏 | 边界 |
| **跨泳道移动** | | | |
| 5.4 | pending→in_progress（插入末尾） | 原泳道剩余任务 order 重排连续；目标泳道 order 连续 | — |
| 5.5 | pending→in_progress（插入中间） | 目标泳道插入点之后的任务 order +1 | — |
| 5.6 | 从有 3 个任务的泳道移到空泳道 | 被移任务 order=0；原泳道剩余 2 个 order 重排为 0,1 | 边界 |
| 5.7 | 移动唯一任务到另一泳道 | 原泳道清空；目标泳道 order 连续 | 边界 |
| 5.8 | 三个泳道之间的链式移动 | A→B→C，每次移动后各泳道 order 均连续 | 复杂场景 |
| **校验与异常** | | | |
| 5.9 | **`id` 不存在** | 返回错误 | — |
| 5.10 | **`id` 缺失** | **Zod 拒绝** | — |
| 5.11 | **`newStatus` 非法值** | **Zod 拒绝** | — |
| 5.12 | **`newOrder` 为负数** | **Zod 拒绝**（`order >= 0`） | — |
| 5.13 | **`newOrder` 为浮点数（1.5）** | **Zod 拒绝**（必须为整数） | — |
| 5.14 | **`newOrder` 超出目标泳道范围** | 合理处理：clamp 到 [0, maxOrder+1] 或拒绝 | 边界 |
| 5.15 | **`newOrder` 缺失** | **Zod 拒绝** | — |
| 5.16 | `updated_at` 在移动后更新 | 所有受影响的任务 `updated_at` 都被刷新 | — |
| 5.17 | 移动后 `getAll` 验证 | 返回的数据中每个 status 的 order 都是从 0 开始的连续整数 | **完整性断言** |

---

### 6. 数据库层测试

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| 6.1 | Schema 约束：`title` 为空字符串直接 INSERT | SQLite CHECK 约束触发错误 | 即使绕过 Zod 也有 DB 兜底 |
| 6.2 | Schema 约束：非法 `status` 直接 INSERT | CHECK 约束触发 | — |
| 6.3 | Schema 约束：非法 `priority` 直接 INSERT | CHECK 约束触发 | — |
| 6.4 | Schema 约束：`order` 为负数直接 INSERT | CHECK 约束触发 | — |
| 6.5 | 索引存在性验证 | `idx_tasks_status_order` 和 `idx_tasks_updated_at` 存在 | — |
| 6.6 | 数据库迁移可重复执行 | `CREATE TABLE IF NOT EXISTS` 幂等性 | — |

---

### 7. Zod Schema 单元测试

> 独立验证 Zod schema 的校验逻辑，确保所有非法输入被正确拒绝。

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| 7.1 | `createTaskSchema` 最小合法输入 | `parse` 通过，返回含缺省值的完整对象 | — |
| 7.2 | `createTaskSchema` 各字段非法值 | 每个字段的每种非法输入均抛出 `ZodError` | 空字符串、非法 enum、错误类型 |
| 7.3 | `updateTaskSchema` 禁止 `status` 和 `order` | 传入这两个字段时被 strip 或报错 | 契约约束 |
| 7.4 | `moveTaskSchema` 必填字段校验 | `id`、`newStatus`、`newOrder` 缺失时均报错 | — |
| 7.5 | `moveTaskSchema` 类型校验 | `newOrder` 为浮点数、负数、非数字时报错 | — |
| 7.6 | `deleteTaskSchema` 必填与类型校验 | `id` 缺失、非字符串、空字符串时报错 | — |
| 7.7 | 所有 schema 的 `strict()` 模式 | 传入未知字段时报错 | 防注入 |
| 7.8 | Zod 错误信息可读性 | `ZodError.issues` 包含明确的 `path` 和 `message` | 开发者体验 |

---

## 二、前端 E2E 测试大纲（Playwright）

> **技术栈**：Playwright + 真实后端（启动真实的 Node.js + Express + tRPC + SQLite 数据库，而非 Mock）  
> **网络拦截**：使用 Playwright 的 `page.route()` 拦截 tRPC HTTP 请求，注入延迟、篡改响应、模拟错误，测试前端在异常网络条件下的健壮性  
> **参考**：`dnd-prototype/playwright-tests/kanban.spec.ts` 中的 raw mouse event 拖拽方式  
> **浏览器**：使用系统 Chrome（`executablePath`）  
> **关键 `data-*` 属性**：`data-taskid`、`data-laneid`、`data-testid`

---

### 1. 应用启动与初始渲染

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E1.1 | 页面加载成功 | 无白屏，无 console error | — |
| E1.2 | AppHeader 正确渲染 | 应用图标、应用名称、搜索框、用户头像均可见 | — |
| E1.3 | 搜索框默认显示"搜索"placeholder | — | — |
| E1.4 | 默认显示看板视图（KanbanView） | 三个泳道可见：pending、in_progress、completed | — |
| E1.5 | 泳道从左到右排列 | pending 在最左，completed 在最右 | — |
| E1.6 | 后端数据正确加载 | 卡片内容与数据库中的任务一致 | — |

---

### 2. 看板视图（KanbanView）— 泳道与卡片渲染

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E2.1 | 泳道 Header 显示 | 泳道名 + 省略号菜单图标 | — |
| E2.2 | 空泳道显示占位符 | 无卡片的泳道有视觉提示 | — |
| E2.3 | 卡片按 order 排列 | 从上到下 order 递增 | — |
| E2.4 | 卡片显示标题和内容预览 | 内容正确截断，超长显示省略号 | — |
| E2.5 | 卡片显示优先级 badge | — | — |
| E2.6 | 卡片显示 tags | badge 形式 | — |
| E2.7 | 泳道内容溢出时显示滚动条 | 创建 20+ 任务到同一泳道 | 溢出边界 |
| E2.8 | 水平溢出时显示水平滚动条 | 缩小窗口宽度至泳道越界 | — |
| E2.9 | 鼠标悬浮卡片时显示操作按钮 | "改变优先级" 和 "删除" 图标出现在右下角 | — |

---

### 3. 拖拽（Drag & Drop）— 核心交互

> 使用 raw mouse events：`mouse.move → mouse.down → mouse.move(小幅) → mouse.move(目标) → mouse.up`  
> 先移动 5px+ 以满足 dnd-kit 的 `activationConstraint: { distance: 5 }`

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E3.1 | **同泳道内重排序** | 拖拽后 order 更新，后端数据一致 | — |
| E3.2 | **pending → in_progress 跨泳道** | 卡片从 pending 消失，出现在 in_progress；后端 status 更新 | — |
| E3.3 | **pending → completed 跨泳道** | 跳过中间泳道 | — |
| E3.4 | **in_progress → pending 反向跨泳道** | — | — |
| E3.5 | **拖到空泳道** | 卡片 order 变为 0 | 边界 |
| E3.6 | **拖到目标泳道中间** | 插入点之后的卡片 order 正确重排 | — |
| E3.7 | **拖到目标泳道末尾** | order = max + 1 | — |
| E3.8 | 拖拽过程中显示 DragOverlay | 视觉反馈正确 | — |
| E3.9 | 拖拽取消（拖到无效区域释放） | 卡片回到原位，数据不变 | 异常 |
| E3.10 | **快速连续拖拽多个卡片** | 每次拖拽都正确完成，无竞态 | 并发边界 |
| E3.11 | **拖拽后立即刷新页面** | 后端数据已持久化，刷新后状态正确 | 持久化验证 |
| E3.12 | **拖拽后验证后端 API** | 调用 `getAll` 验证每个泳道 order 连续 | 端到端数据一致性 |

---

### 4. 创建任务

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E4.1 | 点击泳道 Footer 的 "+添加卡片" 按钮 | 弹出创建表单/对话框 | — |
| E4.2 | 仅输入标题创建 | 成功创建，默认 status=pending，priority=medium | — |
| E4.3 | 填写全部字段创建 | 所有字段正确保存 | — |
| E4.4 | **标题为空提交** | 前端阻止提交或显示错误提示 | 异常输入 |
| E4.5 | **标题为纯空格提交** | 拒绝 | 异常输入 |
| E4.6 | 新创建的任务出现在对应泳道底部 | order = 当前最大 + 1 | — |
| E4.7 | 创建后在表格视图中也可见 | 数据一致性 | — |
| E4.8 | 泳道 Header 菜单中的"添加任务" | 功能同 Footer 按钮 | — |

---

### 5. 删除任务

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E5.1 | 悬浮卡片点击"删除"图标 | 卡片从界面消失 | — |
| E5.2 | 删除后底部弹出 Toast 含"撤销"按钮 | — | — |
| E5.3 | **点击"撤销"恢复任务** | 任务回到原位，order 恢复 | 核心交互 |
| E5.4 | **Toast 消失后不再能撤销** | 超时后撤销按钮不可用 | 时间边界 |
| E5.5 | 删除后后端数据已删除 | 刷新页面后任务不存在 | 持久化验证 |
| E5.6 | **删除后 order 连续性** | 被删任务之后的卡片 order 自动 -1 | — |
| E5.7 | 泳道 Header 菜单中的"清空任务" | 该泳道所有任务被删除 | 批量操作 |
| E5.8 | **清空唯一有任务的泳道** | 泳道变为空状态 | 边界 |
| E5.9 | 表格视图中悬浮 Row 点击"删除" | 同样可删除，有 Toast | — |

---

### 6. 任务详情（TaskDetail）

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E6.1 | 点击卡片弹出模态详情窗口 | 暗色遮罩，水平竖直居中 | — |
| E6.2 | 详情显示：标题、优先级 badge、tags 列表（胶囊 badge）、描述 | 布局从上到下 | — |
| E6.3 | **点击标题 → 显示文本输入框** | 允许编辑 | — |
| E6.4 | **修改标题后失焦 → 自动保存** | 标题更新，后端数据一致 | — |
| E6.5 | **清空标题后失焦 → 不保存** | 标题恢复原值 | 核心约束 |
| E6.6 | **标题改为纯空格 → 不保存** | 恢复原值 | 边界 |
| E6.7 | **点击优先级 badge → 右侧显示优先级列表** | 选择后优先级更新 | — |
| E6.8 | 修改优先级后端数据一致 | 刷新后仍为新优先级 | — |
| E6.9 | **点击描述 → 显示文本输入框 + 保存/取消按钮** | — | — |
| E6.10 | 编辑描述点击"保存" | 描述更新，后端一致 | — |
| E6.11 | 编辑描述点击"取消" | 描述不变 | — |
| E6.12 | **失焦（点击遮罩）关闭详情** | — | — |
| E6.13 | 内容过多时详情面板有滚动条 | 上下边距相同 | — |
| E6.14 | PC 端详情距顶部固定距离，有最大高度限制 | — | — |

---

### 7. 表格视图（TaskTableView）

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E7.1 | 切换到表格视图 | 显示表格，列：Title、优先级、泳道名、Tags、Description | — |
| E7.2 | 每行显示正确数据 | 标题和描述截断，超出省略号 | — |
| E7.3 | 点击行打开 TaskDetail | 同看板视图的详情逻辑 | — |
| E7.4 | **排序：按优先级** | 高→中→低 或反之 | — |
| E7.5 | **排序：按更新时间** | 升降序切换正确 | — |
| E7.6 | **排序：按创建时间** | 升降序切换正确 | — |
| E7.7 | 切换排序方式菜单 | AppHeaderController 中的菜单可展开 | — |
| E7.8 | 表格视图中的删除功能 | 悬浮 Row 显示删除图标 | — |
| E7.9 | 空数据库时表格视图 | 显示空状态 | 边界 |

---

### 8. 搜索功能

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E8.1 | 搜索框输入关键词 | 下方弹出结果列表 | — |
| E8.2 | 按 Title 搜索 | 匹配结果正确 | — |
| E8.3 | 按 Description 搜索 | 匹配结果正确 | — |
| E8.4 | 搜索结果不干扰其他 DOM 布局 | 结果列表浮层，不影响泳道/表格 | — |
| E8.5 | 搜索结果展示：title、优先级、tags、description | 各项截断 | — |
| E8.6 | **点击搜索结果 → 展开 TaskDetail** | 同看板视图的详情逻辑 | — |
| E8.7 | **清空搜索框 → 结果列表消失** | — | — |
| E8.8 | **搜索无结果** | 显示空状态或无弹出 | 边界 |
| E8.9 | **搜索特殊字符**（`<script>`、emoji） | 无 XSS，正常搜索 | 安全边界 |
| E8.10 | **搜索中文内容** | 正确匹配 | 国际化 |

---

### 9. 筛选功能

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E9.1 | 按优先级筛选（单选） | 只显示对应优先级的任务 | — |
| E9.2 | 按优先级筛选（多选） | 多个优先级同时显示 | — |
| E9.3 | **取消所有优先级筛选 → 显示全部** | 空数组 = 不筛选 | — |
| E9.4 | 按 Tag 筛选 | 只显示含该 tag 的任务 | — |
| E9.5 | **按 Tag 筛选（多选）** | 多个 tag 同时显示 | — |
| E9.6 | 看板视图 + 筛选 | 各泳道只显示匹配任务 | — |
| E9.7 | 表格视图 + 筛选 | 只显示匹配行 | — |
| E9.8 | **筛选 + 搜索组合** | 同时生效，结果正确交集 | 复杂组合 |
| E9.9 | **筛选后拖拽** | 筛选状态下拖拽行为正确 | 交互组合 |
| E9.10 | **筛选结果为空** | 泳道/表格显示空状态 | 边界 |

---

### 10. 视图切换

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E10.1 | 看板 → 表格 | 数据一致，无丢失 | — |
| E10.2 | 表格 → 看板 | 数据一致，泳道排列正确 | — |
| E10.3 | 筛选/搜索状态在视图切换后保持 | — | — |
| E10.4 | 看板特有控件（Table 模式下不显示排序菜单） | AppHeaderController 根据视图模式显示不同控件 | — |

---

### 11. 响应式与移动端

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E11.1 | 手机端一次聚焦 1 个泳道 | 居中展示 | — |
| E11.2 | 点击相邻泳道切换聚焦 | — | — |
| E11.3 | 手机端 TaskDetail 占满全屏 | 左上角 "x" 关闭按钮 | — |
| E11.4 | 不同分辨率（1920×1080, 1400×900, 375×667） | 布局正确适应 | — |

---

### 12. 异常与容错

| # | 测试用例 | 验证点 | 边界/异常 |
|---|---------|--------|----------|
| E12.1 | **后端断开时操作** | 前端显示网络错误提示 | 断网 |
| E12.2 | **后端恢复后数据一致** | 重连后 `getAll` 数据正确 | — |
| E12.3 | **快速点击操作** | 双击删除、快速连击创建等不产生重复请求 | 竞态 |
| E12.4 | **浏览器后退按钮** | 应用状态不崩溃 | — |
| E12.5 | **页面刷新后状态恢复** | 从后端重新加载数据，UI 一致 | — |
| E12.6 | **XSS 防护** | 在 title/description 中输入 `<img onerror=alert(1)>` | 安全 |

---

## 三、乐观更新与网络健壮性测试大纲（Playwright Route 拦截）

> **目的**：验证前端在发起 tRPC 请求后，是否立即乐观更新 UI（不等后端响应），并在后端返回成功/失败时正确处理回滚。同时验证各种异常网络条件下的前端健壮性。  
> **技术栈**：Playwright + **真实后端**（Node.js + Express + tRPC + SQLite），使用 Playwright 的 `page.route()` 拦截 HTTP 请求  
> **核心机制**：通过 `page.route(url, handler)` 拦截前端发出的 tRPC 请求，可以：  
> - **注入延迟**：`setTimeout` 后再调用 `route.continue()` 或 `route.fulfill()`  
> - **篡改响应**：`route.fulfill({ status, body })` 返回伪造的错误响应  
> - **中断请求**：`route.abort('failed')` 模拟网络断开  
> - **按序控制**：对同一 URL 模式注册多次 handler，按调用顺序返回不同结果  
> 
> 从而精确测试乐观更新的三个阶段：**立即更新 → 等待响应 → 确认/回滚**

### Playwright Route 拦截模式参考

```typescript
// 1. 对特定 tRPC 端点注入延迟
await page.route('**/trpc/task.move', async (route) => {
  await new Promise(r => setTimeout(r, 2000)); // 延迟 2s 再放行
  await route.continue();
});

// 2. 返回伪造的 500 错误
await page.route('**/trpc/task.delete', async (route) => {
  await route.fulfill({
    status: 500,
    contentType: 'application/json',
    body: JSON.stringify({
      error: { message: 'Internal server error', code: -32603 }
    }),
  });
});

// 3. 模拟网络断开
await page.route('**/trpc/task.update', async (route) => {
  await route.abort('failed');
});

// 4. 按调用次数返回不同结果（第一次失败，第二次成功）
let callCount = 0;
await page.route('**/trpc/task.move', async (route) => {
  callCount++;
  if (callCount === 1) {
    await route.fulfill({ status: 500, contentType: 'application/json', body: '...' });
  } else {
    await route.continue();
  }
});

// 5. 清除拦截规则（恢复真实后端）
await page.unroute('**/trpc/task.move');
```

---

### 1. 乐观更新 — 拖拽移动（move）

| # | 测试用例 | Route 拦截策略 | 验证点 | 边界/异常 |
|---|---------|---------------|--------|----------|
| M1.1 | 拖拽后 UI 立即更新 | 拦截 `task.move`，延迟 2000ms 后 `continue()` | 拖拽释放后卡片**立即**出现在目标泳道，不等待 2s | 核心：乐观更新即时性 |
| M1.2 | 拖拽期间显示加载状态（可选） | 拦截 `task.move`，延迟 2000ms | 卡片已在目标位置，但有微妙的"pending"视觉提示 | UX 细节 |
| M1.3 | 后端确认成功后 UI 保持不变 | 拦截 `task.move`，延迟 500ms 后 `continue()` | 延迟结束后卡片仍在目标位置，无闪烁或跳动 | — |
| M1.4 | **后端 500 后 UI 回滚** | 拦截 `task.move`，`fulfill({ status: 500 })` | 卡片**自动回到**原泳道原位，order 恢复 | **核心：回滚正确性** |
| M1.5 | **回滚后 order 连续性** | 同上 | 回滚后原泳道和目标泳道的 order 均为连续整数序列 | 数据完整性 |
| M1.6 | **回滚后显示错误 Toast** | 同上 | 用户收到操作失败的提示 | UX |
| M1.7 | **网络中断后 UI 回滚** | 拦截 `task.move`，`abort('failed')` | 网络断开场景下卡片回到原位 | 断网回滚 |
| M1.8 | **同泳道重排序乐观更新** | 拦截 `task.move`，延迟 2000ms | 拖拽后同泳道内卡片立即重排 | — |
| M1.9 | **同泳道重排序失败回滚** | 拦截 `task.move`，返回 500 | 卡片回到重排前的位置 | — |
| M1.10 | **快速连续拖拽 + 第一次失败** | 按调用计数：第 1 次返回 500，第 2 次 `continue()` | 第一次回滚，第二次成功；最终状态正确 | **竞态边界** |
| M1.11 | **快速连续拖拽 + 第二次失败** | 按调用计数：第 1 次 `continue()`，第 2 次返回 500 | 第一次保持，第二次回滚；最终状态正确 | **竞态边界** |
| M1.12 | **两次都失败** | 拦截 `task.move`，始终返回 500 | 两次都回滚到最初状态 | 连续失败 |
| M1.13 | **tRPC 校验错误（BAD_REQUEST）** | 拦截并返回 `400` + Zod 校验错误体 | 前端正确处理 schema 错误（不应回滚到无效状态） | 业务错误 vs 网络错误 |

---

### 2. 乐观更新 — 创建任务（create）

| # | 测试用例 | Route 拦截策略 | 验证点 | 边界/异常 |
|---|---------|---------------|--------|----------|
| M2.1 | 创建后卡片立即出现 | 拦截 `task.create`，延迟 2000ms | 提交后卡片**立即**出现在目标泳道底部 | 即时性 |
| M2.2 | 乐观创建的卡片使用临时 id | 拦截 `task.create`，延迟 2000ms | 卡片可见但 id 为临时值，后端返回后替换为真实 UUID | id 切换无闪烁 |
| M2.3 | 后端确认成功后 id 替换 | 拦截 `task.create`，延迟 500ms 后 `continue()` | 临时 id 被替换为真实 id，卡片位置和内容不变 | — |
| M2.4 | **后端 500 后卡片消失** | 拦截 `task.create`，`fulfill({ status: 500 })` | 乐观创建的卡片被移除，泳道恢复创建前状态 | **回滚** |
| M2.5 | **创建失败后 order 恢复** | 同上 | 乐观创建时其他卡片的 order 调整全部恢复 | order 连续性 |
| M2.6 | **创建失败后显示错误 Toast** | 同上 | 用户收到提示，可重试 | UX |
| M2.7 | **网络中断后创建回滚** | 拦截 `task.create`，`abort('failed')` | 卡片消失 + 网络错误提示 | 断网 |
| M2.8 | **创建后立即拖拽该卡片（后端尚未响应）** | 拦截 `task.create`，延迟 3000ms | 乐观创建的卡片可被立即拖拽，不崩溃 | **竞态边界** |
| M2.9 | 创建后立即刷新页面 | 拦截 `task.create`，延迟 2000ms 期间 `page.reload()` | 由于后端尚未确认，刷新后卡片不存在 | 持久化边界 |
| M2.10 | **创建请求被发送（端到端验证）** | 拦截 `task.create`，检查 request body | 请求体符合 `CreateTaskInput` 契约，字段完整 | 请求格式验证 |

---

### 3. 乐观更新 — 删除任务（delete）

| # | 测试用例 | Route 拦截策略 | 验证点 | 边界/异常 |
|---|---------|---------------|--------|----------|
| M3.1 | 删除后卡片立即消失 | 拦截 `task.delete`，延迟 2000ms | 点击删除后卡片**立即**从界面移除 | 即时性 |
| M3.2 | 删除后立即显示 Toast 含"撤销" | 拦截 `task.delete`，延迟 2000ms | Toast 立即出现，不等后端 | — |
| M3.3 | 后端确认成功后 Toast 自然消失 | 拦截 `task.delete`，延迟 500ms 后 `continue()` | Toast 按正常超时消失 | — |
| M3.4 | **后端 500 后卡片恢复** | 拦截 `task.delete`，`fulfill({ status: 500 })` | 卡片**自动回到**原位，order 恢复 | **回滚** |
| M3.5 | **删除失败后 order 连续性** | 同上 | 回滚后该泳道 order 仍为从 0 开始的连续整数 | 数据完整性 |
| M3.6 | **删除失败后显示错误 Toast** | 同上 | 覆盖或替换原有的撤销 Toast，显示失败提示 | UX |
| M3.7 | **网络中断后删除回滚** | 拦截 `task.delete`，`abort('failed')` | 卡片恢复 + 网络错误提示 | 断网 |
| M3.8 | **乐观删除后立即点击"撤销"** | 拦截 `task.delete`，延迟 3000ms | 撤销和后端确认竞态：若撤销请求先到达（通过拦截观察请求发出顺序），行为取决于设计 | **竞态边界** |
| M3.9 | **乐观删除后撤销 + 后端 500** | 拦截 `task.delete`，延迟 1000ms 后返回 500 | 撤销和失败同时发生，最终卡片应存在 | **双重竞态** |
| M3.10 | **批量清空泳道 + 部分失败** | 对多个 `task.delete` 请求：部分 `continue()`，部分返回 500 | 成功的被删除，失败的恢复 | 批量部分失败 |
| M3.11 | **批量清空泳道 + 全部失败** | 拦截所有 `task.delete`，返回 500 | 所有卡片恢复 | 批量回滚 |

---

### 4. 乐观更新 — 更新任务（update）

| # | 测试用例 | Route 拦截策略 | 验证点 | 边界/异常 |
|---|---------|---------------|--------|----------|
| M4.1 | 修改标题后 UI 立即更新 | 拦截 `task.update`，延迟 2000ms | 失焦后标题**立即**显示新值 | 即时性 |
| M4.2 | 后端确认成功后保持不变 | 拦截 `task.update`，延迟 500ms 后 `continue()` | 延迟结束后标题仍为新值 | — |
| M4.3 | **后端 500 后标题回滚** | 拦截 `task.update`，`fulfill({ status: 500 })` | 标题**恢复为修改前**的值 | **回滚** |
| M4.4 | **标题回滚后显示错误提示** | 同上 | 用户知道修改未成功 | UX |
| M4.5 | 修改优先级后 badge 立即更新 | 拦截 `task.update`，延迟 2000ms | badge 颜色/文字立即变化 | — |
| M4.6 | **优先级更新失败后 badge 回滚** | 拦截 `task.update`，返回 500 | badge 恢复为修改前的优先级 | — |
| M4.7 | 修改描述后 UI 立即更新 | 拦截 `task.update`，延迟 2000ms | 点击保存后描述立即变为新值 | — |
| M4.8 | **描述更新失败后回滚** | 拦截 `task.update`，返回 500 | 描述恢复为修改前，编辑框可重新打开修改 | — |
| M4.9 | **修改 tags 后乐观更新** | 拦截 `task.update`，延迟 2000ms | badge 列表立即变化 | — |
| M4.10 | **tags 更新失败后回滚** | 拦截 `task.update`，返回 500 | badge 列表恢复原状 | — |
| M4.11 | **网络中断后更新回滚** | 拦截 `task.update`，`abort('failed')` | 所有字段回滚 + 网络错误提示 | 断网 |
| M4.12 | **快速连续修改同一字段** | 按调用计数：第 1 次返回 500，第 2 次 `continue()` | 第一次回滚，第二次保持；最终值为第二次的修改 | **竞态边界** |
| M4.13 | **修改标题同时拖拽该卡片** | 拦截 `task.update` 和 `task.move`，均延迟 3000ms | 两个乐观操作并发，不互相干扰 | **跨操作竞态** |

---

### 5. 网络边界与异常场景

| # | 测试用例 | Route 拦截策略 | 验证点 | 边界/异常 |
|---|---------|---------------|--------|----------|
| M5.1 | **超长延迟（10s）** | 拦截所有 tRPC 请求，延迟 10000ms | UI 保持乐观状态不变，无超时自动回滚（除非设计了超时机制） | 慢网络 |
| M5.2 | **超时后自动回滚（如有超时机制）** | 拦截，延迟 30000ms | 超过配置的超时阈值后自动回滚并提示 | 超时策略 |
| M5.3 | **全部请求网络中断** | 拦截所有 `**/trpc/**`，`abort('failed')` | 所有乐观更新回滚 + 全局网络错误提示 | 完全断网 |
| M5.4 | **服务端 500 错误** | 拦截，`fulfill({ status: 500 })` | 乐观更新回滚 + 服务器错误提示 | 服务端崩溃 |
| M5.5 | **服务端 503 服务不可用** | 拦截，`fulfill({ status: 503 })` | 回滚 + 可重试提示 | 临时故障 |
| M5.6 | **服务端 409 冲突** | 拦截，`fulfill({ status: 409 })` | 回滚 + 冲突提示（如"数据已被修改"） | 并发冲突 |
| M5.7 | **服务端返回畸形 JSON** | 拦截，`fulfill({ status: 200, body: '{invalid json' })` | 前端 JSON 解析容错，不崩溃 | 畸形响应 |
| M5.8 | **服务端返回空响应体** | 拦截，`fulfill({ status: 200, body: '' })` | 前端容错处理 | 空响应 |
| M5.9 | **乐观更新期间页面刷新** | 拦截，延迟 5000ms 期间触发 `page.reload()` | 刷新后从后端重新加载，乐观状态丢失（正确行为） | 持久化边界 |
| M5.10 | **多个操作同时 pending** | 拦截 `task.move` 和 `task.delete`，均延迟 2000ms | 两个乐观更新独立存在，互不干扰 | 并发操作 |
| M5.11 | **多个操作同时 pending + 部分失败** | 拖拽请求 `continue()`，删除请求返回 500 | 拖拽保持，删除回滚 | 部分失败 |
| M5.12 | **getAll 初始加载失败** | 拦截 `task.getAll`，`abort('failed')` | 页面显示加载失败状态，有重试按钮 | 启动容错 |
| M5.13 | **getAll 初始加载超时** | 拦截 `task.getAll`，延迟 15000ms | loading 状态持续，不显示空白看板 | 慢启动 |
| M5.14 | **间歇性网络（请求交替成功失败）** | 按调用计数：奇数次 `continue()`，偶数次返回 500 | 前端稳定处理交替的成功/失败 | 不稳定网络 |

---

### 6. Route 拦截测试基础设施

```typescript
// 通用拦截工具函数（建议放入 e2e test helpers）

/** 对指定 tRPC procedure 注入延迟后放行 */
async function interceptWithDelay(page: Page, procedure: string, delayMs: number) {
  await page.route(`**/trpc/${procedure}`, async (route) => {
    await new Promise(r => setTimeout(r, delayMs));
    await route.continue();
  });
}

/** 对指定 tRPC procedure 返回指定 HTTP 状态码 */
async function interceptWithError(page: Page, procedure: string, status: number, message?: string) {
  await page.route(`**/trpc/${procedure}`, async (route) => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify({
        error: { message: message || `HTTP ${status}`, code: status },
      }),
    });
  });
}

/** 对指定 tRPC procedure 模拟网络中断 */
async function interceptWithAbort(page: Page, procedure: string) {
  await page.route(`**/trpc/${procedure}`, async (route) => {
    await route.abort('failed');
  });
}

/** 按调用顺序返回不同结果 */
async function interceptSequence(
  page: Page,
  procedure: string,
  behaviors: Array<{ type: 'continue' } | { type: 'error'; status: number } | { type: 'abort' }>
) {
  let idx = 0;
  await page.route(`**/trpc/${procedure}`, async (route) => {
    const behavior = behaviors[Math.min(idx++, behaviors.length - 1)];
    if (behavior.type === 'continue') await route.continue();
    else if (behavior.type === 'error') await route.fulfill({ status: behavior.status, contentType: 'application/json', body: '...' });
    else await route.abort('failed');
  });
}
```

---

## 四、测试基础设施

### 后端测试 Setup/Teardown

```
每个测试文件:
  beforeAll  → 创建临时 SQLite 文件 → 运行 migration → 初始化 Drizzle
  afterAll   → 关闭连接 → 删除临时 .sqlite 文件
  beforeEach → TRUNCATE / 清空 tasks 表（保证测试隔离）
```

### E2E 测试 Setup/Teardown

```
全局 setup:
  → 启动真实后端（Node.js + Express + tRPC），使用临时 SQLite
  → 启动前端 Vite dev server
  → 等待两者 ready

每个测试文件:
  beforeEach → 清空数据库 → 插入 seed 数据（可选）
  afterAll   → 清理临时文件

全局 teardown:
  → 停止前端和后端进程
  → 删除临时数据库文件
```

### 测试执行命令（预期）

```bash
# 后端测试
npx vitest run --config vitest.config.ts

# E2E 测试
npx playwright test --config playwright.config.ts

# 全部测试
npm run test:all
```
