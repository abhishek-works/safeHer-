import { Router } from 'express';
import { adminController } from '../controllers/adminController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/rbacMiddleware.js';

const router = Router();

router.use(authenticateToken);
router.use(requireRole('ADMIN'));

router.get('/stats', (req, res, next) => adminController.getStats(req, res, next));
router.get('/users', (req, res, next) => adminController.listUsers(req, res, next));
router.get('/incidents', (req, res, next) => adminController.listIncidents(req, res, next));
router.post('/demo', (req, res, next) => adminController.triggerDemo(req, res, next));
router.post('/import-csv', (req, res, next) => adminController.importCSV(req, res, next));
router.post('/clear-incidents', (req, res, next) => adminController.clearActiveIncidents(req, res, next));

export default router;
