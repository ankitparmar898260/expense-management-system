import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { 
  Briefcase, 
  DollarSign, 
  CheckSquare, 
  Clock, 
  TrendingUp, 
  PieChart 
} from 'lucide-react';

interface DashboardData {
  total_projects: number;
  total_budget: number;
  total_spent: number;
  total_tasks: number;
  completed_tasks: number;
  pending_expenses_count: number;
  recent_expenses: any[];
  category_spending: any[];
  monthly_spending: any[];
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        const res = await api.get('/reports/dashboard');
        setData(res.data);
      } catch (err) {
        console.error("Error fetching dashboard statistics:", err);
        addToast("Error", "Could not fetch dashboard statistics", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardStats();
  }, []);

  if (loading) {
    return (
      <div className="loader-container">
        <div className="loader"></div>
        <p>Analyzing company records...</p>
      </div>
    );
  }

  if (!data) return <div>Failed to load data.</div>;

  const budgetUsagePercent = data.total_budget > 0 
    ? Math.round((data.total_spent / data.total_budget) * 100) 
    : 0;

  return (
    <div className="page-container">
      {/* Welcome banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ fontSize: '2rem' }}>Core Operations</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Welcome back, {user?.full_name}. Here is today's overview.
          </p>
        </div>
        <span className="badge-role" style={{ fontSize: '0.9rem', padding: '0.5rem 1rem' }}>
          Portal Mode: {user?.role}
        </span>
      </div>

      {/* Grid containing 4 stats */}
      <div className="stats-grid">
        <div className="card-premium stat-card stat-primary">
          <div className="stat-icon-wrapper">
            <Briefcase size={24} />
          </div>
          <div className="stat-info">
            <span>Managed Projects</span>
            <h2>{data.total_projects}</h2>
          </div>
        </div>

        <div className="card-premium stat-card stat-success">
          <div className="stat-icon-wrapper">
            <DollarSign size={24} />
          </div>
          <div className="stat-info">
            <span>Approved Spendings</span>
            <h2>${Number(data.total_spent).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h2>
          </div>
        </div>

        <div className="card-premium stat-card stat-warning">
          <div className="stat-icon-wrapper">
            <CheckSquare size={24} />
          </div>
          <div className="stat-info">
            <span>Task Completion</span>
            <h2>
              {data.completed_tasks}/{data.total_tasks}
            </h2>
          </div>
        </div>

        <div className="card-premium stat-card stat-danger">
          <div className="stat-icon-wrapper">
            <Clock size={24} />
          </div>
          <div className="stat-info">
            <span>Pending Expenses</span>
            <h2>{data.pending_expenses_count}</h2>
          </div>
        </div>
      </div>

      {/* Main Analysis Layout */}
      <div className="analytics-row">
        {/* Left column: Budget and Monthly Spending SVG Chart */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Budget Progress Meter */}
          <div className="card-premium" style={{ gap: '1.25rem' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <TrendingUp size={20} className="brand-icon" />
              Budget Utilization
            </h3>
            
            <div className="budget-bar-wrapper">
              <div className="budget-bar-info">
                <span>Total Budget Allocation: ${Number(data.total_budget).toLocaleString()}</span>
                <span>{budgetUsagePercent}% Spent</span>
              </div>
              <div className="budget-bar-bg">
                <div 
                  className={`budget-bar-fill ${budgetUsagePercent > 90 ? 'budget-warning' : ''}`}
                  style={{ width: `${Math.min(100, budgetUsagePercent)}%` }}
                ></div>
              </div>
              {budgetUsagePercent > 100 && (
                <div style={{ fontSize: '0.8rem', color: 'var(--danger)', fontWeight: 600, marginTop: '0.25rem' }}>
                  ⚠️ Budget threshold exceeded by ${Number(data.total_spent - data.total_budget).toLocaleString()}!
                </div>
              )}
            </div>
          </div>

          {/* Monthly Spending Trend (SVG) */}
          <div className="card-premium" style={{ gap: '1.25rem' }}>
            <h3>Monthly Expenditure Flow</h3>
            {data.monthly_spending.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                No historical records available
              </div>
            ) : (
              <div style={{ width: '100%', height: '220px', marginTop: '1rem', display: 'flex', flexDirection: 'column' }}>
                {/* SVG Line Chart */}
                <svg viewBox="0 0 500 150" width="100%" height="150" style={{ overflow: 'visible' }}>
                  <defs>
                    <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  
                  {/* Grid Lines */}
                  <line x1="0" y1="20" x2="500" y2="20" stroke="var(--border-light)" strokeDasharray="4,4" />
                  <line x1="0" y1="70" x2="500" y2="70" stroke="var(--border-light)" strokeDasharray="4,4" />
                  <line x1="0" y1="120" x2="500" y2="120" stroke="var(--border-light)" strokeDasharray="4,4" />

                  {/* Render Chart Line & Area */}
                  {(() => {
                    const maxAmt = Math.max(...data.monthly_spending.map(m => Number(m.amount)), 1000);
                    const points = data.monthly_spending.map((m, idx) => {
                      const x = (idx / Math.max(1, data.monthly_spending.length - 1)) * 480 + 10;
                      const y = 130 - (Number(m.amount) / maxAmt) * 110;
                      return { x, y, month: m.month, amount: m.amount };
                    });

                    const pathStr = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                    const areaStr = points.length > 0 
                      ? `${pathStr} L ${points[points.length - 1].x} 130 L ${points[0].x} 130 Z`
                      : '';

                    return (
                      <>
                        {points.length > 1 && (
                          <>
                            <path d={areaStr} fill="url(#chart-grad)" />
                            <path d={pathStr} fill="none" stroke="var(--primary)" strokeWidth="3" />
                          </>
                        )}
                        {points.map((p, i) => (
                          <g key={i}>
                            <circle cx={p.x} cy={p.y} r="5" fill="var(--secondary)" stroke="#fff" strokeWidth="2" />
                            <text x={p.x} y={p.y - 12} fontSize="9" textAnchor="middle" fill="var(--text-primary)" fontWeight="bold">
                              ${Number(p.amount).toFixed(0)}
                            </text>
                            <text x={p.x} y="145" fontSize="9" textAnchor="middle" fill="var(--text-secondary)">
                              {p.month}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>
            )}
          </div>

        </div>

        {/* Right column: Category breakdowns */}
        <div className="card-premium" style={{ gap: '1.5rem' }}>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <PieChart size={20} className="brand-icon" />
            Spending Breakdown
          </h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', justifyContent: 'center', height: '100%' }}>
            {data.category_spending.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                No spending data registered
              </div>
            ) : (
              data.category_spending.map((cat, idx) => {
                const total = data.total_spent > 0 ? Number(data.total_spent) : 1;
                const percentage = Math.round((Number(cat.amount) / total) * 100);
                
                // Color codes
                const colors = [
                  'linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%)',
                  'linear-gradient(90deg, #10b981 0%, #059669 100%)',
                  'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)',
                  'linear-gradient(90deg, #ef4444 0%, #dc2626 100%)',
                  'linear-gradient(90deg, #ec4899 0%, #db2777 100%)'
                ];
                const activeColor = colors[idx % colors.length];

                return (
                  <div key={cat.category} style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 500 }}>
                      <span style={{ color: 'var(--text-primary)' }}>{cat.category}</span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        ${Number(cat.amount).toFixed(2)} ({percentage}%)
                      </span>
                    </div>
                    <div className="budget-bar-bg" style={{ height: '6px' }}>
                      <div 
                        className="budget-bar-fill"
                        style={{ width: `${percentage}%`, background: activeColor }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Recent Expense table */}
      <div className="card-premium" style={{ gap: '1.25rem' }}>
        <h3>Recent Expense Filings</h3>
        {data.recent_expenses.length === 0 ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No expense records registered.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table-custom">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Project</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_expenses.map((exp) => (
                  <tr key={exp.id}>
                    <td style={{ fontWeight: 600 }}>{exp.employee_name}</td>
                    <td>{exp.project_name}</td>
                    <td>
                      <span className="badge-role" style={{ background: 'rgba(148, 163, 184, 0.1)', color: 'var(--text-secondary)' }}>
                        {exp.category}
                      </span>
                    </td>
                    <td>{exp.description}</td>
                    <td style={{ fontWeight: 700 }}>${Number(exp.amount).toFixed(2)}</td>
                    <td>
                      <span className={`badge-status status-${exp.status.toLowerCase()}`}>
                        {exp.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
