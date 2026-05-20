import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Sidebar from './components/Sidebar';
import Header from './components/Header';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Tasks from './pages/Tasks';
import Expenses from './pages/Expenses';
import Users from './pages/Users';
import Unauthorized from './pages/Unauthorized';

const DashboardLayout: React.FC = () => {
  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-content">
        <Header />
        <Outlet />
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            {/* Public Gateway */}
            <Route path="/login" element={<Login />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            {/* Secure Shell Layout */}
            <Route element={<ProtectedRoute />}>
              <Route element={<DashboardLayout />}>
                {/* Default reroute */}
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                
                {/* Dashboard - All Roles */}
                <Route path="/dashboard" element={<Dashboard />} />

                {/* Projects - Admin / Manager only */}
                <Route element={<ProtectedRoute allowedRoles={['Admin', 'Manager']} />}>
                  <Route path="/projects" element={<Projects />} />
                </Route>

                {/* Tasks - All Roles */}
                <Route path="/tasks" element={<Tasks />} />

                {/* Expenses - All Roles */}
                <Route path="/expenses" element={<Expenses />} />

                {/* Users - Admin only */}
                <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                  <Route path="/users" element={<Users />} />
                </Route>
              </Route>
            </Route>

            {/* Catch-all redirection */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
