import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// POST /api/users - Admin creates a user
export const createUser = asyncHandler(async (req, res) => {
  const existingUser = await User.findOne({ email: req.body.email });
  if (existingUser) {
    throw createHttpError(409, 'An account with this email already exists.');
  }

  const user = await User.create(req.body);
  return res.status(201).json(user);
});

// GET /api/users - Admin fetches all users (password excluded)
export const getAllUsers = asyncHandler(async (_req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  return res.status(200).json(users);
});

// GET /api/users/:id - Admin fetches one user (password excluded)
export const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw createHttpError(404, 'User not found.');
  }
  return res.status(200).json(user);
});

// PUT /api/users/:id - Admin updates user fields (uses save() so password hashes if changed)
export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) {
    throw createHttpError(404, 'User not found.');
  }

  Object.assign(user, req.body);
  await user.save();

  return res.status(200).json(user.toJSON());
});

// PATCH /api/users/:id/role - Admin updates a user's role
export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role: req.body.role },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    throw createHttpError(404, 'User not found.');
  }

  return res.status(200).json(user);
});

// DELETE /api/users/:id - Admin deletes a user
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndDelete(req.params.id).select('-password');
  if (!user) {
    throw createHttpError(404, 'User not found.');
  }
  return res.status(200).json({ message: 'User deleted successfully.' });
});
