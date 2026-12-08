import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Menu,
  X,
  CalendarDays,
  ClipboardList,
  Stethoscope,
  LogOut,
  ChevronDown,
  HeartPulse,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isLoggedIn = Boolean(token && user);
  const userName = user?.name || 'Guest User';
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const links =
    role === 'doctor'
      ? [{ label: 'Doctor Panel', path: '/doctor', icon: Stethoscope }]
      : [
          { label: 'Book Appointment', path: '/book', icon: CalendarDays },
          { label: 'My Appointments', path: '/my-appointments', icon: ClipboardList },
        ];

  const closeMenus = () => {
    setMobileOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    closeMenus();
    logout();
    navigate('/');
  };

  return (
    <header className="medislot-header">
      <div className="medislot-navbar">
        <Link
          to={isLoggedIn ? (role === 'doctor' ? '/doctor' : '/book') : '/'}
          className="medislot-brand"
          onClick={closeMenus}
        >
          <span className="brand-mark">
            <HeartPulse size={22} strokeWidth={2.4} />
          </span>
          <span className="brand-name">
            Medi<span>Slot</span>
            <small>HEALTHCARE PLATFORM</small>
          </span>
        </Link>

        <nav className={`medislot-links ${mobileOpen ? 'mobile-active' : ''}`}>
          {isLoggedIn ? (
            links.map(({ label, path, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                onClick={closeMenus}
                className={`medislot-nav-link ${pathname === path ? 'active' : ''}`}
              >
                <Icon size={17} />
                <span>{label}</span>
              </Link>
            ))
          ) : (
            <Link
              to="/"
              onClick={closeMenus}
              className={`medislot-nav-link ${pathname === '/' ? 'active' : ''}`}
            >
              Sign In
            </Link>
          )}
        </nav>

        <div className="medislot-actions">
          {isLoggedIn ? (
            <div className="profile-container">
              <button
                type="button"
                className="profile-trigger"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-expanded={profileOpen}
              >
                <span className="profile-avatar">{initials || 'U'}</span>
                <span className="profile-details">
                  <strong>{userName}</strong>
                  <small>{role === 'doctor' ? 'Medical Professional' : 'Patient Account'}</small>
                </span>
                <ChevronDown size={16} />
              </button>

              {profileOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-user">
                    <span className="profile-avatar">{initials || 'U'}</span>
                    <div>
                      <strong>{userName}</strong>
                      <small>{user?.email || ''}</small>
                    </div>
                  </div>
                  <div className="dropdown-divider" />
                  <button type="button" className="dropdown-logout" onClick={handleLogout}>
                    <LogOut size={17} />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/" className="btn btn-primary btn-sm">
              Patient Portal
            </Link>
          )}

          <button
            type="button"
            className="mobile-menu-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
