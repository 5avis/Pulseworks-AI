import express from 'express';
import {
  createUser,
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} from '../controllers/userController.js';
import {
  createUserSchema,
  updateUserSchema,
  validateBody,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

// CRUD routes for /api/users
router.post('/', validateBody(createUserSchema), createUser);
router.get('/', getAllUsers);
router.get('/:id', validateObjectId, getUserById);
router.put('/:id', validateObjectId, validateBody(updateUserSchema), updateUser);
router.delete('/:id', validateObjectId, deleteUser);

export default router;
