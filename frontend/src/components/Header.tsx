import React, { useState, useEffect, useRef } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';
import { Bell, Sun, Moon, CheckCheck } from 'lucide-react';

const Header: React.FC = () => {
  const { user } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllRead } = useNotifications();
  const [showNotif, setShowNotif] = useState(false);
  const [isDark, setIsDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close notifications popover on click outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setShowNotif(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Theme Toggle Effect
  useEffect(() => {
    if (isDark) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  if (!user) return null;

  return (
    <header className="app-header">
      <div className="header-search">
        {/* Can put page title or search bar */}
        <h3>Expense Management</h3>
      </div>

      <div className="header-actions">
        {/* Theme Toggle */}
        <button 
          className="btn-action-icon" 
          onClick={() => setIsDark(!isDark)} 
          title="Toggle Theme"
        >
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        {/* Notifications Dropdown */}
        <div className="notif-wrapper" ref={popoverRef}>
          <button 
            className="btn-action-icon notif-trigger" 
            onClick={() => setShowNotif(!showNotif)}
            title="Notifications"
          >
            <Bell size={20} />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>

          {showNotif && (
            <div className="notif-dropdown">
              <div className="dropdown-header">
                <h4>Notifications</h4>
                {unreadCount > 0 && (
                  <button onClick={markAllRead} className="btn-mark-all" title="Mark all read">
                    <CheckCheck size={16} />
                    <span>Clear all</span>
                  </button>
                )}
              </div>
              <div className="dropdown-body">
                {notifications.length === 0 ? (
                  <div className="notif-empty">No notifications yet</div>
                ) : (
                  notifications.map((notif) => (
                    <div 
                      key={notif.id} 
                      className={`notif-item ${!notif.is_read ? 'unread' : ''}`}
                      onClick={() => !notif.is_read && markAsRead(notif.id)}
                    >
                      <div className="notif-item-header">
                        <h5>{notif.title}</h5>
                        {!notif.is_read && <span className="unread-dot"></span>}
                      </div>
                      <p>{notif.message}</p>
                      <span className="notif-time">
                        {new Date(notif.date_created).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quick User summary */}
        <div className="header-user">
          <div className="user-info">
            <span className="user-name">{user.full_name}</span>
            <span className="user-email">{user.email}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
