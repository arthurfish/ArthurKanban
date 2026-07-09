---
name: dnd-kit-kanban-implementation
description: 使用 dnd-kit 实现 Kanban 看板拖拽的核心代码与架构
metadata: 
  node_type: memory
  type: project
  originSessionId: 7385251c-fd21-4b02-9beb-77a76202a195
---

# dnd-kit Kanban 实现要点

## 安装依赖

```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

当前原型使用版本：

- `@dnd-kit/core@6.3.1`
- `@dnd-kit/sortable@10.0.0`
- `@dnd-kit/utilities@3.2.2`

## 核心组件架构

```
<DndContext>
  <div style={{ display: 'flex' }}>
    {lanes.map(lane => (
      <Lane key={lane.id} ... />
    ))}
  </div>
  <DragOverlay />
</DndContext>
```

每个 `Lane` 内部：

```tsx
<SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
  {tasks.map(task => <SortableTaskCard key={task.id} task={task} />)}
</SortableContext>
```

## 关键配置

```tsx
const sensors = useSensors(
  useSensor(PointerSensor, {
    activationConstraint: { distance: 5 },
  })
);

<DndContext
  sensors={sensors}
  collisionDetection={closestCorners}
  onDragStart={handleDragStart}
  onDragOver={handleDragOver}
  onDragEnd={handleDragEnd}
>
```

- `PointerSensor` + `distance: 5`：防止点击误触发拖拽
- `closestCorners`：Kanban 布局下最自然的碰撞检测

## 拖拽状态设计

推荐状态结构（按 Lane 分组）：

```tsx
const [tasksByLane, setTasksByLane] = useState<Record<TaskStatus, Task[]>>({
  pending: [],
  in_progress: [],
  completed: [],
});
```

这种结构让跨容器移动逻辑更清晰。

## 关键注意点

1. `SortableContext` 的 `items` 必须是 `id` 数组，且每个 `useSortable({ id })` 的 `id` 唯一
2. `onDragOver` 负责实时移动，`onDragEnd` 负责最终确认
3. 拖拽时给原元素设置 `opacity: 0.4` 或背景色变化，提升体验
4. `DragOverlay` 中显示被拖元素的副本，跟随鼠标移动

## Why

dnd-kit 的 `SortableContext` 是围绕“单一列表排序”设计的，跨容器需要自己维护容器关系。按 Lane 分组的状态结构能最小化移动时的数组操作复杂度。

## How to apply

- 拷贝 [[kanban-component-code]] 中的 `KanbanBoard.tsx`、`Lane.tsx`、`SortableTaskCard.tsx`
- 替换自己的 `Task` 类型和数据来源
- 后端实现 `move(input: MoveTaskInput)` 接口

## Related

- [[kanban-component-code]] 可直接复用的组件代码
- [[dnd-kit-cross-container-drag-drop]] 跨容器状态更新细节
- [[playwright-drag-drop-testing]] 如何测试拖拽功能
