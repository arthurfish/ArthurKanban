import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description').notNull().default(''),
  status: text('status', { enum: ['pending', 'in_progress', 'completed'] }).notNull(),
  priority: text('priority', { enum: ['low', 'medium', 'high'] }).notNull(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  tags: text('tags').notNull().default(''),
  order: integer('order').notNull(),
});
