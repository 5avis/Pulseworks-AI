import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Blocks non-admin users from accessing admin-only routes
function AdminRoute({ children }) {
  const { user, isAuthLoading } = useAuth();

  if (isAuthLoading) {
    return <p className="status-message">Checking session...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'admin') {
    return (
      <section className="task-form-card">
        <h2 className="section-heading">Access Denied</h2>
        <p className="error-banner" role="alert">
          You need an admin account to view this page.
        </p>
        <p className="auth-switch-text">
          <Link to="/" className="auth-link">
            Back to Tasks
          </Link>
        </p>
      </section>
    );
  }

  return children;
}

export default AdminRoute;
