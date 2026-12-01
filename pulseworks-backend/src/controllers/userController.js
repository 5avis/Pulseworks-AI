import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// POST /api/users - Create a new user
export const createUser = asyncHandler(async (req, res) => {
  const user = await User.create(req.body);
  return res.status(201).json(user);
});

// GET /api/users - Fetch all users (password excluded)
export const getAllUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  return res.status(200).json(users);
});

// GET /api/users/:id - Fetch a single user by ID (password excluded)
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  return res.status(200).json(user);
});

// PUT /api/users/:id - Update allowed fields of a user
export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).select('-password');

  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  return res.status(200).json(user);
});

// DELETE /api/users/:id - Delete a user by ID
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id).select('-password');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }
  return res.status(200).json({ message: 'User deleted successfully.' });
});
