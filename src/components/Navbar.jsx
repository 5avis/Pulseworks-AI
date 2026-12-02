import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Top navigation bar showing user info and logout button when logged in
function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-left">
        {user && (
          <button
            type="button"
            className="menu-button"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>
        )}
        <span className="brand-title">PulseWorks AI</span>
      </div>

      <div className="navbar-right">
        {user ? (
          <div className="navbar-user">
            <span className="navbar-user-name">{user.name}</span>
            <span className="role-badge">{user.role}</span>
            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="navbar-user">
            <Link to="/login" className="auth-link">
              Log In
            </Link>
            <Link to="/register" className="auth-link">
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}

export default Navbar;
