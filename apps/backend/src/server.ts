import { createApp } from './app.js';
import { bootstrapDatabase } from './db/bootstrap.js';
import { createDbClient } from './db/client.js';
import { DrizzleCharacterRepository } from './repositories/characterRepository.js';
import { PgUserRepository } from './repositories/userRepository.js';

const port = Number(process.env.PORT ?? 3001);

async function start(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  let app = createApp();

  if (databaseUrl) {
    const { db, pool } = createDbClient(databaseUrl);
    await bootstrapDatabase(pool);
    app = createApp({
      userRepo: new PgUserRepository(db),
      characterRepo: new DrizzleCharacterRepository(db),
    });
    console.log('[magpies-hoard-backend] Connected to PostgreSQL 16 (3NF tables ready)');
  } else {
    console.log('[magpies-hoard-backend] DATABASE_URL not set; using in-memory repositories');
  }

  app.listen(port, () => {
    console.log(`[magpies-hoard-backend] Listening on http://localhost:${port}`);
    console.log(`[magpies-hoard-backend] Swagger UI at http://localhost:${port}/api/docs`);
  });
}

start().catch((err) => {
  console.error('[magpies-hoard-backend] Fatal startup error:', err);
  process.exit(1);
});
