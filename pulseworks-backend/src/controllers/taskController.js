import Task from '../models/Task.js';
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

// Allow access if user is an admin or created the task
function assertTaskAccess(task, user) {
  const isOwner = task.createdBy.toString() === user._id.toString();
  if (user.role !== 'admin' && !isOwner) {
    throw createHttpError(403, 'You do not have permission to access this task.');
  }
}

// Verify task exists and user is authorized before running multer upload
export const ensureTaskAccess = asyncHandler(async (req, _res, next) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  assertTaskAccess(task, req.user);
  req.task = task;
  return next();
});

// POST /api/tasks - Create a new task owned by req.user
export const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({
    ...req.body,
    createdBy: req.user._id,
  });

  await task.populate('createdBy', 'name email role');
  return res.status(201).json(task);
});

// GET /api/tasks - Admins get all tasks; members get only their own tasks
export const getAllTasks = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { createdBy: req.user._id };

  const tasks = await Task.find(filter)
    .populate('createdBy', 'name email role')
    .sort({ createdAt: -1 });

  return res.status(200).json(tasks);
});

// GET /api/tasks/:id - Fetch a single task (admin or owner)
export const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  assertTaskAccess(task, req.user);
  await task.populate('createdBy', 'name email role');
  return res.status(200).json(task);
});

// PUT /api/tasks/:id - Update allowed fields of a task (admin or owner)
export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  assertTaskAccess(task, req.user);
  Object.assign(task, req.body);
  await task.save();
  await task.populate('createdBy', 'name email role');

  return res.status(200).json(task);
});

// DELETE /api/tasks/:id - Delete a task (admin or owner)
export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  assertTaskAccess(task, req.user);
  await task.deleteOne();
  return res.status(200).json({ message: 'Task deleted successfully.' });
});

// POST /api/tasks/:id/attachments - Upload an image attachment (admin or owner)
export const addTaskAttachment = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw createHttpError(400, 'Please upload an image file under field name "file".');
  }

  const task = req.task || (await Task.findById(req.params.id));
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  assertTaskAccess(task, req.user);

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

// DELETE /api/tasks/:id/attachments/:publicId - Remove attachment (admin or owner)
export const deleteTaskAttachment = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  assertTaskAccess(task, req.user);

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
