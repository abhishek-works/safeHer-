import { db } from '../config/database.js';
import { runSchemaMigrations } from './schema.js';
import { logger } from '../utils/logger.js';

export async function migrate() {
  await db.init();
  await runSchemaMigrations();
  logger.info('Migrations completed successfully.');
}

if (process.argv[1]?.includes('runMigrations.ts')) {
  migrate()
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error('Migration error:', err);
      process.exit(1);
    });
}
