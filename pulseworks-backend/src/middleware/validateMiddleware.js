import mongoose from 'mongoose';
import { z } from 'zod';

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(128, 'Password must be 128 characters or fewer.')
  .regex(/[A-Za-z]/, 'Password must include at least one letter.')
  .regex(/[0-9]/, 'Password must include at least one number.');

// Public registration schema: role and _id are not allowed (stripped by Zod)
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(60),
  email: z.string().trim().toLowerCase().email('Please enter a valid email.'),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email.'),
  password: z.string().min(1, 'Password is required.'),
});

// Admin user creation / management schemas
export const createUserSchema = registerSchema.extend({
  role: z.enum(['admin', 'member']).optional(),
});

export const updateUserSchema = registerSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one valid field to update.',
  });

export const updateUserRoleSchema = z.object({
  role: z.enum(['admin', 'member'], {
    message: 'Role must be admin or member.',
  }),
});

// Task schemas: createdBy is never accepted from req.body (set from req.user)
export const createTaskSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(100),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters.')
    .max(500),
  status: z.enum(['todo', 'in-progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  dueDate: z.coerce.date({ message: 'Please provide a valid due date.' }),
});

export const updateTaskSchema = createTaskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one valid field to update.',
  });

// Validate req.body against a Zod schema and replace req.body with clean data
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      return res.status(400).json({
        message: 'Validation failed.',
        errors: result.error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        })),
      });
    }

    req.body = result.data;
    return next();
  };
}

// Check that :id route params are valid MongoDB ObjectIds
export function validateObjectId(req, res, next) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid ID format.' });
  }
  return next();
}

// Validate { text } for /api/ai/summarize-text using AI_MAX_INPUT_CHARS from .env
export function validateSummarizeText(req, res, next) {
  const maxChars = Number(process.env.AI_MAX_INPUT_CHARS) || 4000;
  const summarizeTextSchema = z.object({
    text: z
      .string({ message: 'Text is required.' })
      .trim()
      .min(20, 'Text must be at least 20 characters.')
      .max(maxChars, `Text must be ${maxChars} characters or fewer.`),
  });

  return validateBody(summarizeTextSchema)(req, res, next);
}
