import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { standardRateLimiter } from './middleware/rateLimiter.js';
import { ENV } from './config/env.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({
    origin: ENV.CORS_ORIGIN === '*' ? true : ENV.CORS_ORIGIN,
    credentials: true
  }));

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use(standardRateLimiter);

  // Mount API
  app.use('/api', routes);

  // Error handler
  app.use(errorHandler);

  return app;
}
