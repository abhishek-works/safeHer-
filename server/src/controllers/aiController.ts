import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { aiRiskService } from '../services/AIRiskService.js';
import { audioEmergencyService } from '../services/AudioEmergencyService.js';
import { MockAIInferenceProvider } from '../providers/ai/MockAIInferenceProvider.js';

export class AIController {
  async processVisionStream(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { imageBase64, telemetry, latitude, longitude } = req.body;

      const result = await aiRiskService.processVisionFrame(userId, {
        userId,
        imageBase64,
        telemetry,
        latitude: latitude ? parseFloat(latitude) : undefined,
        longitude: longitude ? parseFloat(longitude) : undefined
      });

      res.json({ success: true, data: result });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async processAudioStream(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { audioChunkBase64, rmsVolume, transcript, detectedPhrase, latitude, longitude } = req.body;

      const result = await audioEmergencyService.processAudioSample(userId, {
        userId,
        audioChunkBase64,
        transcript,
        detectedPhrase,
        rmsVolume: rmsVolume !== undefined ? parseFloat(rmsVolume) : undefined,
        latitude: latitude ? parseFloat(latitude) : undefined,
        longitude: longitude ? parseFloat(longitude) : undefined
      });

      res.json({ success: true, data: result });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async getHealth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const health = await aiRiskService.getHealth();
      res.json({ success: true, data: health });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async setMockScenario(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { scenario } = req.body;
      MockAIInferenceProvider.setScenario(scenario || null);
      res.json({ success: true, message: `Mock scenario set to: ${scenario || 'NORMAL'}` });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }
}

export const aiController = new AIController();
