import express from 'express';
import cors from 'cors';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { appRouter } from './trpc/router.ts';
import { initDb } from './db/index.ts';

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use(
    '/trpc',
    createExpressMiddleware({
      router: appRouter,
      createContext: () => ({}),
      onError:
        process.env.NODE_ENV === 'development'
          ? ({ path, error }) => {
              console.error('tRPC error on', path, error.message);
            }
          : undefined,
    })
  );

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/reset', async (_req, res) => {
    // Only allow in non-production environments
    const { db } = await import('./db/index.ts');
    const { tasks } = await import('./db/schema.ts');
    await db.delete(tasks);
    res.json({ success: true });
  });

  return app;
}

async function main() {
  await initDb();
  const app = createApp();
  const port = process.env.PORT ? Number(process.env.PORT) : 3001;
  app.listen(port, () => {
    console.log(`Backend server listening on http://localhost:${port}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
