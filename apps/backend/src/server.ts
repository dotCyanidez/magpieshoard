import { createApp, shouldSeedDemoData } from './app.js';
import { initializeDatabase } from './db/migrate.js';
import { PgCampaignRepository } from './repositories/campaignRepository.js';
import { PgCharacterRepository } from './repositories/characterRepository.js';
import { PgHomebrewRepository } from './repositories/homebrewRepository.js';
import { JsonRulesRepository } from './repositories/rulesRepository.js';
import { PgUserRepository } from './repositories/userRepository.js';

async function bootstrap(): Promise<void> {
  const port = Number(process.env.PORT ?? 3001);
  const databaseUrl = process.env.DATABASE_URL;
  const rulesRepo = new JsonRulesRepository();

  if (databaseUrl) {
    const { db } = await initializeDatabase(databaseUrl, {
      seedDemo: shouldSeedDemoData(),
      rulesRepo,
    });
    const app = createApp({
      userRepo: new PgUserRepository(db),
      characterRepo: new PgCharacterRepository(db),
      homebrewRepo: new PgHomebrewRepository(db),
      campaignRepo: new PgCampaignRepository(db),
      rulesRepo,
    });
    app.listen(port, () => {
      console.log(`[magpies-hoard-backend] Listening on http://localhost:${port} (PostgreSQL 16)`);
      console.log(`[magpies-hoard-backend] Swagger UI at http://localhost:${port}/api/docs`);
    });
    return;
  }

  const app = createApp({ rulesRepo });
  app.listen(port, () => {
    console.log(`[magpies-hoard-backend] Listening on http://localhost:${port} (in-memory)`);
    console.log(`[magpies-hoard-backend] Swagger UI at http://localhost:${port}/api/docs`);
  });
}

bootstrap().catch((err) => {
  console.error('[magpies-hoard-backend] Fatal startup error:', err);
  process.exit(1);
});
