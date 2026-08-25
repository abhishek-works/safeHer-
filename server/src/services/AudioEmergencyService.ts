import { getAIProvider } from '../providers/ai/AIProviderFactory.js';
import { incidentService } from './IncidentService.js';
import { incidentRepository } from '../repositories/IncidentRepository.js';
import { aiRiskRepository } from '../repositories/AIRiskRepository.js';
import { logger } from '../utils/logger.js';
import { ENV } from '../config/env.js';
import { AudioInferenceRequest, AudioInferenceResponse } from '../providers/ai/IAIInferenceProvider.js';

interface AudioBufferState {
  helpEvents: number[];
  lastIncidentTriggered?: number;
}

const audioStateMap = new Map<string, AudioBufferState>();

export class AudioEmergencyService {
  async processAudioSample(
    userId: string,
    req: AudioInferenceRequest & { latitude?: number; longitude?: number }
  ): Promise<AudioInferenceResponse & { incidentTriggered: boolean; countInWindow: number }> {
    const aiProvider = getAIProvider();
    const result = await aiProvider.analyzeAudio(req);

    const now = Date.now();
    let state = audioStateMap.get(userId);
    if (!state) {
      state = { helpEvents: [] };
      audioStateMap.set(userId, state);
    }

    let incidentTriggered = false;

    if (result.event === 'HELP' || result.event === 'SCREAM' || result.event === 'PANIC') {
      logger.info(`[AudioEmergency] Distress audio '${result.event}' detected for ${userId}`);
      state.helpEvents.push(now);

      const activeInc = await incidentRepository.findActiveByUserId(userId);
      await aiRiskRepository.recordAIEvent({
        userId,
        incidentId: activeInc?.id,
        timestamp: result.timestamp,
        riskLevel: 'HIGH',
        riskScore: 85,
        confidence: result.confidence,
        objects: ['audio_distress'],
        reasonCodes: ['DISTRESS_AUDIO', 'REPEATED_HELP'],
        metadata: { event: result.event, rmsVolume: result.rmsVolume }
      });
    }

    const windowStart = now - ENV.AUDIO_HELP_WINDOW_MS;
    state.helpEvents = state.helpEvents.filter(ts => ts >= windowStart);
    const countInWindow = state.helpEvents.length;

    const inCooldown = state.lastIncidentTriggered && (now - state.lastIncidentTriggered < ENV.AUDIO_COOLDOWN_MS);

    if (countInWindow >= ENV.AUDIO_HELP_THRESHOLD && !inCooldown) {
      const active = await incidentRepository.findActiveByUserId(userId);
      if (!active) {
        logger.warn(`[AudioEmergency] Triggering AUDIO_EMERGENCY incident for ${userId} (Count: ${countInWindow})`);
        state.lastIncidentTriggered = now;
        incidentTriggered = true;

        await incidentService.createSOS({
          userId,
          latitude: req.latitude || 12.9716,
          longitude: req.longitude || 77.6412,
          type: 'AUDIO_EMERGENCY',
          source: 'AUDIO',
          severity: 'HIGH',
          description: `Audio Emergency: Repeated vocal distress signals (${countInWindow}x ${result.event}) detected within ${ENV.AUDIO_HELP_WINDOW_MS / 1000}s.`
        });
      }
    }

    return {
      ...result,
      incidentTriggered,
      countInWindow
    };
  }
}

export const audioEmergencyService = new AudioEmergencyService();
