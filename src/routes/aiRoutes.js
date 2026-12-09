import express from 'express';
import rateLimit from 'express-rate-limit';
import { summarizeTask } from '../controllers/aiController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { message: 'AI rate limit exceeded. Please wait a minute.' },
});

router.post('/summarize/:taskId', authenticate, aiLimiter, summarizeTask);

export default router;
