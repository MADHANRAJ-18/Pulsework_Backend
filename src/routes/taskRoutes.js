import express from 'express';
import { z } from 'zod';
import {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  assignTask,
  uploadTaskAttachment,
} from '../controllers/taskController.js';
import { authenticate, authorizeRoles } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

const taskSchema = z.object({
  title: z.string().min(2, 'Title is required'),
  description: z.string().min(5, 'Description must be at least 5 characters'),
  priority: z.enum(['Low', 'Medium', 'High']).optional(),
  status: z.enum(['Pending', 'In Progress', 'Completed']).optional(),
  dueDate: z.string().optional(),
  assignedTo: z.string().optional(),
});

const updateTaskSchema = taskSchema.partial();

router.use(authenticate);

router.get('/', listTasks);
router.get('/:id', getTask);
router.post('/', upload.single('attachment'), validateBody(taskSchema), createTask);
router.put('/:id', validateBody(updateTaskSchema), updateTask);
router.delete('/:id', authorizeRoles('Admin'), deleteTask);
router.patch('/:id/assign', authorizeRoles('Admin'), assignTask);
router.post('/:id/attachment', upload.single('attachment'), uploadTaskAttachment);

export default router;
