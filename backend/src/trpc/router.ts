import { initTRPC, TRPCError } from '@trpc/server';
import { z } from 'zod';
import { eq, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { tasks as tasksTable } from '../db/schema.ts';
import { db, rowToTask, serializeTags } from '../db/index.ts';
import {
  createTaskSchema,
  updateTaskSchema,
  moveTaskSchema,
  deleteTaskSchema,
  TaskStatus,
} from '../domain/task.ts';
import type { Task } from '../domain/task.ts';

const t = initTRPC.create();

const STATUS_ORDER: Record<string, number> = {
  pending: 0,
  in_progress: 1,
  completed: 2,
};

const appRouter = t.router({
  task: t.router({
    getAll: t.procedure.query(async () => {
      const rows = await db.select().from(tasksTable);
      rows.sort((a, b) => {
        const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
        if (statusDiff !== 0) return statusDiff;
        return a.order - b.order;
      });
      return rows.map(rowToTask);
    }),

    create: t.procedure
      .input(createTaskSchema)
      .mutation(async ({ input }) => {
        const now = Date.now();
        const status = input.status ?? 'pending';
        const [maxRow] = await db
          .select({ order: tasksTable.order })
          .from(tasksTable)
          .where(eq(tasksTable.status, status))
          .orderBy(desc(tasksTable.order))
          .limit(1);
        const order = maxRow ? maxRow.order + 1 : 0;

        const id = input.id ?? uuidv4();
        await db.insert(tasksTable).values({
          id,
          title: input.title,
          description: input.description ?? '',
          status,
          priority: input.priority ?? 'medium',
          createdAt: now,
          updatedAt: now,
          tags: serializeTags(input.tags ?? []),
          order,
        });

        const [row] = await db.select().from(tasksTable).where(eq(tasksTable.id, id));
        if (!row) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to create task' });
        return rowToTask(row);
      }),

    update: t.procedure
      .input(updateTaskSchema)
      .mutation(async ({ input }) => {
        const [existing] = await db.select().from(tasksTable).where(eq(tasksTable.id, input.id));
        if (!existing) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Task not found' });
        }

        const updates: Partial<typeof tasksTable.$inferInsert> = {
          updatedAt: Date.now(),
        };
        if (input.title !== undefined) updates.title = input.title;
        if (input.description !== undefined) updates.description = input.description;
        if (input.priority !== undefined) updates.priority = input.priority;
        if (input.tags !== undefined) updates.tags = serializeTags(input.tags);

        await db.update(tasksTable).set(updates).where(eq(tasksTable.id, input.id));
        const [row] = await db.select().from(tasksTable).where(eq(tasksTable.id, input.id));
        if (!row) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Failed to update task' });
        return rowToTask(row);
      }),

    move: t.procedure
      .input(moveTaskSchema)
      .mutation(async ({ input }) => {
        const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, input.id));
        if (!task) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Task not found' });
        }

        const oldStatus = task.status;
        const newStatus = input.newStatus;
        const newOrder = input.newOrder;

        if (oldStatus === newStatus) {
          // Same lane reorder
          const laneTasks = await db
            .select()
            .from(tasksTable)
            .where(eq(tasksTable.status, oldStatus))
            .orderBy(tasksTable.order);
          const movedIndex = laneTasks.findIndex((t) => t.id === input.id);
          if (movedIndex === -1) {
            throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Task not found in lane' });
          }
          const [moved] = laneTasks.splice(movedIndex, 1);
          const clampedOrder = Math.min(newOrder, laneTasks.length);
          laneTasks.splice(clampedOrder, 0, moved);
          for (let i = 0; i < laneTasks.length; i++) {
            await db
              .update(tasksTable)
              .set({ order: i, updatedAt: Date.now() })
              .where(eq(tasksTable.id, laneTasks[i].id));
          }
        } else {
          // Cross lane move
          const oldTasks = await db
            .select()
            .from(tasksTable)
            .where(eq(tasksTable.status, oldStatus))
            .orderBy(tasksTable.order);
          const remaining = oldTasks.filter((t) => t.id !== input.id);
          for (let i = 0; i < remaining.length; i++) {
            await db
              .update(tasksTable)
              .set({ order: i, updatedAt: Date.now() })
              .where(eq(tasksTable.id, remaining[i].id));
          }

          const newTasks = await db
            .select()
            .from(tasksTable)
            .where(eq(tasksTable.status, newStatus))
            .orderBy(tasksTable.order);
          const destTasks = newTasks.filter((t) => t.id !== input.id);
          const clampedOrder = Math.min(newOrder, destTasks.length);

          for (let i = destTasks.length - 1; i >= clampedOrder; i--) {
            await db
              .update(tasksTable)
              .set({ order: i + 1, updatedAt: Date.now() })
              .where(eq(tasksTable.id, destTasks[i].id));
          }

          await db
            .update(tasksTable)
            .set({ status: newStatus, order: clampedOrder, updatedAt: Date.now() })
            .where(eq(tasksTable.id, input.id));
        }

        return { success: true };
      }),

    delete: t.procedure
      .input(deleteTaskSchema)
      .mutation(async ({ input }) => {
        const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, input.id));
        if (!task) {
          return { success: false };
        }

        const tasks = await db
          .select()
          .from(tasksTable)
          .where(eq(tasksTable.status, task.status))
          .orderBy(tasksTable.order);
        const remaining = tasks.filter((t) => t.id !== input.id);
        await db.delete(tasksTable).where(eq(tasksTable.id, input.id));
        for (let i = 0; i < remaining.length; i++) {
          if (remaining[i].order !== i) {
            await db
              .update(tasksTable)
              .set({ order: i, updatedAt: Date.now() })
              .where(eq(tasksTable.id, remaining[i].id));
          }
        }

        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
export { appRouter };
