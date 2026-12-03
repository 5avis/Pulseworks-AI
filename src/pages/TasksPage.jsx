import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';

const attachmentSchema = z.object({
  url: z.string().url(),
  publicId: z.string(),
  originalName: z.string(),
  uploadedAt: z.string().optional(),
});

const apiTaskSchema = z.object({
  _id: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(['todo', 'in-progress', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high']),
  dueDate: z.string(),
  createdBy: z
    .object({
      _id: z.string(),
      name: z.string(),
      email: z.string().optional(),
    })
    .nullable()
    .optional(),
  attachments: z.array(attachmentSchema).default([]),
  aiSummary: z
    .object({
      text: z.string(),
      generatedAt: z.string().optional(),
    })
    .nullable()
    .optional(),
});

const apiTaskListSchema = z.array(apiTaskSchema);

// Tasks page: loads the logged-in user's tasks (or all tasks for admins)
function TasksPage() {
  const { apiBaseUrl } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTasks() {
      if (!apiBaseUrl) {
        setError('API base URL is missing in your .env file.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError('');

        const response = await fetch(`${apiBaseUrl}/api/tasks`, {
          credentials: 'include',
        });

        const rawData = await response.json();
        if (!response.ok) {
          throw new Error(
            rawData.message || 'Could not load tasks from the backend server.'
          );
        }

        const parsedTasks = apiTaskListSchema.safeParse(rawData);
        if (!parsedTasks.success) {
          throw new Error('Received invalid task format from the backend API.');
        }

        setTasks(parsedTasks.data);
      } catch (err) {
        setError(err.message || 'Something went wrong while fetching tasks.');
      } finally {
        setIsLoading(false);
      }
    }

    loadTasks();
  }, [apiBaseUrl]);

  async function handleAddTask(newTaskData) {
    const response = await fetch(`${apiBaseUrl}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(newTaskData),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Could not create task.');
    }

    setTasks((prevTasks) => [data, ...prevTasks]);
  }

  function handleTaskUpdated(updatedTask) {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task._id === updatedTask._id ? updatedTask : task
      )
    );
  }

  return (
    <div>
      <TaskForm onAddTask={handleAddTask} />

      <section className="task-list-section">
        <h2 className="section-heading">Tasks</h2>

        {isLoading && <p className="status-message">Loading tasks...</p>}

        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}

        {!isLoading && !error && tasks.length === 0 && (
          <p className="empty-state">No tasks found. Create one above.</p>
        )}

        {!isLoading && !error && tasks.length > 0 && (
          <div className="task-grid">
            {tasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                apiBaseUrl={apiBaseUrl}
                onTaskUpdated={handleTaskUpdated}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default TasksPage;
