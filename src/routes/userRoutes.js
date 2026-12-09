import express from 'express';
import { z } from 'zod';
import { listUsers, getUser, updateRoleStatus } from '../controllers/userController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

const updateUserSchema = z.object({
  role: z.enum(['Admin', 'Member']).optional(),
  isActive: z.boolean().optional(),
});

router.use(authenticate);

// Authenticated users can list team members for chat; Admin-only for user management updates
router.get('/', listUsers);
router.get('/:id', authorizeRoles('Admin'), getUser);
router.patch('/:id', authorizeRoles('Admin'), validateBody(updateUserSchema), updateRoleStatus);

export default router;
