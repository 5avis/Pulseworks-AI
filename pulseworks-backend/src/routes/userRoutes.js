import express from 'express';
import {
  createUser,
  deleteUser,
  getAllUsers,
  getUserById,
  updateUser,
  updateUserRole,
} from '../controllers/userController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';
import {
  createUserSchema,
  updateUserRoleSchema,
  updateUserSchema,
  validateBody,
  validateObjectId,
} from '../middleware/validateMiddleware.js';

const router = express.Router();

// All /api/users routes require an authenticated admin
router.use(protect, restrictTo('admin'));

router.post('/', validateBody(createUserSchema), createUser);
router.get('/', getAllUsers);
router.get('/:id', validateObjectId, getUserById);
router.put('/:id', validateObjectId, validateBody(updateUserSchema), updateUser);
router.patch(
  '/:id/role',
  validateObjectId,
  validateBody(updateUserRoleSchema),
  updateUserRole
);
router.delete('/:id', validateObjectId, deleteUser);

export default router;
