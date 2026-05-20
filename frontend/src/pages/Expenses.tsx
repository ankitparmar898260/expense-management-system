import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { 
  Plus, 
  Eye, 
  AlertTriangle
} from 'lucide-react';

interface Expense {
  id: number;
  project_id: number;
  project_name: string;
  employee_id: number;
  employee_name: string;
  amount: number;
  category: string;
  description: string;
  receipt_path: string | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  comment: string | null;
  date_created: string;
  resolved_by_id: number | null;
  resolved_by_name: string | null;
}

interface Project {
  id: number;
  name: string;
  budget: number;
  actual_spent: number;
}

const Expenses: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  // Form State - File Expense
  const [projectId, setProjectId] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Travel');
  const [description, setDescription] = useState('');
  const [receipt, setReceipt] = useState<File | null>(null);

  // Form State - Resolve Expense
  const [resolutionStatus, setResolutionStatus] = useState<'Approved' | 'Rejected'>('Approved');
  const [resolutionComment, setResolutionComment] = useState('');

  // Active Warning state when filing
  const [budgetWarning, setBudgetWarning] = useState<string | null>(null);

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/expenses');
      setExpenses(res.data);
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to retrieve expense claims', 'error');
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchExpenses(), fetchProjects()]);
      setLoading(false);
    };
    init();
  }, []);

  // Budget validation warning on amount or project change
  useEffect(() => {
    if (projectId && amount) {
      const selectedProj = projects.find(p => p.id === parseInt(projectId));
      const enteredAmount = parseFloat(amount);
      
      if (selectedProj && !isNaN(enteredAmount)) {
        const remaining = selectedProj.budget - selectedProj.actual_spent;
        if (enteredAmount > remaining) {
          setBudgetWarning(
            `Warning: This expense of $${enteredAmount.toFixed(2)} exceeds the remaining project budget of $${remaining.toFixed(2)} (Total Budget: $${selectedProj.budget.toLocaleString()}).`
          );
        } else {
          setBudgetWarning(null);
        }
      } else {
        setBudgetWarning(null);
      }
    } else {
      setBudgetWarning(null);
    }
  }, [projectId, amount, projects]);

  const openCreateModal = () => {
    setProjectId(projects[0]?.id.toString() || '');
    setAmount('');
    setCategory('Travel');
    setDescription('');
    setReceipt(null);
    setBudgetWarning(null);
    setShowCreateModal(true);
  };

  const openResolveModal = (exp: Expense) => {
    setSelectedExpense(exp);
    setResolutionStatus('Approved');
    setResolutionComment('');
    setShowResolveModal(true);
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('project_id', projectId);
      formData.append('amount', amount);
      formData.append('category', category);
      formData.append('description', description);
      if (receipt) {
        formData.append('receipt', receipt);
      }

      await api.post('/expenses', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      addToast('Success', 'Expense claim submitted for review', 'success');
      setShowCreateModal(false);
      
      // Refresh
      await Promise.all([fetchExpenses(), fetchProjects()]);
    } catch (err: any) {
      console.error(err);
      addToast('Submission Failed', err.response?.data?.detail || 'Verify details and try again.', 'error');
    }
  };

  const handleResolveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExpense) return;
    
    try {
      await api.put(`/expenses/${selectedExpense.id}/status`, {
        status: resolutionStatus,
        comment: resolutionComment
      });

      addToast('Success', `Expense claim has been ${resolutionStatus.toLowerCase()}`, 'success');
      setShowResolveModal(false);
      
      // Refresh
      await Promise.all([fetchExpenses(), fetchProjects()]);
    } catch (err) {
      console.error(err);
      addToast('Error', 'Failed to resolve expense claim', 'error');
    }
  };

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader"></div>
        <p>Loading expenses ledger...</p>
      </div>
    );
  }

  const isManager = user?.role === 'Admin' || user?.role === 'Manager';
  const isEmployee = user?.role === 'Employee';

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem' }}>Expense Ledger</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Track business claims, upload receipts, and manage approvals.
          </p>
        </div>
        {isEmployee && (
          <button className="btn-premium" onClick={openCreateModal}>
            <Plus size={18} />
            <span>File Expense</span>
          </button>
        )}
      </div>

      {/* Expenses Table */}
      <div className="card-premium" style={{ gap: '1.25rem' }}>
        {expenses.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No expense filings found.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Project Name</th>
                  <th>Details</th>
                  <th>Receipt</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{exp.employee_name}</div>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        Filed: {new Date(exp.date_created).toLocaleDateString()}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{exp.project_name}</td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                        <span className="badge-role" style={{ alignSelf: 'flex-start', background: 'rgba(148, 163, 184, 0.1)', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                          {exp.category}
                        </span>
                        <span style={{ fontSize: '0.85rem' }}>{exp.description}</span>
                        {exp.comment && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                            Comment: {exp.comment} (by {exp.resolved_by_name || 'System'})
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      {exp.receipt_path ? (
                        <a 
                          href={`http://localhost:8000/api/uploads/${exp.receipt_path}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="btn-action-icon"
                          style={{ width: '32px', height: '32px' }}
                          title="View Receipt"
                        >
                          <Eye size={14} />
                        </a>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>No bill</span>
                      )}
                    </td>
                    <td style={{ fontWeight: 700, fontSize: '0.95rem' }}>${Number(exp.amount).toFixed(2)}</td>
                    <td>
                      <span className={`badge-status status-${exp.status.toLowerCase()}`}>
                        {exp.status}
                      </span>
                    </td>
                    <td>
                      {isManager && exp.status === 'Pending' && (
                        <button 
                          className="btn-premium" 
                          style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                          onClick={() => openResolveModal(exp)}
                        >
                          Resolve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* File Expense Modal */}
      {showCreateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>File New Expense Claim</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleCreateExpense} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div className="form-group">
                <label>Associated Project</label>
                <select className="form-control" value={projectId} onChange={(e) => setProjectId(e.target.value)} required>
                  {projects.filter(p => p.actual_spent !== undefined).map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Claim Amount ($)</label>
                  <input 
                    type="number" 
                    step="0.01" 
                    min="0.01" 
                    className="form-control" 
                    placeholder="e.g. 125.50" 
                    value={amount} 
                    onChange={(e) => setAmount(e.target.value)} 
                    required 
                  />
                </div>
                <div className="form-group">
                  <label>Category</label>
                  <select className="form-control" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="Travel">Travel</option>
                    <option value="Meals">Meals</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Software">Software</option>
                    <option value="Office Supplies">Office Supplies</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Active Budget Alert */}
              {budgetWarning && (
                <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--warning-bg)', border: '1px solid rgba(245, 158, 11, 0.2)', color: 'var(--warning)', padding: '0.75rem 1rem', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 500, lineHeight: '1.4' }}>
                  <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                  <div>{budgetWarning}</div>
                </div>
              )}

              <div className="form-group">
                <label>Description</label>
                <textarea 
                  className="form-control" 
                  placeholder="Detail expense usage (e.g. Flight to conference in Paris)" 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  value={description} 
                  onChange={(e) => setDescription(e.target.value)} 
                  required
                />
              </div>

              <div className="form-group">
                <label>Upload Bill / Receipt (Image or PDF)</label>
                <input 
                  type="file" 
                  className="form-control" 
                  accept="image/*,application/pdf"
                  onChange={(e) => setReceipt(e.target.files ? e.target.files[0] : null)} 
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowCreateModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-premium">
                  Submit Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Expense Modal */}
      {showResolveModal && selectedExpense && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>Resolve Expense Claim</h3>
              <button className="modal-close" onClick={() => setShowResolveModal(false)}>&times;</button>
            </div>
            
            <form onSubmit={handleResolveExpense} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ background: 'rgba(148, 163, 184, 0.05)', padding: '1rem', borderRadius: '10px', fontSize: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                <div><strong>Employee:</strong> {selectedExpense.employee_name}</div>
                <div><strong>Project:</strong> {selectedExpense.project_name}</div>
                <div><strong>Amount:</strong> ${Number(selectedExpense.amount).toFixed(2)}</div>
                <div><strong>Description:</strong> {selectedExpense.description}</div>
              </div>

              <div className="form-group">
                <label>Decision</label>
                <select 
                  className="form-control" 
                  value={resolutionStatus} 
                  onChange={(e: any) => setResolutionStatus(e.target.value)}
                >
                  <option value="Approved">Approve</option>
                  <option value="Rejected">Reject</option>
                </select>
              </div>

              <div className="form-group">
                <label>Review Comment / Reason</label>
                <textarea 
                  className="form-control" 
                  placeholder="Provide approval comment or rejection explanation..." 
                  style={{ minHeight: '80px', resize: 'vertical' }}
                  value={resolutionComment} 
                  onChange={(e) => setResolutionComment(e.target.value)} 
                  required={resolutionStatus === 'Rejected'} // Comment required if rejected
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowResolveModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-premium" style={{ background: resolutionStatus === 'Approved' ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', boxShadow: 'none' }}>
                  Submit Resolution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;
