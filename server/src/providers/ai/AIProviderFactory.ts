import { ENV } from '../../config/env.js';
import { IAIInferenceProvider } from './IAIInferenceProvider.js';
import { MockAIInferenceProvider } from './MockAIInferenceProvider.js';
import { FastAPIRemoteAIProvider } from './FastAPIRemoteAIProvider.js';
import { logger } from '../../utils/logger.js';

let cachedProvider: IAIInferenceProvider | null = null;

export function getAIProvider(): IAIInferenceProvider {
  if (cachedProvider) return cachedProvider;

  if (ENV.AI_PROVIDER === 'fastapi' || ENV.AI_PROVIDER === 'remote') {
    logger.info(`Using Remote FastAPI AI Provider (${ENV.AI_SERVICE_URL})`);
    cachedProvider = new FastAPIRemoteAIProvider();
  } else {
    logger.info('Using Mock AI Inference Provider (Deterministic Safety Engine)');
    cachedProvider = new MockAIInferenceProvider();
  }

  return cachedProvider;
}
