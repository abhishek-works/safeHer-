import { AIRiskLevel, AIReasonCode } from '../../types/index.js';

export interface VisionInferenceRequest {
  userId: string;
  imageBuffer?: Buffer;
  imageBase64?: string;
  timestamp?: string;
  telemetry?: {
    fps?: number;
    lux?: number;
    motionMagnitude?: number;
  };
}

export interface AudioInferenceRequest {
  userId: string;
  audioChunkBase64?: string;
  rmsVolume?: number;
  speechConfidence?: number;
  transcript?: string;
  detectedPhrase?: string;
  timestamp?: string;
}

export interface VisionInferenceResponse {
  timestamp: string;
  riskLevel: AIRiskLevel;
  riskScore: number; // 0 - 100
  confidence: number; // 0.0 - 1.0
  objects: string[];
  trackedPersons: { id: string; distanceCategory: string; approachSpeed: string }[];
  events: string[];
  reasonCodes: AIReasonCode[];
  message: string;
}

export interface AudioInferenceResponse {
  event: 'NORMAL' | 'HELP' | 'SCREAM' | 'PANIC';
  confidence: number;
  rmsVolume: number;
  timestamp: string;
  detectedPhrases?: string[];
}

export interface IAIInferenceProvider {
  analyzeVision(req: VisionInferenceRequest): Promise<VisionInferenceResponse>;
  analyzeAudio(req: AudioInferenceRequest): Promise<AudioInferenceResponse>;
  checkHealth(): Promise<{ online: boolean; modelVersion: string; provider: string }>;
}
