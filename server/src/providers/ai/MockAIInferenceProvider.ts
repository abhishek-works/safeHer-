import { IAIInferenceProvider, VisionInferenceRequest, VisionInferenceResponse, AudioInferenceRequest, AudioInferenceResponse } from './IAIInferenceProvider.js';
import { AIReasonCode, AIRiskLevel } from '../../types/index.js';

export class MockAIInferenceProvider implements IAIInferenceProvider {
  private static forcedScenario: 'NORMAL' | 'APPROACH' | 'STRUGGLE' | 'CRITICAL' | 'AUDIO_HELP' | null = null;

  public static setScenario(scenario: 'NORMAL' | 'APPROACH' | 'STRUGGLE' | 'CRITICAL' | 'AUDIO_HELP' | null) {
    MockAIInferenceProvider.forcedScenario = scenario;
  }

  async checkHealth(): Promise<{ online: boolean; modelVersion: string; provider: string }> {
    return {
      online: true,
      modelVersion: 'SafeHer-Mock-Inference-Engine-v2.6',
      provider: 'MockAIInferenceProvider'
    };
  }

  async analyzeVision(req: VisionInferenceRequest): Promise<VisionInferenceResponse> {
    const timestamp = new Date().toISOString();
    const scenario = MockAIInferenceProvider.forcedScenario;

    if (scenario === 'APPROACH') {
      return {
        timestamp,
        riskLevel: 'MEDIUM',
        riskScore: 68,
        confidence: 0.88,
        objects: ['person', 'backpack'],
        trackedPersons: [{ id: 'p1', distanceCategory: 'CLOSE', approachSpeed: 'RAPID' }],
        events: ['RAPID_APPROACH'],
        reasonCodes: ['PERSON_APPROACHING', 'RAPID_APPROACH'],
        message: 'AI safety signal detected: Rapid approach trajectory observed.'
      };
    }

    if (scenario === 'STRUGGLE') {
      return {
        timestamp,
        riskLevel: 'HIGH',
        riskScore: 84,
        confidence: 0.92,
        objects: ['person', 'person'],
        trackedPersons: [{ id: 'p1', distanceCategory: 'PHYSICAL_CONTACT', approachSpeed: 'HIGH' }],
        events: ['STRUGGLE_DETECTED'],
        reasonCodes: ['STRUGGLE_DETECTED', 'PROLONGED_PROXIMITY'],
        message: 'AI safety signal detected: Physical struggle pattern identified.'
      };
    }

    if (scenario === 'CRITICAL') {
      return {
        timestamp,
        riskLevel: 'CRITICAL',
        riskScore: 96,
        confidence: 0.97,
        objects: ['person', 'person', 'weapon_potential'],
        trackedPersons: [{ id: 'p1', distanceCategory: 'CONTACT', approachSpeed: 'VIOLENT' }],
        events: ['FIGHTING_DETECTED', 'FALL_DETECTED'],
        reasonCodes: ['FIGHTING_DETECTED', 'FALL_DETECTED', 'STRUGGLE_DETECTED'],
        message: 'AI safety signal detected: Critical aggression & physical fall detected.'
      };
    }

    // Default: Normal ambient surveillance
    return {
      timestamp,
      riskLevel: 'NORMAL',
      riskScore: 12,
      confidence: 0.95,
      objects: ['person'],
      trackedPersons: [{ id: 'p0', distanceCategory: 'SAFE_DISTANCE', approachSpeed: 'STATIONARY' }],
      events: [],
      reasonCodes: [],
      message: 'Surveillance active: Normal environmental baseline.'
    };
  }

  async analyzeAudio(req: AudioInferenceRequest): Promise<AudioInferenceResponse> {
    const timestamp = new Date().toISOString();
    const scenario = MockAIInferenceProvider.forcedScenario;

    const transcriptLower = (req.transcript || req.detectedPhrase || '').toLowerCase();
    const hasDistressPhrase =
      transcriptLower.includes('help') ||
      transcriptLower.includes('save me') ||
      transcriptLower.includes('emergency') ||
      transcriptLower.includes('please help') ||
      transcriptLower.includes('bachao') ||
      transcriptLower.includes('danger') ||
      transcriptLower.includes('stop');

    if (scenario === 'AUDIO_HELP' || hasDistressPhrase || (req.rmsVolume && req.rmsVolume > 0.75)) {
      const phrase = req.detectedPhrase || (hasDistressPhrase ? 'HELP' : 'ACOUSTIC_DISTRESS');
      return {
        event: 'HELP',
        confidence: 0.96,
        rmsVolume: req.rmsVolume || 0.85,
        timestamp,
        detectedPhrases: [phrase]
      };
    }

    return {
      event: 'NORMAL',
      confidence: 0.98,
      rmsVolume: req.rmsVolume || 0.15,
      timestamp,
      detectedPhrases: []
    };
  }
}
