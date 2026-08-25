import { Router } from 'express';
import authRoutes from './authRoutes.js';
import incidentRoutes from './incidentRoutes.js';
import policeRoutes from './policeRoutes.js';
import contactRoutes from './contactRoutes.js';
import aiRoutes from './aiRoutes.js';
import safeMapRoutes from './safeMapRoutes.js';
import heatmapRoutes from './heatmapRoutes.js';
import adminRoutes from './adminRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/incidents', incidentRoutes);
router.use('/police', policeRoutes);
router.use('/contacts', contactRoutes);
router.use('/ai', aiRoutes);
router.use('/safemap', safeMapRoutes);
router.use('/heatmap', heatmapRoutes);
router.use('/admin', adminRoutes);

router.get('/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    service: 'SafeHer Surveillance & Emergency Response Server',
    timestamp: new Date().toISOString()
  });
});

export default router;
