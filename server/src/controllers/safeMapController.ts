import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { safeRouteService } from '../services/SafeRouteService.js';
import { heatmapRepository } from '../repositories/HeatmapRepository.js';

export class SafeMapController {
  async calculateSafeRoutes(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { originLat, originLng, destLat, destLng } = req.query;

      if (!originLat || !originLng || !destLat || !destLng) {
        res.status(400).json({
          success: false,
          message: 'originLat, originLng, destLat, and destLng query parameters are required.'
        });
        return;
      }

      const result = await safeRouteService.calculateRoutes(
        { lat: parseFloat(originLat as string), lng: parseFloat(originLng as string) },
        { lat: parseFloat(destLat as string), lng: parseFloat(destLng as string) }
      );

      res.json({ success: true, data: result });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async getRiskZones(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const zones = await heatmapRepository.getRiskZones();
      res.json({ success: true, data: zones });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const safeMapController = new SafeMapController();
