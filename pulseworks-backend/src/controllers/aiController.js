import Task from '../models/Task.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generatePlainTextSummary } from '../utils/aiSummarizer.js';

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

// POST /api/ai/summarize-task/:id - Summarize a task (owner or admin) with caching
export const summarizeTask = asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const task = await Task.findById(req.params.id);

  if (!task) {
    throw createHttpError(404, 'Task not found.');
  }

  const isOwner = task.createdBy.toString() === req.user._id.toString();
  if (req.user.role !== 'admin' && !isOwner) {
    throw createHttpError(
      403,
      'You do not have permission to summarize this task.'
    );
  }

  const refresh = req.query.refresh === 'true';
  const hasCached = Boolean(task.aiSummary?.text && task.aiSummary?.generatedAt);
  const isCacheFresh =
    hasCached && task.updatedAt <= task.aiSummary.generatedAt;

  if (!refresh && isCacheFresh) {
    console.info('[AI] summarize-task', {
      userId: req.user.id,
      taskId: task._id.toString(),
      durationMs: Date.now() - startTime,
      cached: true,
    });

    return res.status(200).json({
      summary: task.aiSummary.text,
      generatedAt: task.aiSummary.generatedAt,
      cached: true,
    });
  }

  const taskPromptContent = [
    `Title: ${task.title}`,
    `Status: ${task.status}`,
    `Description: ${task.description}`,
  ].join('\n');

  const summary = await generatePlainTextSummary(taskPromptContent);
  const generatedAt = new Date();

  // Store cached summary without advancing task.updatedAt
  await Task.findByIdAndUpdate(
    task._id,
    { $set: { aiSummary: { text: summary, generatedAt } } },
    { timestamps: false }
  );

  console.info('[AI] summarize-task', {
    userId: req.user.id,
    taskId: task._id.toString(),
    durationMs: Date.now() - startTime,
    cached: false,
  });

  return res.status(200).json({
    summary,
    generatedAt,
    cached: false,
  });
});

// POST /api/ai/summarize-text - Summarize validated plain text
export const summarizeText = asyncHandler(async (req, res) => {
  const startTime = Date.now();
  const summary = await generatePlainTextSummary(req.body.text);

  console.info('[AI] summarize-text', {
    userId: req.user.id,
    taskId: null,
    durationMs: Date.now() - startTime,
    cached: false,
  });

  return res.status(200).json({ summary });
});
