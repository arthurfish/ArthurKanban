---
name: dnd-kit-cross-container-drag-drop
description: dnd-kit 跨容器拖拽的状态更新与 order 重排逻辑
metadata: 
  node_type: memory
  type: project
  originSessionId: 7385251c-fd21-4b02-9beb-77a76202a195
---

# 跨容器拖拽状态更新逻辑

## 问题

dnd-kit 的 `SortableContext` 原生是为“单容器排序”设计的。Kanban 有 3 个 Lane（pending/in_progress/completed），必须自己实现：

1. 判断被拖拽元素当前在哪个容器
2. 判断鼠标悬停在哪个容器
3. 在不同容器之间移动元素
4. 重排源容器和目标容器的 `order`

## 核心实现

```tsx
function handleDragOver(event: DragOverEvent) {
  const { active, over } = event;
  if (!over) return;

  const activeId = active.id as string;
  const overId = over.id as string;
  if (activeId === overId) return;

  const activeContainer = findContainer(activeId);
  const overContainer = findContainer(overId);
  if (!activeContainer || !overContainer) return;

  setTasksByLane((prev) => {
    // 同容器：使用 arrayMove 重新排序
    if (activeContainer === overContainer) {
      const items = [...prev[activeContainer]];
      const oldIndex = items.findIndex((t) => t.id === activeId);
      const newIndex = items.findIndex((t) => t.id === overId);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return prev;

      const reordered = arrayMove(items, oldIndex, newIndex).map((t, i) => ({
        ...t,
        order: i,
      }));
      return { ...prev, [activeContainer]: reordered };
    }

    // 跨容器：移除 + 插入 + 重排 order
    const sourceItems = [...prev[activeContainer]];
    const destItems = [...prev[overContainer]];
    const activeIndex = sourceItems.findIndex((t) => t.id === activeId);
    if (activeIndex === -1) return prev;

    const [movedTask] = sourceItems.splice(activeIndex, 1);
    movedTask.status = overContainer;

    const overIndexInDest = destItems.findIndex((t) => t.id === overId);
    const overIndex = overIndexInDest !== -1 ? overIndexInDest : destItems.length;
    destItems.splice(overIndex, 0, movedTask);

    return {
      ...prev,
      [activeContainer]: sourceItems.map((t, i) => ({ ...t, order: i })),
      [overContainer]: destItems.map((t, i) => ({ ...t, order: i })),
    };
  });
}
```

## findContainer 实现

```tsx
const findContainer = useCallback(
  (id: string): TaskStatus | undefined => {
    if (LANES.some((l) => l.id === id)) {
      return id as TaskStatus;
    }
    for (const lane of LANES) {
      if (tasksByLane[lane.id].some((t) => t.id === id)) {
        return lane.id;
      }
    }
    return undefined;
  },
  [tasksByLane]
);
```

## 关键点

- `over.id` 可能是 Lane ID 或 Task ID，需分别处理
- 跨容器时，先 `splice` 移除，再 `splice` 插入，最后 `map` 重设 order
- `arrayMove` 仅用于同容器排序

## Why

设计契约要求 `order` 必须是连续整数。因此不能简单交换 order，必须重新整理整个 Lane 的 order。

## How to apply

- 将上述逻辑封装成 `moveTask` 工具函数
- 后端 `move` 接口应执行同样的重排逻辑
- 前端可以先本地更新状态，再同步调用后端 `move`

## Related

- [[dnd-kit-kanban-implementation]] 整体架构
- [[kanban-component-code]] 完整组件代码
