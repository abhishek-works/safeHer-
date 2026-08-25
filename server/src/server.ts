import http from 'http';
import { createApp } from './app.js';
import { socketHub } from './sockets/socketHub.js';
import { db } from './config/database.js';
import { runSchemaMigrations } from './database/schema.js';
import { runDatabaseSeed } from './database/seed/seed.js';
import { ENV } from './config/env.js';
import { logger } from './utils/logger.js';

async function bootstrap() {
  try {
    logger.info('Initializing SafeHer Core Engine...');

    // 1. Initialize Database
    await db.init();
    await runSchemaMigrations();
    await runDatabaseSeed();

    // 2. Initialize Express & Socket.IO
    const app = createApp();
    const server = http.createServer(app);

    socketHub.init(server, ENV.CORS_ORIGIN);

    // 3. Start Listening on 0.0.0.0 (required for Render / Cloud container routing)
    server.listen(ENV.PORT, '0.0.0.0', () => {
      logger.info(`==================================================`);
      logger.info(` SafeHer Server Live on http://0.0.0.0:${ENV.PORT}`);
      logger.info(` Real-time Socket.IO Hub Ready on port ${ENV.PORT}`);
      logger.info(` AI Mode: ${ENV.AI_PROVIDER.toUpperCase()} | Dispatch: ${ENV.POLICE_DISPATCH_PROVIDER.toUpperCase()}`);
      logger.info(`==================================================`);
    });
  } catch (err: any) {
    logger.error('Fatal startup error:', err);
    process.exit(1);
  }
}

bootstrap();
