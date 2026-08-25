import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { adminService } from '../services/AdminService.js';
import { userRepository } from '../repositories/UserRepository.js';
import { incidentRepository } from '../repositories/IncidentRepository.js';

export class AdminController {
  async getStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const stats = await adminService.getSystemStats();
      res.json({ success: true, data: stats });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const users = await userRepository.listAllUsers();
      res.json({ success: true, data: users });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async listIncidents(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const limit = parseInt(req.query.limit as string || '100', 10);
      const incidents = await incidentRepository.listAllIncidents(limit);
      res.json({ success: true, data: incidents });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async triggerDemo(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { scenario, targetUserId } = req.body;
      const target = targetUserId || req.user!.userId;

      if (!scenario) {
        res.status(400).json({ success: false, message: 'Scenario name is required (e.g. DEMO_SOS, DEMO_HELP_3X, DEMO_AI_APPROACH, DEMO_AI_STRUGGLE, DEMO_AI_CRITICAL).' });
        return;
      }

      const result = await adminService.triggerDemoScenario(scenario, target);
      res.json({
        success: true,
        message: `Demo scenario '${scenario}' dispatched across full backend and real-time sockets.`,
        data: result
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async importCSV(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { csvContent } = req.body;
      if (!csvContent) {
        res.status(400).json({ success: false, message: 'CSV text content is required in csvContent field.' });
        return;
      }

      const result = await adminService.parseAndImportCSV(csvContent);
      res.json({
        success: true,
        message: `Successfully imported ${result.importedCount} historical records.`,
        data: result
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async clearActiveIncidents(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { db } = await import('../config/database.js');
      await db.query("UPDATE incidents SET status = 'RESOLVED', description = description || ' [Admin Reset]' WHERE status NOT IN ('RESOLVED', 'CANCELLED')");
      res.json({
        success: true,
        message: 'All open and active test incidents have been cleanly resolved. CAD queue reset.'
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const adminController = new AdminController();
