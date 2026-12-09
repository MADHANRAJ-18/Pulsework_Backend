import express from 'express';
import { listNotifications, markAsRead } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);
router.get('/', listNotifications);
router.patch('/:id/read', markAsRead);

export default router;
