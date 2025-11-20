import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import './Header.css';
import { useAuth } from '../context/AuthContext.jsx';

function Header() {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    setShowProfileMenu(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };

    if (showProfileMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProfileMenu]);

  const isActive = (path) => {
    return location.pathname === path;
  };

  const getInitial = (name) => {
    return name ? name[0].toUpperCase() : 'P';
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const formattedPoints = () => {
    const value = Number(user?.points ?? 0);
    return value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  if (location.pathname === '/login') {
    return null;
  }

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-left">
          <Link to="/" className="logo">
            <svg width="32" height="32" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="18" fill="#3B82F6" />
              <path d="M20 10 L28 30 L12 30 Z" fill="white" />
            </svg>
            <span>Crashout!</span>
          </Link>

          <nav className="nav-links">
            <Link to="/" className={isActive('/') ? 'active' : ''}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Crash
            </Link>
            <Link to="/leaderboard" className={isActive('/leaderboard') ? 'active' : ''}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" strokeWidth="2"/>
              </svg>
              Leaderboard
            </Link>
            <Link to="/history" className={isActive('/history') ? 'active' : ''}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                <polyline points="12 6 12 12 16 14" strokeWidth="2"/>
              </svg>
              History
            </Link>
            <Link to="/faq" className={isActive('/faq') ? 'active' : ''}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" strokeWidth="2"/>
                <circle cx="12" cy="17" r="0.5" fill="currentColor" strokeWidth="2"/>
              </svg>
              FAQ
            </Link>
          </nav>
        </div>

        <div className="header-right">
          {user && user.username ? (
            <>
              <div className="points-display">
                Points: {formattedPoints()}
              </div>
              <div className="user-menu" ref={menuRef}>
                <button 
                  className="user-button"
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                >
                  <div className="user-avatar">
                    {getInitial(user.username)}
                  </div>
                </button>
                {showProfileMenu && (
                  <div className="profile-dropdown">
                    <Link to="/profile" onClick={() => setShowProfileMenu(false)}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" strokeWidth="2"/>
                        <circle cx="12" cy="7" r="4" strokeWidth="2"/>
                      </svg>
                      Profile
                    </Link>
                    <button onClick={handleLogout}>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" strokeWidth="2"/>
                        <polyline points="16 17 21 12 16 7" strokeWidth="2"/>
                        <line x1="21" y1="12" x2="9" y2="12" strokeWidth="2"/>
                      </svg>
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link to="/login" className="btn-login">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" strokeWidth="2"/>
                <polyline points="10 17 15 12 10 7" strokeWidth="2"/>
                <line x1="15" y1="12" x2="3" y2="12" strokeWidth="2"/>
              </svg>
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
