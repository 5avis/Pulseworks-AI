import express from 'express';
import {
  addTaskAttachment,
  createTask,
  deleteTask,
  deleteTaskAttachment,
  ensureTaskAccess,
  getAllTasks,
  getTaskById,
  updateTask,
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadSingleAttachment } from '../middleware/uploadMiddleware.js';
import {
  createTaskSchema,
  updateTaskSchema,
  validateBody,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

// All /api/tasks routes require a logged-in user
router.use(protect);

router.post('/', validateBody(createTaskSchema), createTask);
router.get('/', getAllTasks);
router.get('/:id', validateObjectId, getTaskById);
router.put('/:id', validateObjectId, validateBody(updateTaskSchema), updateTask);
router.delete('/:id', validateObjectId, deleteTask);

// Attachment upload and deletion routes
router.post(
  '/:id/attachments',
  validateObjectId,
  ensureTaskAccess,
  uploadSingleAttachment,
  addTaskAttachment
);
router.delete(
  '/:id/attachments/:publicId(*)',
  validateObjectId,
  deleteTaskAttachment
);

export default router;
