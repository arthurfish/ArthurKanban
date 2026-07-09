import { eq } from 'drizzle-orm';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema.ts';
import type { Task } from '../domain/task.ts';

let sqlite: Database.Database | null = null;
export let db: ReturnType<typeof drizzle<typeof schema>>;

export function resetDb(url: string = process.env.DATABASE_URL ?? ':memory:') {
  if (sqlite) {
    try {
      sqlite.close();
    } catch {
      // ignore close errors
    }
  }
  sqlite = new Database(url);
  db = drizzle(sqlite, { schema });
  return { sqlite, db };
}

resetDb();

export type TaskRow = typeof schema.tasks.$inferSelect;

export function serializeTags(tags: string[]): string {
  return tags.join(',');
}

export function deserializeTags(str: string): string[] {
  return str ? str.split(',').filter(Boolean) : [];
}

export function rowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status as Task['status'],
    priority: row.priority as Task['priority'],
    created_at: row.createdAt,
    updated_at: row.updatedAt,
    tags: deserializeTags(row.tags),
    order: row.order,
  };
}

export function initDb() {
  if (!sqlite) {
    resetDb();
  }
  sqlite!.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL CHECK(length(trim(title)) > 0),
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('pending', 'in_progress', 'completed')),
      priority TEXT NOT NULL CHECK(priority IN ('low', 'medium', 'high')),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      tags TEXT NOT NULL DEFAULT '',
      "order" INTEGER NOT NULL CHECK("order" >= 0)
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_status_order ON tasks(status, "order");
    CREATE INDEX IF NOT EXISTS idx_tasks_updated_at ON tasks(updated_at);
  `);
}
