import { Router } from 'express';
import { policeController } from '../controllers/policeController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticateToken);
router.use(requireRole('POLICE', 'ADMIN'));

router.get('/incidents/active', (req, res, next) => policeController.getActiveIncidents(req, res, next));
router.get('/incidents/all', (req, res, next) => policeController.getAllIncidents(req, res, next));
router.post('/incidents/:incidentId/acknowledge', (req, res, next) => policeController.acknowledgeIncident(req, res, next));
router.post('/incidents/:incidentId/dispatch', (req, res, next) => policeController.dispatchOfficer(req, res, next));
router.post('/incidents/:incidentId/respond', (req, res, next) => policeController.markResponding(req, res, next));
router.post('/incidents/:incidentId/resolve', (req, res, next) => policeController.resolveIncident(req, res, next));
router.get('/incidents/:incidentId/audit', (req, res, next) => policeController.getIncidentAuditTrail(req, res, next));

export default router;
