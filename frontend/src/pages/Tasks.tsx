import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Plus, Calendar, User, Edit, Trash2 } from 'lucide-react';

interface Task {
  id: number;
  project_id: number;
  project_name: string;
  assigned_to_id: number;
  assigned_to_name: string;
  title: string;
  description: string;
  status: 'Todo' | 'In_Progress' | 'Done';
  due_date: string;
}

interface Project {
  id: number;
  name: string;
}

interface Employee {
  id: number;
  full_name: string;
  role: string;
}

const Tasks: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals & edits
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  // Form State
  const [projectId, setProjectId] = useState('');
  const [assignedToId, setAssignedToId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'Todo' | 'In_Progress' | 'Done'>('Todo');
  const [dueDate, setDueDate] = useState('');

  // Filters State
  const [filterProject, setFilterProject] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');

  const fetchTasks = async () => {
    try {
      let queryUrl = '/tasks';
      const params = new URLSearchParams();
      if (filterProject) params.append('project_id', filterProject);
      if (filterEmployee) params.append('assigned_to_id', filterEmployee);
      
      const queryStr = params.toString();
      if (queryStr) queryUrl += `?${queryStr}`;
      
      const res = await api.get(queryUrl);
      setTasks(res.data);
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to retrieve tasks list', 'error');
    }
  };

  const fetchDependencies = async () => {
    if (user?.role === 'Admin' || user?.role === 'Manager') {
      try {
        const [projRes, userRes] = await Promise.all([
          api.get('/projects'),
          api.get('/users'),
        ]);
        setProjects(projRes.data);
        // Only list Employees and Managers as task targets
        setEmployees(userRes.data.filter((u: any) => u.role !== 'Admin'));
      } catch (err) {
        console.error(err);
      }
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchTasks(), fetchDependencies()]);
      setLoading(false);
    };
    init();
  }, [filterProject, filterEmployee]);

  const openCreateModal = () => {
    setEditMode(false);
    setSelectedTaskId(null);
    setProjectId(projects[0]?.id.toString() || '');
    setAssignedToId(employees[0]?.id.toString() || '');
    setTitle('');
    setDescription('');
    setStatus('Todo');
    setDueDate('');
    setShowModal(true);
  };

  const openEditModal = (task: Task) => {
    setEditMode(true);
    setSelectedTaskId(task.id);
    setProjectId(task.project_id.toString());
    setAssignedToId(task.assigned_to_id.toString());
    setTitle(task.title);
    setDescription(task.description || '');
    setStatus(task.status);
    setDueDate(task.due_date);
    setShowModal(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        project_id: parseInt(projectId),
        assigned_to_id: parseInt(assignedToId),
        title,
        description,
        status,
        due_date: dueDate,
      };

      if (editMode && selectedTaskId) {
        await api.put(`/tasks/${selectedTaskId}`, payload);
        addToast('Success', 'Task updated successfully', 'success');
      } else {
        await api.post('/tasks', payload);
        addToast('Success', 'Task assigned successfully', 'success');
      }
      
      setShowModal(false);
      fetchTasks();
    } catch (err: any) {
      console.error(err);
      addToast('Task Save Failed', err.response?.data?.detail || 'Verify entries and retry.', 'error');
    }
  };

  const handleStatusChange = async (task: Task, newStatus: Task['status']) => {
    try {
      await api.put(`/tasks/${task.id}`, {
        status: newStatus
      });
      addToast('Success', `Task status updated to ${newStatus.replace('_', ' ')}`, 'success');
      fetchTasks();
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to update task status', 'error');
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      addToast('Success', 'Task deleted successfully', 'success');
      fetchTasks();
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to delete task', 'error');
    }
  };

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader"></div>
        <p>Loading tasks checklist...</p>
      </div>
    );
  }

  const isManager = user?.role === 'Admin' || user?.role === 'Manager';

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem' }}>Task Directives</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Delegate project milestones, check timelines, and record completion.
          </p>
        </div>
        {isManager && (
          <button className="btn-premium" onClick={openCreateModal}>
            <Plus size={18} />
            <span>Assign Task</span>
          </button>
        )}
      </div>

      {/* Filters (Managers/Admins only) */}
      {isManager && (
        <div className="card-premium" style={{ flexDirection: 'row', gap: '1.5rem', padding: '1.25rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="form-group" style={{ flex: 1, minWidth: '180px' }}>
            <label style={{ fontSize: '0.75rem' }}>Filter by Project</label>
            <select className="form-control" value={filterProject} onChange={(e) => setFilterProject(e.target.value)}>
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ flex: 1, minWidth: '180px' }}>
            <label style={{ fontSize: '0.75rem' }}>Filter by Employee</label>
            <select className="form-control" value={filterEmployee} onChange={(e) => setFilterEmployee(e.target.value)}>
              <option value="">All Team Members</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.role})</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Tasks Table/List */}
      <div className="card-premium" style={{ gap: '1.25rem' }}>
        {tasks.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No tasks found matching current filters.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Project Name</th>
                  <th>Assignee</th>
                  <th>Timeline / Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{task.title}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{task.description || 'No description.'}</span>
                      </div>
                    </td>
                    <td style={{ fontWeight: 500 }}>{task.project_name}</td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem' }}>
                        <User size={14} className="text-muted" />
                        <span>{task.assigned_to_name}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        <Calendar size={14} />
                        <span>{task.due_date}</span>
                      </div>
                    </td>
                    <td>
                      {/* For Employees, show an interactive dropdown to change status. For Managers/Admins, they can also change status here. */}
                      <select 
                        className={`badge-status status-${task.status.toLowerCase()}`}
                        style={{ border: 'none', cursor: 'pointer', outline: 'none', fontStyle: 'inherit' }}
                        value={task.status}
                        onChange={(e) => handleStatusChange(task, e.target.value as Task['status'])}
                      >
                        <option value="Todo">Todo</option>
                        <option value="In_Progress">In Progress</option>
                        <option value="Done">Done</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.25rem' }}>
                        {isManager && (
                          <>
                            <button 
                              className="btn-action-icon" 
                              style={{ width: '32px', height: '32px' }} 
                              onClick={() => openEditModal(task)}
                              title="Edit Task"
                            >
                              <Edit size={12} />
                            </button>
                            <button 
                              className="btn-action-icon" 
                              style={{ width: '32px', height: '32px', color: 'var(--danger)' }} 
                              onClick={() => handleDeleteTask(task.id)}
                              title="Delete Task"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Creation / Edit Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editMode ? 'Edit Task Details' : 'Assign New Task'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSaveTask} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label>Select Project</label>
                <select className="form-control" value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Assign to Team Member</label>
                <select className="form-control" value={assignedToId} onChange={(e) => setAssignedToId(e.target.value)} required>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.role})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Task Title</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Design Dashboard Prototypes" 
                  value={title} 
                  onChange={(e) => setTitle(e.target.value)} 
                  required 
                />
              </div>

              <div className="form-group">
                <label>Task Description</label>
                <textarea 
                  className="form-control" 
                  placeholder="Detail task requirements..." 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Due Date</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={dueDate} 
                    onChange={(e) => setDueDate(e.target.value)} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select 
                    className="form-control" 
                    value={status} 
                    onChange={(e: any) => setStatus(e.target.value)}
                  >
                    <option value="Todo">Todo</option>
                    <option value="In_Progress">In Progress</option>
                    <option value="Done">Done</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-premium">
                  {editMode ? 'Update Assignment' : 'Delegate Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tasks;
