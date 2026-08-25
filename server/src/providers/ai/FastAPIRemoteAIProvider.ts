import { IAIInferenceProvider, VisionInferenceRequest, VisionInferenceResponse, AudioInferenceRequest, AudioInferenceResponse } from './IAIInferenceProvider.js';
import { ENV } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

export class FastAPIRemoteAIProvider implements IAIInferenceProvider {
  private baseUrl: string;
  private token: string;

  constructor() {
    this.baseUrl = ENV.AI_SERVICE_URL.replace(/\/$/, '');
    this.token = ENV.AI_SERVICE_TOKEN;
  }

  async checkHealth(): Promise<{ online: boolean; modelVersion: string; provider: string }> {
    try {
      const res = await fetch(`${this.baseUrl}/health`, {
        headers: { Authorization: `Bearer ${this.token}` }
      });
      if (res.ok) {
        const data = await res.json() as any;
        return { online: true, modelVersion: data.version || 'FastAPI-v1.0', provider: 'External FastAPI Python Service' };
      }
      return { online: false, modelVersion: 'Unknown', provider: 'External FastAPI Python Service' };
    } catch (err: any) {
      logger.warn(`FastAPI AI health check unreachable at ${this.baseUrl}: ${err.message}`);
      return { online: false, modelVersion: 'Offline', provider: 'External FastAPI Python Service' };
    }
  }

  async analyzeVision(req: VisionInferenceRequest): Promise<VisionInferenceResponse> {
    try {
      const res = await fetch(`${this.baseUrl}/api/v1/inference/vision`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`
        },
        body: JSON.stringify(req)
      });
      if (!res.ok) {
        throw new Error(`AI inference request failed with HTTP ${res.status}`);
      }
      return (await res.json()) as VisionInferenceResponse;
    } catch (err: any) {
      logger.error('FastAPI Vision inference error, falling back to safe baseline:', err.message);
      return {
        timestamp: new Date().toISOString(),
        riskLevel: 'NORMAL',
        riskScore: 0,
        confidence: 0,
        objects: [],
        trackedPersons: [],
        events: [],
        reasonCodes: [],
        message: 'AI service temporarily unavailable (Safe fallback active).'
      };
    }
  }

  async analyzeAudio(req: AudioInferenceRequest): Promise<AudioInferenceResponse> {
    try {
      const res = await fetch(`${this.baseUrl}/api/v1/inference/audio`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`
        },
        body: JSON.stringify(req)
      });
      if (!res.ok) {
        throw new Error(`Audio inference request failed with HTTP ${res.status}`);
      }
      return (await res.json()) as AudioInferenceResponse;
    } catch (err: any) {
      logger.error('FastAPI Audio inference error, falling back to safe baseline:', err.message);
      return {
        event: 'NORMAL',
        confidence: 0,
        rmsVolume: 0,
        timestamp: new Date().toISOString()
      };
    }
  }
}
