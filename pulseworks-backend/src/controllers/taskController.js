import Task from '../models/Task.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  deleteImageFromCloudinary,
  uploadImageBuffer,
} from '../utils/cloudinaryUpload.js';

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// Verify a task exists before handling file upload middleware
export const ensureTaskExists = asyncHandler(async (req, _res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }
  req.task = task;
  return next();
});

// POST /api/tasks - Create a new task
export const createTask = asyncHandler(async (req, res) => {
  const userExists = await User.exists({ _id: req.body.createdBy });
  if (!userExists) {
    throw createHttpError(404, 'Creator user not found.');
  }

  const task = await Task.create(req.body);
  await task.populate('createdBy', 'name email role');
  return res.status(201).json(task);
});

// GET /api/tasks - Fetch all tasks with basic creator info
export const getAllTasks = asyncHandler(async (_req, res) => {
  const tasks = await Task.find()
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 });
  return res.status(200).json(tasks);
});

// GET /api/tasks/:id - Fetch a single task by ID
export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(
    'createdBy',
    'name email role'
  );
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }
  return res.status(200).json(task);
});

// PUT /api/tasks/:id - Update allowed fields of a task
export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  }).populate('createdBy', 'name email role');

  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }
  return res.status(200).json(task);
});

// DELETE /api/tasks/:id - Delete a task by ID
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }
  return res.status(200).json({ message: 'Task deleted successfully.' });
});

// POST /api/tasks/:id/attachments - Upload an image attachment to Cloudinary and save metadata
export const addTaskAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw createHttpError(400, 'Please upload an image file under field name "file".');
  }

  const task = req.task || (await Task.findById(req.params.id));
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  const { secure_url, public_id } = await uploadImageBuffer(req.file.buffer);

  task.attachments.push({
    url: secure_url,
    publicId: public_id,
    originalName: req.file.originalname,
    uploadedAt: new Date(),
  });

  await task.save();
  await task.populate('createdBy', 'name email role');
  return res.status(201).json(task);
});

// DELETE /api/tasks/:id/attachments/:publicId - Remove attachment from Cloudinary and MongoDB
export const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  const publicId = decodeURIComponent(req.params.publicId || '').trim();
  const hasAttachment = task.attachments.some(
    (attachment) => attachment.publicId === publicId
  );

  if (!hasAttachment) {
    throw createHttpError(404, 'Attachment not found on this task.');
  }

  await deleteImageFromCloudinary(publicId);

  task.attachments = task.attachments.filter(
    (attachment) => attachment.publicId !== publicId
  );
  await task.save();
  await task.populate('createdBy', 'name email role');

  return res.status(200).json({
    message: 'Attachment deleted successfully.',
    task,
  });
});
