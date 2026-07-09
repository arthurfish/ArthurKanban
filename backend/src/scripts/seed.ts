import { resetDb, initDb } from '../db/index.ts';
import { appRouter } from '../trpc/router.ts';

async function seed() {
  resetDb();
  initDb();
  const caller = appRouter.createCaller({});

  const tasks = [
    { title: '设计数据库 Schema', description: '定义 tasks 表结构', status: 'completed' as const, priority: 'high' as const, tags: ['db', 'schema'] },
    { title: '实现 tRPC Router', description: '实现 task 的增删查改', status: 'completed' as const, priority: 'high' as const, tags: ['backend', 'trpc'] },
    { title: '搭建前端脚手架', description: 'Vite + React + Tailwind + MUI', status: 'in_progress' as const, priority: 'medium' as const, tags: ['frontend'] },
    { title: '集成 dnd-kit', description: '实现看板拖拽', status: 'in_progress' as const, priority: 'high' as const, tags: ['frontend', 'dnd'] },
    { title: '编写 Playwright 测试', description: '覆盖核心用户故事', status: 'pending' as const, priority: 'medium' as const, tags: ['test'] },
    { title: '填充 Mock 数据', description: '方便手动验收', status: 'pending' as const, priority: 'low' as const, tags: ['data'] },
  ];

  for (const t of tasks) {
    await caller.task.create(t);
  }
  console.log('Mock data seeded');
}

seed().catch(console.error);
