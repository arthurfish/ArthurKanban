---
name: kanban-component-code
description: ArthurKanban 原型中可复用的 dnd-kit 组件完整代码
metadata: 
  node_type: memory
  type: reference
  originSessionId: 7385251c-fd21-4b02-9beb-77a76202a195
---

# Kanban 组件可复用代码

## 类型定义：src/types.ts

```ts
export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  created_at: number;
  updated_at: number;
  tags: string[];
  order: number;
}

export interface Lane {
  id: TaskStatus;
  title: string;
}
```

## 主控组件：src/components/KanbanBoard.tsx

核心逻辑：

```tsx
import { DndContext, DragOverlay, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';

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
  {lanes.map((lane) => (
    <Lane key={lane.id} id={lane.id} title={lane.title} tasks={tasksByLane[lane.id]} />
  ))}
  <DragOverlay>{activeTask ? <TaskCardOverlay task={activeTask} /> : null}</DragOverlay>
</DndContext>
```

完整代码见原型文件：`prototype/src/components/KanbanBoard.tsx`

## 泳道组件：src/components/Lane.tsx

```tsx
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';

export function Lane({ id, title, tasks }) {
  const { setNodeRef } = useDroppable({ id });
  const taskIds = tasks.map((t) => t.id);

  return (
    <div data-laneid={id} data-testid="lane">
      <div>{title} {tasks.length}</div>
      <div ref={setNodeRef}>
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task.id} task={task} />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
```

## 可拖拽卡片：src/components/SortableTaskCard.tsx

```tsx
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export function SortableTaskCard({ task, onClick }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      data-taskid={task.id}
      data-testid="task-card"
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(task.id)}
    >
      {task.title}
    </div>
  );
}
```

## 拖拽浮层：src/components/TaskCardOverlay.tsx

用于 `DragOverlay`，跟随鼠标显示卡片副本。

## 完整路径

- `C:\ArthurZone\coding_challenge\arthur-kanban\prototype\src\components\KanbanBoard.tsx`
- `C:\ArthurZone\coding_challenge\arthur-kanban\prototype\src\components\Lane.tsx`
- `C:\ArthurZone\coding_challenge\arthur-kanban\prototype\src\components\SortableTaskCard.tsx`
- `C:\ArthurZone\coding_challenge\arthur-kanban\prototype\src\components\TaskCardOverlay.tsx`

## Why

这些组件实现了 Kanban 的核心交互：跨泳道拖拽、泳道内排序、拖拽视觉反馈。可直接作为项目基础进行修改。

## How to apply

1. 将上述组件复制到目标项目
2. 替换 `Task` 类型和数据获取逻辑
3. 接入后端 `move` 接口
4. 用 [[playwright-drag-drop-testing]] 中的测试脚本验证

## Related

- [[dnd-kit-kanban-implementation]] 架构说明
- [[dnd-kit-cross-container-drag-drop]] 跨容器状态更新逻辑
- [[playwright-drag-drop-testing]] 测试方法
