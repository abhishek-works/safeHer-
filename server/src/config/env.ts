import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export const ENV = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'safeher_super_secret_jwt_key_for_development_2026!',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'safeher_refresh_secret_jwt_key_for_development_2026!',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://safeher_user:safeher_pass_2026@localhost:5432/safeher_db',
  DB_FALLBACK_SQLITE: process.env.DB_FALLBACK_SQLITE !== 'false',
  AI_SERVICE_URL: process.env.AI_SERVICE_URL || 'http://localhost:8001',
  AI_SERVICE_TOKEN: process.env.AI_SERVICE_TOKEN || 'safeher_ai_inference_secret_token_2026',
  AI_PROVIDER: (process.env.AI_PROVIDER || 'mock').toLowerCase(),
  AI_PERSISTENCE_THRESHOLD_MS: parseInt(process.env.AI_PERSISTENCE_THRESHOLD_MS || '3500', 10),
  POLICE_DISPATCH_PROVIDER: (process.env.POLICE_DISPATCH_PROVIDER || 'mock').toLowerCase(),
  AUDIO_HELP_WINDOW_MS: 15000,
  AUDIO_HELP_THRESHOLD: 3,
  AUDIO_COOLDOWN_MS: 30000
};
