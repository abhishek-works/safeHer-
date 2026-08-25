import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { heatmapService } from '../services/HeatmapService.js';

export class HeatmapController {
  async getHeatmap(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { timeFilter, category } = req.query;
      let hours: number | undefined;

      if (timeFilter === '24h') hours = 24;
      else if (timeFilter === '7d') hours = 7 * 24;
      else if (timeFilter === '30d') hours = 30 * 24;
      else if (timeFilter === '90d') hours = 90 * 24;

      const data = await heatmapService.getAggregatedHeatmap(hours, category as string);
      res.json({ success: true, data });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const heatmapController = new HeatmapController();
