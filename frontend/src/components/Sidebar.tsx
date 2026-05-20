import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Briefcase, 
  CheckSquare, 
  CreditCard, 
  Users, 
  LogOut,
  Sparkles
} from 'lucide-react';

const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <Sparkles className="brand-icon" size={24} />
        <h2>Vortex ERP</h2>
      </div>

      <div className="sidebar-profile">
        <div className="avatar">
          {user.full_name.charAt(0).toUpperCase()}
        </div>
        <div className="profile-details">
          <h4>{user.full_name}</h4>
          <span className="badge-role">{user.role}</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <LayoutDashboard size={20} />
          <span>Dashboard</span>
        </NavLink>

        {/* Manager/Admin can view and manage projects */}
        {(user.role === 'Admin' || user.role === 'Manager') && (
          <NavLink 
            to="/projects" 
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Briefcase size={20} />
            <span>Projects</span>
          </NavLink>
        )}

        <NavLink 
          to="/tasks" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <CheckSquare size={20} />
          <span>Tasks</span>
        </NavLink>

        <NavLink 
          to="/expenses" 
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <CreditCard size={20} />
          <span>Expenses</span>
        </NavLink>

        {/* Admin only can view and manage user accounts */}
        {user.role === 'Admin' && (
          <NavLink 
            to="/users" 
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <Users size={20} />
            <span>Users</span>
          </NavLink>
        )}
      </nav>

      <div className="sidebar-footer">
        <button className="btn-logout" onClick={logout}>
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
