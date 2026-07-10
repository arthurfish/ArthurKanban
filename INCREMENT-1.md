下一阶段任务：

支持深色模式，键盘快捷键，PWA支持，Task统计。

AppUIState是真理的唯一来源。

在AppHeader Controleler中用户图标之前，搜索框之后，加入深色模式按钮，一键切换浅色深色。在AppUIState里加入themeMode: 'light' | 'dark'进行状态切换。TailwindCSS和MUI的深色模式应该同时被修改。

引入快捷键，要求在KanbanView按“a”在默认泳道新建一个任务，按“f”打开顶部的筛选菜单，按“s”打开顶部的搜索菜单。在AppUIState中引入isFilterMenuOpen: boolean来控制筛选菜单的开启于关闭。

PWA策略：缓存所有静态资源，接口数据应该也被缓存，离线时只允许查看不允许修改。AppUIState中引入isOffline: boolean管理这个状态。

Task统计：使用Echart对Task进行可视化。从上到下布局。分别是
任务状态占比，饼图，直观展示 Pending, In Progress, Completed 的比例。

任务优先级分布，柱状图，X 轴为优先级（High, Medium, Low），Y 轴为任务数量，柱子颜色按优先级区分。

任务燃尽/创建趋势，折线图：按天统计任务的创建数量（读取 created_at）。

追加测试用例

#,测试用例,操作步骤,验证点
S1,深色模式切换,点击深色模式 Toggle 按钮,<html> 标签被添加 dark class，MUI 组件背景色变为深色阈值。
S2,快捷键隔离,"聚焦到搜索框，按下 ""a"" 键","输入框内容变为 ""a""，不触发新建任务逻辑。"
S3,快捷键触发,"在非输入状态下按下 ""s"" 键","焦点自动转移至 [data-testid=""global-search-input""]。"
S4,离线只读模式,通过 Playwright 模拟离线 context.setOffline(true),出现离线提示 Banner，所有删除按钮/添加按钮从 DOM 中消失或变为 disabled。
S5,统计视图展示,切换至 Statistics 视图,存在三个 ECharts canvas 容器，且不抛出渲染错误。