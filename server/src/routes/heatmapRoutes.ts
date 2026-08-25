import { Router } from 'express';
import { heatmapController } from '../controllers/heatmapController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', (req, res, next) => heatmapController.getHeatmap(req, res, next));

export default router;
