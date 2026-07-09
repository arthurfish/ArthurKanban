import { describe, it, expect, beforeEach } from 'vitest';
import { appRouter } from '../trpc/router.ts';
import { initDb, resetDb } from '../db/index.ts';

describe('Backend TaskRouter', () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(async () => {
    resetDb(':memory:');
    initDb();
    caller = appRouter.createCaller({});
  });

  describe('1. getAll', () => {
    it('1.1 returns empty array for empty database', async () => {
      const tasks = await caller.task.getAll();
      expect(tasks).toEqual([]);
    });

    it('1.2 returns all created tasks with full fields', async () => {
      await caller.task.create({ title: 'Task A' });
      await caller.task.create({ title: 'Task B', status: 'in_progress' });
      const tasks = await caller.task.getAll();
      expect(tasks.length).toBe(2);
      expect(tasks[0]).toHaveProperty('id');
      expect(tasks[0]).toHaveProperty('created_at');
    });

    it('1.3 orders by status then order', async () => {
      await caller.task.create({ title: 'P2' });
      await caller.task.create({ title: 'P1' });
      await caller.task.create({ title: 'I1', status: 'in_progress' });
      const tasks = await caller.task.getAll();
      expect(tasks[0].title).toBe('P2');
      expect(tasks[1].title).toBe('P1');
      expect(tasks[2].title).toBe('I1');
    });

    it('1.5 deserializes tags correctly', async () => {
      await caller.task.create({ title: 'T', tags: ['a', 'b'] });
      const [task] = await caller.task.getAll();
      expect(task.tags).toEqual(['a', 'b']);
    });
  });

  describe('2. create', () => {
    it('2.1 creates task with minimal input and correct defaults', async () => {
      const task = await caller.task.create({ title: 'Test' });
      expect(task.title).toBe('Test');
      expect(task.description).toBe('');
      expect(task.status).toBe('pending');
      expect(task.priority).toBe('medium');
      expect(task.tags).toEqual([]);
      expect(task.order).toBe(0);
    });

    it('2.3 generates uuid id', async () => {
      const task = await caller.task.create({ title: 'X' });
      expect(task.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    });

    it('2.5 assigns increasing orders in same lane', async () => {
      const a = await caller.task.create({ title: 'A' });
      const b = await caller.task.create({ title: 'B' });
      const c = await caller.task.create({ title: 'C' });
      expect(a.order).toBe(0);
      expect(b.order).toBe(1);
      expect(c.order).toBe(2);
    });

    it('2.6 separate lanes start order from 0', async () => {
      const p = await caller.task.create({ title: 'P' });
      const i = await caller.task.create({ title: 'I', status: 'in_progress' });
      expect(p.order).toBe(0);
      expect(i.order).toBe(0);
    });

    it('2.7 rejects empty title', async () => {
      await expect(caller.task.create({ title: '' } as any)).rejects.toThrow();
    });

    it('2.8 rejects whitespace-only title', async () => {
      await expect(caller.task.create({ title: '   ' } as any)).rejects.toThrow();
    });

    it('2.9 rejects missing title', async () => {
      await expect(caller.task.create({} as any)).rejects.toThrow();
    });

    it('2.16 rejects extra fields', async () => {
      await expect(caller.task.create({ title: 'T', admin: true } as any)).rejects.toThrow();
    });
  });

  describe('3. update', () => {
    it('3.1 updates title', async () => {
      const created = await caller.task.create({ title: 'Old' });
      const updated = await caller.task.update({ id: created.id, title: 'New' });
      expect(updated.title).toBe('New');
    });

    it('3.6 updates updated_at', async () => {
      const created = await caller.task.create({ title: 'T' });
      await new Promise((r) => setTimeout(r, 10));
      const updated = await caller.task.update({ id: created.id, title: 'U' });
      expect(updated.updated_at).toBeGreaterThan(created.updated_at);
    });

    it('3.8 ignores status in update', async () => {
      const created = await caller.task.create({ title: 'T' });
      const updated = await caller.task.update({ id: created.id, status: 'completed' as any });
      expect(updated.status).toBe('pending');
    });

    it('3.10 rejects non-existent id', async () => {
      await expect(caller.task.update({ id: '00000000-0000-0000-0000-000000000000', title: 'X' })).rejects.toThrow('Task not found');
    });

    it('3.13 rejects empty title', async () => {
      const created = await caller.task.create({ title: 'T' });
      await expect(caller.task.update({ id: created.id, title: '' })).rejects.toThrow();
    });
  });

  describe('4. delete', () => {
    it('4.1 deletes existing task', async () => {
      const t = await caller.task.create({ title: 'D' });
      const res = await caller.task.delete({ id: t.id });
      expect(res.success).toBe(true);
      expect(await caller.task.getAll()).toEqual([]);
    });

    it('4.3 maintains order continuity after delete', async () => {
      const a = await caller.task.create({ title: 'A' });
      const b = await caller.task.create({ title: 'B' });
      const c = await caller.task.create({ title: 'C' });
      await caller.task.delete({ id: b.id });
      const tasks = await caller.task.getAll();
      expect(tasks.map((t) => t.order)).toEqual([0, 1]);
    });
  });

  describe('5. move', () => {
    it('5.1 same lane reorder', async () => {
      const a = await caller.task.create({ title: 'A' });
      const b = await caller.task.create({ title: 'B' });
      const c = await caller.task.create({ title: 'C' });
      await caller.task.move({ id: a.id, newStatus: 'pending', newOrder: 2 });
      const tasks = await caller.task.getAll();
      expect(tasks.map((t) => ({ title: t.title, order: t.order }))).toEqual([
        { title: 'B', order: 0 },
        { title: 'C', order: 1 },
        { title: 'A', order: 2 },
      ]);
    });

    it('5.4 cross lane move to end', async () => {
      const a = await caller.task.create({ title: 'A' });
      await caller.task.create({ title: 'B', status: 'in_progress' });
      await caller.task.move({ id: a.id, newStatus: 'in_progress', newOrder: 1 });
      const tasks = await caller.task.getAll();
      expect(tasks[1].status).toBe('in_progress');
    });
  });
});
