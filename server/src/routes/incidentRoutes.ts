import { Router } from 'express';
import { incidentController } from '../controllers/incidentController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { sosRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(authenticateToken);

router.post('/sos', sosRateLimiter, (req, res, next) => incidentController.createSOS(req, res, next));
router.get('/active', (req, res, next) => incidentController.getActive(req, res, next));
router.get('/:incidentId', (req, res, next) => incidentController.getDetails(req, res, next));

export default router;
