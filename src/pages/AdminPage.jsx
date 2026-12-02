import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

// Admin-only page to view all users and update user roles
function AdminPage() {
  const { user: currentUser, apiBaseUrl } = useAuth();
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  useEffect(() => {
    async function loadUsers() {
      try {
        setIsLoading(true);
        setError('');

        const response = await fetch(`${apiBaseUrl}/api/users`, {
          credentials: 'include',
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || 'Failed to load users.');
        }

        setUsers(data);
      } catch (err) {
        setError(err.message || 'Failed to load users.');
      } finally {
        setIsLoading(false);
      }
    }

    loadUsers();
  }, [apiBaseUrl]);

  async function handleRoleChange(userId, nextRole) {
    setError('');
    try {
      setUpdatingId(userId);

      const response = await fetch(`${apiBaseUrl}/api/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role: nextRole }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to update role.');
      }

      setUsers((prevUsers) =>
        prevUsers.map((item) => (item._id === data._id ? data : item))
      );
    } catch (err) {
      setError(err.message || 'Failed to update role.');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <section className="task-form-card">
      <h2 className="section-heading">Admin — User Management</h2>
      <p className="page-subtitle">
        Manage user accounts and assign member or admin roles.
      </p>

      {isLoading && <p className="status-message">Loading users...</p>}

      {error && (
        <p className="error-banner" role="alert">
          {error}
        </p>
      )}

      {!isLoading && users.length > 0 && (
        <div className="admin-user-list">
          {users.map((item) => (
            <div key={item._id} className="admin-user-row">
              <div>
                <p className="admin-user-name">
                  {item.name} {item._id === currentUser?._id ? '(You)' : ''}
                </p>
                <p className="admin-user-email">{item.email}</p>
              </div>

              <div className="admin-user-actions">
                <select
                  aria-label={`Role for ${item.name}`}
                  value={item.role}
                  disabled={updatingId === item._id}
                  onChange={(e) => handleRoleChange(item._id, e.target.value)}
                >
                  <option value="member">member</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default AdminPage;
