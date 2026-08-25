import { getAIProvider } from '../providers/ai/AIProviderFactory.js';
import { aiRiskRepository } from '../repositories/AIRiskRepository.js';
import { incidentRepository } from '../repositories/IncidentRepository.js';
import { incidentService } from './IncidentService.js';
import { socketHub } from '../sockets/socketHub.js';
import { logger } from '../utils/logger.js';
import { VisionInferenceResponse, VisionInferenceRequest } from '../providers/ai/IAIInferenceProvider.js';
import { ENV } from '../config/env.js';

interface UserPersistenceState {
  highRiskStartTime?: number;
  criticalStartTime?: number;
  lastAnalysisTime: number;
}

const persistenceMap = new Map<string, UserPersistenceState>();

export class AIRiskService {
  async processVisionFrame(userId: string, req: VisionInferenceRequest & { latitude?: number; longitude?: number }): Promise<VisionInferenceResponse> {
    const aiProvider = getAIProvider();
    const result = await aiProvider.analyzeVision(req);

    const activeIncident = await incidentRepository.findActiveByUserId(userId);
    await aiRiskRepository.recordAIEvent({
      userId,
      incidentId: activeIncident?.id,
      timestamp: result.timestamp,
      riskLevel: result.riskLevel,
      riskScore: result.riskScore,
      confidence: result.confidence,
      objects: result.objects,
      reasonCodes: result.reasonCodes,
      metadata: { trackedPersons: result.trackedPersons, events: result.events }
    });

    socketHub.broadcastAIRiskUpdate(userId, {
      riskLevel: result.riskLevel,
      riskScore: result.riskScore,
      reasonCodes: result.reasonCodes,
      message: result.message,
      incidentId: activeIncident?.id
    });

    await this.evaluateTemporalPersistence(userId, result, req.latitude, req.longitude);
    return result;
  }

  private async evaluateTemporalPersistence(userId: string, aiResult: VisionInferenceResponse, lat?: number, lng?: number) {
    const now = Date.now();
    let state = persistenceMap.get(userId);

    if (!state) {
      state = { lastAnalysisTime: now };
      persistenceMap.set(userId, state);
    }
    state.lastAnalysisTime = now;

    const existingActive = await incidentRepository.findActiveByUserId(userId);

    if (aiResult.riskLevel === 'CRITICAL') {
      if (!state.criticalStartTime) {
        state.criticalStartTime = now;
      }
      const elapsed = now - state.criticalStartTime;
      if (elapsed >= ENV.AI_PERSISTENCE_THRESHOLD_MS) {
        if (!existingActive) {
          logger.warn(`[AIRiskEngine] Triggering AI_SAFETY_EVENT for ${userId} due to persistent CRITICAL risk`);
          await incidentService.createSOS({
            userId,
            latitude: lat || 12.9716,
            longitude: lng || 77.6412,
            type: 'AI_SAFETY_EVENT',
            source: 'AI',
            severity: 'CRITICAL',
            description: `Automated AI Safety Escalation: ${aiResult.reasonCodes.join(', ')} detected.`
          });
        }
        state.criticalStartTime = undefined;
      }
    } else if (aiResult.riskLevel === 'HIGH') {
      if (!state.highRiskStartTime) {
        state.highRiskStartTime = now;
      }
      const elapsed = now - state.highRiskStartTime;
      if (elapsed >= ENV.AI_PERSISTENCE_THRESHOLD_MS + 2000) {
        if (!existingActive) {
          logger.warn(`[AIRiskEngine] Triggering AI_SAFETY_EVENT for ${userId} due to persistent HIGH risk`);
          await incidentService.createSOS({
            userId,
            latitude: lat || 12.9716,
            longitude: lng || 77.6412,
            type: 'AI_SAFETY_EVENT',
            source: 'AI',
            severity: 'HIGH',
            description: `AI Safety Signal Detected: ${aiResult.reasonCodes.join(', ')}`
          });
        }
        state.highRiskStartTime = undefined;
      }
    } else {
      state.criticalStartTime = undefined;
      state.highRiskStartTime = undefined;
    }
  }

  async getHealth() {
    const aiProvider = getAIProvider();
    return aiProvider.checkHealth();
  }
}

export const aiRiskService = new AIRiskService();
