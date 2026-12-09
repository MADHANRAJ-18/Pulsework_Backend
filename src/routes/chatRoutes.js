import express from 'express';
import { getMessageHistory } from '../controllers/chatController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.use(authenticate);
router.get('/messages/:userId', getMessageHistory);

export default router;
