import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Sidebar with page navigation links; shows Admin & Settings only for admins
function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();

  const navItems = [
    { to: '/', label: 'Tasks' },
    { to: '/analytics', label: 'Analytics' },
  ];

  if (user?.role === 'admin') {
    navItems.push(
      { to: '/admin', label: 'Admin' },
      { to: '/settings', label: 'Settings' }
    );
  }

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>
        <div className="sidebar-header">
          <h2 className="sidebar-title">Menu</h2>
          <button
            type="button"
            className="sidebar-close"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            ×
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                isActive ? 'sidebar-link active' : 'sidebar-link'
              }
              onClick={onClose}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}

export default Sidebar;
