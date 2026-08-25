import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { incidentService } from '../services/IncidentService.js';
import { locationRepository } from '../repositories/LocationRepository.js';

export class IncidentController {
  async createSOS(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const { latitude, longitude, accuracy, address, description, idempotencyKey } = req.body;

      if (latitude === undefined || longitude === undefined) {
        res.status(400).json({ success: false, message: 'Latitude and longitude coordinates are required for SOS.' });
        return;
      }

      const incident = await incidentService.createSOS({
        userId,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        accuracy: accuracy ? parseFloat(accuracy) : undefined,
        address,
        description,
        idempotencyKey,
        type: 'SOS',
        source: 'USER_SOS',
        severity: 'CRITICAL'
      });

      res.status(201).json({
        success: true,
        message: 'Emergency SOS triggered. Police and verified contacts notified.',
        data: incident
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async getActive(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user!.userId;
      const incident = await incidentService.getActiveIncidentForUser(userId);
      res.json({ success: true, data: incident });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }

  async getDetails(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const incidentId = String(req.params.incidentId);
      const incident = await incidentService.getIncidentDetails(incidentId);

      if (!incident) {
        res.status(404).json({ success: false, message: 'Incident not found.' });
        return;
      }

      // Authorization check (Woman owner, Police/Admin, or Family)
      const isOwner = incident.userId === req.user!.userId;
      const isPolice = req.user!.role === 'POLICE' || req.user!.role === 'ADMIN';
      const isFamily = req.user!.role === 'FAMILY';

      if (!isOwner && !isPolice && !isFamily) {
        res.status(403).json({ success: false, message: 'Access denied to this incident.' });
        return;
      }

      const locations = await locationRepository.getIncidentLocationHistory(incidentId);
      res.json({ success: true, data: { ...incident, locations } });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
}

export const incidentController = new IncidentController();
