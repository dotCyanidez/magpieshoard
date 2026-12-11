import { createDbClient } from './client.js';

/**
 * Epic 0 bootstrap check: verifies PostgreSQL 16 connectivity.
 * Full Drizzle SQL migrations are generated & applied per Epic.
 */
export async function runMigrations(databaseUrl: string): Promise<void> {
  const { pool } = createDbClient(databaseUrl);
  try {
    await pool.query('SELECT 1');
    console.log('[db:migrate] PostgreSQL connection verified.');
  } finally {
    await pool.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('[db:migrate] DATABASE_URL is required.');
    process.exit(1);
  }
  runMigrations(url).catch((err) => {
    console.error('[db:migrate] Failed:', err);
    process.exit(1);
  });
}
