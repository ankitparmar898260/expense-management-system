import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Briefcase, Plus, Calendar, Edit, Trash2 } from 'lucide-react';

interface Project {
  id: number;
  name: string;
  description: string;
  budget: number;
  actual_spent: number;
  start_date: string;
  end_date: string;
  status: 'Active' | 'On_Hold' | 'Completed';
}

const Projects: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedProjId, setSelectedProjId] = useState<number | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<'Active' | 'On_Hold' | 'Completed'>('Active');

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      console.error(err);
      addToast('Error', 'Could not retrieve project list', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openCreateModal = () => {
    setEditMode(false);
    setSelectedProjId(null);
    setName('');
    setDescription('');
    setBudget('');
    setStartDate('');
    setEndDate('');
    setStatus('Active');
    setShowModal(true);
  };

  const openEditModal = (proj: Project) => {
    setEditMode(true);
    setSelectedProjId(proj.id);
    setName(proj.name);
    setDescription(proj.description || '');
    setBudget(proj.budget.toString());
    setStartDate(proj.start_date);
    setEndDate(proj.end_date);
    setStatus(proj.status);
    setShowModal(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name,
        description,
        budget: parseFloat(budget),
        start_date: startDate,
        end_date: endDate,
        status,
      };

      if (editMode && selectedProjId) {
        await api.put(`/projects/${selectedProjId}`, payload);
        addToast('Success', 'Project updated successfully', 'success');
      } else {
        await api.post('/projects', payload);
        addToast('Success', 'Project created successfully', 'success');
      }
      
      setShowModal(false);
      fetchProjects();
    } catch (err: any) {
      console.error(err);
      addToast(
        'Project Save Failed', 
        err.response?.data?.detail || 'An error occurred while saving the project.', 
        'error'
      );
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this project? This will also cascade delete all tasks and expenses associated with it.')) {
      return;
    }
    try {
      await api.delete(`/projects/${id}`);
      addToast('Success', 'Project deleted successfully', 'success');
      fetchProjects();
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to delete project', 'error');
    }
  };

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader"></div>
        <p>Loading projects database...</p>
      </div>
    );
  }

  const isAdmin = user?.role === 'Admin';

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem' }}>Corporate Projects</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Monitor allocations, timelines, and fiscal spent metrics.
          </p>
        </div>
        {isAdmin && (
          <button className="btn-premium" onClick={openCreateModal}>
            <Plus size={18} />
            <span>Create Project</span>
          </button>
        )}
      </div>

      {/* Projects Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '1.5rem' }}>
        {projects.length === 0 ? (
          <div className="card-premium" style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-muted)', padding: '3rem' }}>
            No projects found.
          </div>
        ) : (
          projects.map((proj) => {
            const spentPercent = proj.budget > 0 ? Math.round((proj.actual_spent / proj.budget) * 100) : 0;
            return (
              <div key={proj.id} className="card-premium" style={{ gap: '1.25rem', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Briefcase size={20} className="brand-icon" />
                      <h3 style={{ fontSize: '1.2rem' }}>{proj.name}</h3>
                    </div>
                    <span className={`badge-status ${
                      proj.status === 'Active' ? 'status-approved' : 
                      proj.status === 'On_Hold' ? 'status-pending' : 'status-rejected'
                    }`}>
                      {proj.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.75rem', lineHeight: '1.4' }}>
                    {proj.description || 'No description provided.'}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                  {/* Budget bar */}
                  <div className="budget-bar-wrapper">
                    <div className="budget-bar-info" style={{ fontSize: '0.75rem' }}>
                      <span>Spent: ${Number(proj.actual_spent).toFixed(2)}</span>
                      <span>Budget: ${Number(proj.budget).toLocaleString()}</span>
                    </div>
                    <div className="budget-bar-bg" style={{ height: '6px' }}>
                      <div 
                        className={`budget-bar-fill ${spentPercent > 100 ? 'budget-warning' : ''}`}
                        style={{ width: `${Math.min(100, spentPercent)}%` }}
                      ></div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                      <span>Usage percentage</span>
                      <span style={{ color: spentPercent > 100 ? 'var(--danger)' : 'var(--text-secondary)' }}>
                        {spentPercent}%
                      </span>
                    </div>
                  </div>

                  {/* Dates details */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Calendar size={14} />
                      <span>Start: {proj.start_date}</span>
                    </div>
                    <span>End: {proj.end_date}</span>
                  </div>
                </div>

                {/* Admin controls */}
                {isAdmin && (
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem', borderTop: '1px solid var(--border-light)', paddingTop: '0.75rem' }}>
                    <button 
                      className="btn-action-icon" 
                      style={{ width: '32px', height: '32px' }} 
                      onClick={() => openEditModal(proj)}
                      title="Edit Project"
                    >
                      <Edit size={14} />
                    </button>
                    <button 
                      className="btn-action-icon" 
                      style={{ width: '32px', height: '32px', color: 'var(--danger)' }} 
                      onClick={() => handleDeleteProject(proj.id)}
                      title="Delete Project"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Save Project Modal */}
      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editMode ? 'Edit Project Details' : 'Initialize New Project'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleSaveProject} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label>Project Name</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="e.g. Project Apollo" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required 
                />
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea 
                  className="form-control" 
                  placeholder="Summarize project target..." 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                />
              </div>

              <div className="form-group">
                <label>Financial Budget ($)</label>
                <input 
                  type="number" 
                  step="0.01" 
                  min="0.01" 
                  className="form-control" 
                  placeholder="e.g. 50000" 
                  value={budget} 
                  onChange={(e) => setBudget(e.target.value)} 
                  required 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Start Date</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={startDate} 
                    onChange={(e) => setStartDate(e.target.value)} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label>End Date</label>
                  <input 
                    type="date" 
                    className="form-control" 
                    value={endDate} 
                    onChange={(e) => setEndDate(e.target.value)} 
                    required 
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Status</label>
                <select 
                  className="form-control" 
                  value={status} 
                  onChange={(e: any) => setStatus(e.target.value)}
                >
                  <option value="Active">Active</option>
                  <option value="On_Hold">On Hold</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-premium">
                  {editMode ? 'Update Project' : 'Launch Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Projects;
