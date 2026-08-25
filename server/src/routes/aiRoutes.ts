import { Router } from 'express';
import { aiController } from '../controllers/aiController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

// Public health check
router.get('/health', (req, res, next) => aiController.getHealth(req, res, next));

// Authenticated AI routes
router.use(authenticateToken);

router.post('/vision-stream', (req, res, next) => aiController.processVisionStream(req, res, next));
router.post('/audio-stream', (req, res, next) => aiController.processAudioStream(req, res, next));
router.post('/mock-scenario', (req, res, next) => aiController.setMockScenario(req, res, next));

export default router;
