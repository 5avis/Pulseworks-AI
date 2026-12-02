import { useState } from 'react';
import { z } from 'zod';

// Zod schema defining validation rules for a new task (createdBy comes from session)
const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters.')
    .max(100, 'Title must be 100 characters or fewer.'),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters.')
    .max(500, 'Description must be 500 characters or fewer.'),
  priority: z.enum(['low', 'medium', 'high'], {
    message: 'Please choose a valid priority.',
  }),
  dueDate: z.string().min(1, 'Due date is required.'),
});

// Form for creating a new task with client-side Zod validation
function TaskForm({ onAddTask }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');

    const result = taskSchema.safeParse({
      title,
      description,
      priority,
      dueDate,
    });

    if (!result.success) {
      const fieldErrors = {};
      for (const issue of result.error.issues) {
        const fieldName = issue.path[0];
        if (!fieldErrors[fieldName]) {
          fieldErrors[fieldName] = issue.message;
        }
      }
      setErrors(fieldErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      await onAddTask(result.data);
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate('');
      setErrors({});
    } catch (err) {
      setSubmitError(err.message || 'Could not create task.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="task-form-card">
      <h2 className="section-heading">Create New Task</h2>

      <form className="task-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="task-title">Title</label>
          <input
            id="task-title"
            type="text"
            placeholder="e.g., Update onboarding prompt"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setErrors({ ...errors, title: '' });
            }}
          />
          {errors.title && <p className="error-text">{errors.title}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="task-description">Description</label>
          <textarea
            id="task-description"
            rows="3"
            placeholder="Describe what needs to be done..."
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setErrors({ ...errors, description: '' });
            }}
          />
          {errors.description && (
            <p className="error-text">{errors.description}</p>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setErrors({ ...errors, priority: '' });
              }}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            {errors.priority && <p className="error-text">{errors.priority}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="task-due-date">Due Date</label>
            <input
              id="task-due-date"
              type="date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                setErrors({ ...errors, dueDate: '' });
              }}
            />
            {errors.dueDate && <p className="error-text">{errors.dueDate}</p>}
          </div>
        </div>

        {submitError && (
          <p className="error-banner" role="alert">
            {submitError}
          </p>
        )}

        <button type="submit" className="submit-button" disabled={isSubmitting}>
          {isSubmitting ? 'Creating...' : 'Add Task'}
        </button>
      </form>
    </section>
  );
}

export default TaskForm;
