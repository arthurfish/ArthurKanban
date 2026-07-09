---
name: arthur-kanban-project-overview
description: ArthurKanban 项目背景、技术栈与设计契约要点
metadata: 
  node_type: memory
  type: project
  originSessionId: 7385251c-fd21-4b02-9beb-77a76202a195
---

# ArthurKanban 项目概述

## 项目背景

ArthurKanban 是一个类 Trello 的简单看板项目，核心功能包括：

- 增删查改任务
- 多视图展示任务（Kanban 视图、表格视图、任务详情视图）
- 按泳道（status）组织的拖拽排序

## 技术栈

- **数据库**：SQLite
- **后端**：Node.js + Express + Drizzle ORM
- **前后端通信**：tRPC
- **前端**：React + TypeScript + TailwindCSS + MUI + Zustand + dnd-kit
- **规则约束**：
  - TailwindCSS 只管布局，MUI 只管组件
  - 不使用 TailwindCSS 直接控制 MUI 组件样式
  - Zustand 只处理客户端状态，服务端状态使用 tRPC 获取

## 核心数据结构

```ts
type TaskStatus = 'pending' | 'in_progress' | 'completed';
type TaskPriority = 'low' | 'medium' | 'high';

interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  created_at: number;
  updated_at: number;
  tags: string[];
  order: number;  // 单个 status 下的连续整数顺序
}
```

## 泳道规则

- 系统中只有 3 个 Lane，分别对应 task 的 3 个 status
- Lane 没有独立数据结构，由 Task.status 决定
- 从左到右顺序：`pending` → `in_progress` → `completed`
- 单个 Lane 内 Task 的 `order` 必须是从 0 开始的连续整数

## Why

这些约束决定了拖拽实现必须同时处理：

1. 跨 status 移动 Task
2. 重新计算源 Lane 和目标 Lane 的 order
3. 保证 order 的连续性

## How to apply

- 在实现后端 `move` 接口时，必须重新整理源 status 和目标 status 下的 order
- 前端拖拽后，可以先本地更新状态并同步调用 `move(input)`
- 前端排序策略使用 `verticalListSortingStrategy`，碰撞检测使用 `closestCorners`

## Related

- [[dnd-kit-kanban-implementation]] 看板拖拽的具体实现
- [[dnd-kit-cross-container-drag-drop]] 跨泳道拖拽的状态更新逻辑
