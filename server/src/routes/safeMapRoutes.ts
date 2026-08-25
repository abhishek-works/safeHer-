import { Router } from 'express';
import { safeMapController } from '../controllers/safeMapController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/routes', (req, res, next) => safeMapController.calculateSafeRoutes(req, res, next));
router.get('/risk-zones', (req, res, next) => safeMapController.getRiskZones(req, res, next));

export default router;
