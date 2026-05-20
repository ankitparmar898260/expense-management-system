import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { UserPlus, ToggleLeft, ToggleRight, Edit } from 'lucide-react';

interface UserItem {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: 'Admin' | 'Manager' | 'Employee';
  is_active: boolean;
}

const Users: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { addToast } = useNotifications();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  // Form State
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'Admin' | 'Manager' | 'Employee'>('Employee');
  const [password, setPassword] = useState('');
  const [isActive, setIsActive] = useState(true);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to retrieve users directory', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openCreateModal = () => {
    setEditMode(false);
    setSelectedUserId(null);
    setUsername('');
    setEmail('');
    setFullName('');
    setRole('Employee');
    setPassword('');
    setIsActive(true);
    setShowModal(true);
  };

  const openEditModal = (user: UserItem) => {
    setEditMode(true);
    setSelectedUserId(user.id);
    setUsername(user.username);
    setEmail(user.email);
    setFullName(user.full_name);
    setRole(user.role);
    setPassword(''); // Leave blank if not changing password
    setIsActive(user.is_active);
    setShowModal(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editMode && selectedUserId) {
        // Edit User
        const payload: any = {
          email,
          full_name: fullName,
          role,
          is_active: isActive,
        };
        if (password) payload.password = password; // Only send password if updated

        await api.put(`/users/${selectedUserId}`, payload);
        addToast('Success', 'User profile updated successfully', 'success');
      } else {
        // Create User
        const payload = {
          username,
          email,
          full_name: fullName,
          role,
          password,
        };

        await api.post('/users', payload);
        addToast('Success', 'User account created successfully', 'success');
      }
      
      setShowModal(false);
      fetchUsers();
    } catch (err: any) {
      console.error(err);
      addToast('User Save Failed', err.response?.data?.detail || 'Verify entries and retry.', 'error');
    }
  };

  const handleToggleActive = async (user: UserItem) => {
    if (user.id === currentUser?.id) {
      addToast('Action Prohibited', 'You cannot disable your own admin account!', 'warning');
      return;
    }
    try {
      await api.put(`/users/${user.id}`, {
        is_active: !user.is_active
      });
      addToast('Success', `User status changed successfully`, 'success');
      fetchUsers();
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to toggle user status', 'error');
    }
  };

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader"></div>
        <p>Loading users directory...</p>
      </div>
    );
  }

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem' }}>Corporate Directory</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Administer system access credentials, configure roles, and monitor users.
          </p>
        </div>
        <button className="btn-premium" onClick={openCreateModal}>
          <UserPlus size={18} />
          <span>Provision User</span>
        </button>
      </div>

      {/* Users table */}
      <div className="card-premium" style={{ gap: '1.25rem' }}>
        <div className="table-wrapper">
          <table className="table-custom">
            <thead>
              <tr>
                <th>System User</th>
                <th>Email Address</th>
                <th>Role Rank</th>
                <th>Account Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                      <span style={{ fontWeight: 600 }}>{item.full_name}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>@{item.username}</span>
                    </div>
                  </td>
                  <td>{item.email}</td>
                  <td>
                    <span className="badge-role" style={{
                      background: item.role === 'Admin' ? 'rgba(99, 102, 241, 0.15)' : 
                                  item.role === 'Manager' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                      color: item.role === 'Admin' ? 'var(--primary)' : 
                             item.role === 'Manager' ? 'var(--warning)' : 'var(--success)'
                    }}>
                      {item.role}
                    </span>
                  </td>
                  <td>
                    <div 
                      onClick={() => handleToggleActive(item)}
                      style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', cursor: 'pointer', color: item.is_active ? 'var(--success)' : 'var(--danger)' }}
                      title="Click to toggle status"
                    >
                      {item.is_active ? (
                        <>
                          <ToggleRight size={24} />
                          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Active</span>
                        </>
                      ) : (
                        <>
                          <ToggleLeft size={24} />
                          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Inactive</span>
                        </>
                      )}
                    </div>
                  </td>
                  <td>
                    <button 
                      className="btn-action-icon" 
                      style={{ width: '32px', height: '32px' }} 
                      onClick={() => openEditModal(item)}
                      title="Edit User Profile"
                    >
                      <Edit size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Save User Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editMode ? 'Edit User Credentials' : 'Provision New System User'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSaveUser} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              
              {!editMode && (
                <div className="form-group">
                  <label>Login Username</label>
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="e.g. john_doe" 
                    value={username} 
                    onChange={(e) => setUsername(e.target.value)} 
                    required 
                  />
                </div>
              )}

              <div className="form-group">
                <label>Full Display Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. John Doe" 
                  value={fullName} 
                  onChange={(e) => setFullName(e.target.value)} 
                  required 
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input 
                  type="email" 
                  className="form-control" 
                  placeholder="e.g. john@company.com" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)} 
                  required 
                />
              </div>

              <div className="form-group">
                <label>System Role Rank</label>
                <select 
                  className="form-control" 
                  value={role} 
                  onChange={(e: any) => setRole(e.target.value)}
                >
                  <option value="Employee">Employee (Update tasks & add expenses)</option>
                  <option value="Manager">Manager (Assign tasks & approve expenses)</option>
                  <option value="Admin">Admin (Full directory & system controls)</option>
                </select>
              </div>

              <div className="form-group">
                <label>{editMode ? 'Reset Password (optional)' : 'Password'}</label>
                <input 
                  type="password" 
                  className="form-control" 
                  placeholder={editMode ? "Leave blank to keep current" : "••••••••"}
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  required={!editMode} 
                />
              </div>

              {editMode && (
                <div className="form-group" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.75rem' }}>
                  <label>Account Enabled:</label>
                  <input 
                    type="checkbox" 
                    checked={isActive} 
                    onChange={(e) => setIsActive(e.target.checked)} 
                    style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-premium">
                  {editMode ? 'Update Account' : 'Provision Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Users;
