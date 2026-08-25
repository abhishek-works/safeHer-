import { Router } from 'express';
import { contactController } from '../controllers/contactController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', (req, res, next) => contactController.getContacts(req, res, next));
router.post('/', (req, res, next) => contactController.addContact(req, res, next));
router.put('/:contactId', (req, res, next) => contactController.updateContact(req, res, next));
router.delete('/:contactId', (req, res, next) => contactController.deleteContact(req, res, next));
router.post('/:contactId/verify', (req, res, next) => contactController.verifyContact(req, res, next));

export default router;
