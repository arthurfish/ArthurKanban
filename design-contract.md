项目名称：ArthurKanban

功能：一个类似Trello的简单看板项目。用户能够通过软件增删查改任务，并用不同的视图显示任务。

---

数据库：SQLite

所有原始数据类型由Zod定义，需要时使用Zod导出类型。

后端：Node.js + Express + Drizzle ORM

前后端耦合：tRPC

前端核心技术栈：React+TypeScript+TailwindCSS+MUI+Zustand+dnd-kit(https://github.com/clauderic/dnd-kit)

其中TailwindCSS只管布局，MUI只管组件。绝对不使用TailwindCSS直接控制MUI组件的样式。Zustand只处理客户端状态，所有服务端状态均使用tRPC获取。tPRC同时在前端负责状态的乐观更新。

后端职责：处理所有前端同步调用的tRPC请求，处理数据的简单增删查改。

后端测试标准：

- 要求对所有tPRC传入的数据进行强制校验，不符合必须能够拒绝。
- 对于tRPC涉及的Router，要有一个对应的MockRouter方便前端进行测试。

---

领域数据结构：

```markdown
//关于核心数据结构Task的定义。直接从原始文档复制的。
//与原始文档不同的是这些属性全部绝对不能为空。哪怕是空的意思，也要用对应类型的空值而不是NULL表示，例如对于字符串则使用“”。
//所有时间戳用UNIX时间戳。不考虑时区问题。
Each task should have:
- `id` (unique identifier)
- `title` (string, required)
- `description` (string, optional)
- `status` (enum: "pending", "in_progress", "completed")
- `priority` (enum: "low", "medium", "high")
- `created_at` (timestamp)
- `updated_at` (timestamp)
- `tags` (array of strings, optional)//在数据库存储中使用逗号分隔的字符串存储
//Task 额外添加字段
order：整数，用来标识在泳道中的顺序。单个泳道的元素中所有order必须为一个从零开始的连续整数序列。
对于order，此版本为了简单性不考虑因为这个设计引入的数据库性能问题。
```

---

界面：

看板视图<KanbanView>，职责是处理核心看板逻辑，包括泳道显示，添加卡片，Drag&Drop处理。

任务详情视图<TaskDetail>，职责是显示并允许编辑单个任务的细节信息。包括封面标题，以Badge模式显示domain的tags列表。描述是纯文本。

表格任务视图<TaskTableView>，职责是用类似数据库或Excel表格的形式展示并允许编辑当前的任务。

---

```html
<KanbanView>
水平竖直占满父容器。
PC端样式: 同时展示多个泳道，从左到右排列，
溢出处理：泳道水平越界则加水平滚动条。
手机端样式: 一次居中聚焦展示1个泳道，部分展示两侧泳道，左右点击相邻泳道切换当前聚焦泳道。
要能处理拖动，包括不同Lane的左右拖动，单个TaskCard的跨Lane拖动。每次拖动之后重排Lane或Task的Order。
在当前的版本中，系统中有且仅有3个Lane，分别对应task的三个status。Lane没有独立的数据结构，而是默认根据Task的status决定。
3个Lane从左到右依次为："pending", "in_progress", "completed"
	<Lane>
		Lane是泳道，泳道是一个列表，从上到下按照domain.task里的order展示。
		最大高度应该是剩余容器高度，如果内容溢出则用滚动条显示。
		它的宽度由子元素决定。
		<LaneHeader>
		两端对齐。从左到右依次为泳道名，省略号菜单图表。这个菜单中含有“添加任务”，“清空任务”的选项
    宽度占满
		</LaneHeader>
		然后是从上到下排列一系列TaskCard
		<TaskCard>
		Task是任务卡片。长宽比用Rem固定。从上到下布局，首先是Task的Title，其次是Task的内容预览。
		无论是Title还是内容，都需要截断，超出部分用省略号补全。
		当鼠标移动到它上面时，右下角展示“改变优先级”和“删除”的Icon按钮。
		对于删除的逻辑：删除则直接删除Task，不弹出模态对话框，但是要在底部弹出一个Toast，里面包含“撤销”按钮，当点击撤销时重新把Task放进去。
		这里的删除是硬删除，这个版本中不考虑关于这个的性能损耗。
		当点击Card的时候，弹出模态（暗色遮罩）窗口，水平竖直居中展示任务详情视图TaskDetail。失焦时关闭详情视图。
		如果是PC，TaskDetail应该距离容器（或整个屏幕）上方的距离固定Rem，最大高度应该是个给定的Rem值，保证当内容足够长时高度也被限制。
		如果是手机，则TaskDetail占满整个屏幕，同时左上角增加一个“x”的Icon，点击则关闭。
		TaskDetail在内容过多时，上下边距应该相同。
	
		</TaskCard>
		<LaneFooter>
		左对齐。显示一个“+添加卡片”的按钮。“+”是Icon
		<LaneFooter>
	</Lane>
	
</KanbanView>
```

```html
<TaskTableView>
它水平竖直都占满整个父元素。
这个组件的职责和KanbanView相似，核心目的都是展示Task。但是不展示Lane，而是直接展示Task。
从上到下罗列行，每行占满所有空间。
<TaskTableRow>
表格的每一栏分别是Task的Title，Task的优先级，Task所属Lane的Title，Task的Tags，Task的内容Description
Title和description都要截断，超出部分用省略号代替。
每一行不可编辑，但是可以点击打开对应的TaskDetail进行编辑。
鼠标悬浮在每一个Row时，右端中间显示“删除”的Icon。
</TaskTableRow>

</TaskTableView>
```

```html
<TaskDetail>
它的长宽由外部给定。布局从上到下，每个子元素水平占满空间。溢出时使用滚动条。
<TaskDetailHeader>
从上到下布局子元素，每个元素占满水平空间。它要分别显示Task的标题，Task的优先级，Task的Tags列表。
点击Task的标题会显示文本输入框，允许修改。失去焦点后自动保存。
用户不能把标题清空，如果清空，则不进行修改
优先级显示为一个badge。点击后右侧显示优先级列表，允许用户改变优先级。
对于每个Tag要用胶囊外形的badge显示。
<TaskDetailHeader>

<TaskDetailDescription>
显示Task内容，用纯文本表示。
点击后会显示文本输入框，允许修改。编辑状态会在下面显示两个按钮，保存和取消。两个按钮之前加上Icon。
</TaskDetailDescription>
</TaskDetail>
```

```html
<AppHeader>
水平占满整个容器，宽度固定Rem。两端对齐。从左到右依次分别为应用图标Icon和应用名称，控制栏AppHeaderController，搜索框（固定Rem长度），用户头像。
要保证搜索框是居中对齐的。搜索框默认显示“搜索”
搜索框是用来搜索Task的，从Task的Description，Title进行搜索，不调用后端，而是直接在前端简单的搜索。
在这个版本中，假设数据量不大，这样完全可以在客户端进行Task的操作。
搜索时在搜索框下方弹出结果列表，这个结果列表不能干扰其他dom元素的布局。点击某个搜索结果之后，要展开TaskDetail。
点击搜索结果展开TaskDetail的逻辑和KanbanView是一样的，响应式渲染逻辑也相同。
展开的每一列的搜索或者说筛选结果的显示顺序如下：title（注意截断），优先级，tags（截断），description（截断）
<AppHeaderController>
呈现各个控制组件
对于Table模式，则显示“切换排序方式”（菜单，点击后有“优先级”，“更新时间”，“创建时间”）
对于Kanban，Table模式，显示“筛选”（菜单，点击后展开“优先级”，“Tag”）
</AppHeaderController>
</AppHeader>
```

---

项目结构：

arthur-kanban

- frontend
    - src
        - api
            - trpc-client.ts
        - components
            - KanbanView.tsx
            - …
        - tests
        - App.tsx
- backend
    - src
        - db
        - domain
        - trpc
        - tests

---

开发计划：

- 根据本文档（即数据/函数契约）和测试大纲为后端除tRPC之外的部分构建测试代码，保证实现TDD所说的红灯
- 完成后端除tRPC之外的编码，然后迭代运行测试/修复，完成后端的开发阶段。
- 初始化前端的脚手架，在前端集成测试所有trpc请求，要求完成所有乐观更新。注意使用真实的后端而不是mock的后端。
- 完成前端的剩余代码，然后进行测试，先完整的编写的测试代码，然后进行测试。在编写DnD部分相关代码前务必参考dnd-prototype/dnd-memory里面的内容，参考dnd-prototype的可以成功运行的代码编写dnd相关部分。
- 进行E2E的测试，首先保证用户故事能够被顺利的执行完毕，保证对于异常输入要能正常的反应。在测试的过程中使用Playwright的拦截功能注入异常，不依赖Mock测试软件的可靠程度。
- 在所有测试都通过之后，在数据库里填入Mock数据，方便我手动查看验收。

开发注意事项：

全程细粒度使用Git提交，在一个阶段的内部的子阶段层次进行git提交。比如前端脚手架初始化之后要Git提交，写完前端trpc请求提交一次，写完测试代码后提交一次，测试完全通过后提交一次。每次提交log里要说明当前所处的阶段，完成的任务，这个阶段的回顾，后续的计划。

测试应该按照测试大概的要求完成。每个测试函数必须指明是根据测试大纲的那一条进行编写的，写明类似“7.1”之类的编号，这样方便进行定位。测试大纲的一条内容可以有多个函数对应。但每个函数必须对应一条测试大纲。

---

```tsx
//数据契约
// 1. 核心枚举定义
type TaskStatus = 'pending' | 'in_progress' | 'completed';
type TaskPriority = 'low' | 'medium' | 'high';

// 2. Task 实体定义
interface Task {
  id: string;                  // UUID (v4)
  title: string;               // 必须非空且长度大于0
  description: string;         // 纯文本。若无内容则为 ""
  status: TaskStatus;
  priority: TaskPriority;
  created_at: number;          // UNIX 毫秒时间戳
  updated_at: number;          // UNIX 毫秒时间戳
  tags: string[];              // 字符串数组。若无标签则为 []
  order: number;               // 大于等于0的整数，决定在同 status 下的排序
}

type TaskViewMode = 'kanban' | 'table';
type TaskSortOption = 'priority' | 'updated_at' | 'created_at';

interface AppUIState {
  // 1. 全局视图控制
  currentView: TaskViewMode;           // 默认: 'kanban'
  activeTaskId: string | null;     // 控制 TaskDetail 模态框/侧边栏的展示。null 表示未打开任何详情

  // 2. 搜索控制
  searchQuery: string;             // 针对 Title 和 Description 的前端过滤，默认: ""

  // 3. 筛选控制 (Kanban 与 Table 共用)
  filterPriorities: TaskPriority[];//// 若为 []，则表示不筛选
  filterTags: string[];             // 若为 []，则表示不筛选

  // 4. 排序控制 (仅 Table 视图使用)
  tableSortBy: TaskSortOption;  //默认按优先级排序
  tableSortDesc: boolean;          // true 为降序，false 为升序
}
```

```sql
CREATE TABLE tasks (
    id TEXT PRIMARY KEY,
    
    -- 核心内容：禁止为空字符串
    title TEXT NOT NULL CHECK(length(trim(title)) > 0),
    description TEXT NOT NULL DEFAULT '',
    
    -- 枚举类型通过 CHECK 约束实现安全检查
    status TEXT NOT NULL CHECK(status IN ('pending', 'in_progress', 'completed')),
    priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high')),
    
    -- UNIX时间戳，使用 INTEGER 存储
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    
    -- 使用逗号分隔的字符串表示数组
    tags TEXT NOT NULL DEFAULT '',
    
    -- order是SQL保留字，需加双引号。要求为非负整数
    "order" INTEGER NOT NULL CHECK("order" >= 0)
);

-- 索引优化（根据前端常用的客户端排序/全量拉取场景设计）
-- 1. 加速按状态拉取并按顺序排列的查询（看板初始加载）
CREATE INDEX idx_tasks_status_order ON tasks(status, "order");

-- 2. 加速按时间同步数据的查询
CREATE INDEX idx_tasks_updated_at ON tasks(updated_at);
```

---

函数契约

```sql
// 创建任务时的输入参数
interface CreateTaskInput {
	id: string;                   // 必填，前端生成uuid，后端只管存，这样方便乐观更新
  title: string;                // 必填：必须非空
  description?: string;         // 可选：缺省为 ""
  status?: TaskStatus;          // 可选：缺省为 "pending"
  priority?: TaskPriority;      // 可选：缺省为 "medium"
  tags?: string[];              // 可选：缺省为 []
  // 注意：不需要传入 created_at, updated_at, order，由后端自动生成计算。id也可以由后端自动生成计算。
}

// 更新普通信息的输入参数
interface UpdateTaskInput {
  id: string;                   // 必填：目标任务的ID
  title?: string;
  description?: string;
  priority?: TaskPriority;
  tags?: string[];
  // 注意：不包含 status 和 order，因为它们涉及复杂的重排逻辑，由专门的移动接口处理
}

// 拖拽任务改变泳道或顺序的输入参数
interface MoveTaskInput {
  id: string;                   // 必填：被拖拽的任务ID
  newStatus: TaskStatus;        // 必填：目标泳道（即使是在原泳道内拖拽也要传）
  newOrder: number;             // 必填：插入目标泳道后的新 order 索引
}

interface TaskRouterContract {
  /**
   * 获取所有任务
   * 
   * @description 初始加载时调用，拉取数据库中所有未删除的任务。由于数据量假设不大，不进行分页。
   * @returns {Task[]} 返回按 status 和 order 排序后的所有任务列表。
   */
  getAll(): Promise<Task[]>;

  /**
   * 创建新任务
   * 
   * @description 在数据库中创建一条新任务。新任务的 order 应自动被设置为目标 status 泳道中的最大 order + 1（排在最后）。
   * @param {CreateTaskInput} input - 任务初始数据。
   * @returns {Task} 返回创建成功后的完整任务对象（包含生成的 id 和时间戳）。
   */
  create(input: CreateTaskInput): Promise<Task>;

  /**
   * 更新任务（仅限基本信息）
   * 
   * @description 更新任务的标题、描述、优先级或标签。自动更新 updated_at 时间戳。
   * @param {UpdateTaskInput} input - 包含任务 ID 和需要更新的字段。
   * @returns {Task} 返回更新后的完整任务对象。
   */
  update(input: UpdateTaskInput): Promise<Task>;

  /**
   * 删除任务
   * 
   * @description 彻底从数据库中移除指定任务。该状态泳道中 order 大于被删除任务的，其 order 需要自动 -1，以保证 order 连续（可选优化，为保证简单性也可不处理）。
   * @param {{ id: string }} input - 要删除的任务 ID。
   * @returns {{ success: boolean }} 返回删除是否成功的布尔值。
   */
  delete(input: { id: string }): Promise<{ success: boolean }>;

  /**
   * 移动任务（处理 Drag & Drop）
   * 
   * @description 处理任务跨泳道或同泳道内的顺序改变。后端需保证原位置和新位置的 order 序列保持连续，并更新 updated_at。
   * @param {MoveTaskInput} input - 包含任务 ID、目标泳道和新的 order。
   * @returns {Task[]} 返回受影响的整个 Task 列表（方便前端全量更新，或者返回 success 由客户端 invalidate 触发重新拉取）。
   */
  move(input: MoveTaskInput): Promise<{ success: boolean }>;
}

interface AppUIActions {
  /**
   * 切换全局视图模式
   * 
   * @param {TaskViewMode} mode - 'kanban' 或 'table'
   * @returns {void}
   */
  setViewMode: (mode: TaskViewMode) => void;
  

  /**
   * 打开任务详情面板/模态框
   * 
   * @param {string} taskId - 需要展示详情的任务 ID
   * @returns {void}
   */
  openTaskDetail: (taskId: string) => void;

  /**
   * 关闭任务详情面板
   * 
   * @returns {void}
   */
  closeTaskDetail: () => void;

  /**
   * 设置搜索关键词
   * 
   * @description 用于前端直接根据标题和描述过滤任务列表
   * @param {string} query - 用户输入的搜索字符串
   * @returns {void}
   */
  setSearchQuery: (query: string) => void;
  

  /**
   * 切换优先级筛选
   * 
   * @description 如果传入的优先级已存在于 filterPriorities 中，则移除；否则添加。如果数组为空，表示不进行优先级过滤。
   * @param {TaskPriority} priority - 要切换过滤状态的优先级
   * @returns {void}
   */
  togglePriorityFilter: (priority: TaskPriority) => void;

  /**
   * 切换标签筛选
   * 
   * @description 如果传入的 tag 已存在于 filterTags 中，则移除；否则添加。
   * @param {string} tag - 要切换过滤状态的标签名
   * @returns {void}
   */
  toggleTagFilter: (tag: string) => void;

  /**
   * 设置表格视图的排序方式
   * 
   * @param {TaskSortOption} sortBy - 按何种字段排序 (优先级, 创建时间, 更新时间)
   * @param {boolean} isDesc - 是否降序
   * @returns {void}
   */
  setTableSort: (sortBy: TaskSortOption, isDesc: boolean) => void;
}
```
