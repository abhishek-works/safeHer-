import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { incidentService } from '../services/IncidentService.js';
import { incidentRepository } from '../repositories/IncidentRepository.js';
import { auditRepository } from '../repositories/AuditRepository.js';

export class PoliceController {
  async getActiveIncidents(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const incidents = await incidentService.listActiveIncidents();
      res.json({ success: true, data: incidents });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async getAllIncidents(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const limit = parseInt(req.query.limit as string || '50', 10);
      const incidents = await incidentRepository.listAllIncidents(limit);
      res.json({ success: true, data: incidents });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async acknowledgeIncident(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const incidentId = String(req.params.incidentId);
      const { notes } = req.body;
      const officerId = req.user!.userId;

      const incident = await incidentService.updateIncidentStatus(incidentId, officerId, 'ACKNOWLEDGED', notes);
      res.json({ success: true, message: 'Incident acknowledged by command desk.', data: incident });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async dispatchOfficer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const incidentId = String(req.params.incidentId);
      const { notes } = req.body;
      const officerId = req.user!.userId;

      const incident = await incidentService.updateIncidentStatus(incidentId, officerId, 'DISPATCHED', notes);
      res.json({ success: true, message: 'Officer dispatched to incident coordinates.', data: incident });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async markResponding(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const incidentId = String(req.params.incidentId);
      const { notes } = req.body;
      const officerId = req.user!.userId;

      const incident = await incidentService.updateIncidentStatus(incidentId, officerId, 'RESPONDING', notes);
      res.json({ success: true, message: 'Officer arrived on scene / responding.', data: incident });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async resolveIncident(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const incidentId = String(req.params.incidentId);
      const { resolutionNotes } = req.body;
      const officerId = req.user!.userId;

      if (!resolutionNotes) {
        res.status(400).json({ success: false, message: 'Resolution notes are required to close an emergency incident.' });
        return;
      }

      const incident = await incidentService.updateIncidentStatus(incidentId, officerId, 'RESOLVED', resolutionNotes);
      res.json({ success: true, message: 'Incident resolved and closed.', data: incident });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  }

  async getIncidentAuditTrail(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const incidentId = String(req.params.incidentId);
      const actions = await auditRepository.getPoliceActionsForIncident(incidentId);
      res.json({ success: true, data: actions });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const policeController = new PoliceController();
