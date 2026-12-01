import { useEffect, useState } from 'react';
import { z } from 'zod';
import TaskCard from '../components/TaskCard';
import TaskForm from '../components/TaskForm';

// Read API base URL from Vite .env variables
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_TASKS_API_URL?.replace(/\/api\/tasks\/?$/, '') ||
  ''
).replace(/\/$/, '');

// Zod schemas matching the MongoDB backend responses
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
});

const apiTaskListSchema = z.array(apiTaskSchema);

const apiUserListSchema = z.array(
  z.object({
    _id: z.string(),
    name: z.string(),
    email: z.string(),
  })
);

// Tasks page: loads tasks & users from pulseworks-backend and handles creation/attachments
function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboardData() {
      if (!API_BASE_URL) {
        setError('API base URL is missing in your .env file.');
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        setError('');

        const [tasksRes, usersRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/tasks`),
          fetch(`${API_BASE_URL}/api/users`),
        ]);

        if (!tasksRes.ok || !usersRes.ok) {
          throw new Error('Could not load tasks from the backend server.');
        }

        const [rawTasks, rawUsers] = await Promise.all([
          tasksRes.json(),
          usersRes.json(),
        ]);

        const parsedTasks = apiTaskListSchema.safeParse(rawTasks);
        const parsedUsers = apiUserListSchema.safeParse(rawUsers);

        if (!parsedTasks.success || !parsedUsers.success) {
          throw new Error('Received invalid data format from the backend API.');
        }

        setTasks(parsedTasks.data);
        setUsers(parsedUsers.data);
      } catch (err) {
        setError(err.message || 'Something went wrong while fetching tasks.');
      } finally {
        setIsLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  // Create a new task in MongoDB via the backend API
  async function handleAddTask(newTaskData) {
    const response = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTaskData),
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Could not create task.');
    }

    setTasks((prevTasks) => [data, ...prevTasks]);
  }

  // Replace a task in state after an attachment is uploaded or deleted
  function handleTaskUpdated(updatedTask) {
    setTasks((prevTasks) =>
      prevTasks.map((task) =>
        task._id === updatedTask._id ? updatedTask : task
      )
    );
  }

  // Convenience helper to create a sample user when starting with an empty DB
  async function handleCreateSampleUser() {
    setError('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Demo User',
          email: `demo-${Date.now()}@pulseworks.ai`,
          password: 'hashed_demo_password',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to create sample user.');
      }

      setUsers((prevUsers) => [data, ...prevUsers]);
    } catch (err) {
      setError(err.message || 'Could not create sample user.');
    }
  }

  return (
    <div>
      <TaskForm
        users={users}
        onAddTask={handleAddTask}
        onCreateSampleUser={handleCreateSampleUser}
      />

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
                apiBaseUrl={API_BASE_URL}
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
