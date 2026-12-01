import express from 'express';
import {
  addTaskAttachment,
  createTask,
  deleteTask,
  deleteTaskAttachment,
  ensureTaskExists,
  getAllTasks,
  getTaskById,
  updateTask,
} from '../controllers/taskController.js';
import { uploadSingleAttachment } from '../middleware/uploadMiddleware.js';
import {
  createTaskSchema,
  updateTaskSchema,
  validateBody,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

// CRUD routes for /api/tasks
router.post('/', validateBody(createTaskSchema), createTask);
router.get('/', getAllTasks);
router.get('/:id', validateObjectId, getTaskById);
router.put('/:id', validateObjectId, validateBody(updateTaskSchema), updateTask);
router.delete('/:id', validateObjectId, deleteTask);

// Attachment upload and deletion routes
router.post(
  '/:id/attachments',
  validateObjectId,
  ensureTaskExists,
  uploadSingleAttachment,
  addTaskAttachment
);
router.delete(
  '/:id/attachments/:publicId(*)',
  validateObjectId,
  deleteTaskAttachment
);

export default router;
