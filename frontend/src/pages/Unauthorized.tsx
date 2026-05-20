import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

const Unauthorized: React.FC = () => {
  return (
    <div className="loader-container" style={{ textAlign: 'center', gap: '1.5rem' }}>
      <div style={{ color: 'var(--danger)', display: 'flex', justifyContent: 'center' }}>
        <ShieldAlert size={64} />
      </div>
      <div>
        <h1 style={{ fontSize: '2rem', color: 'var(--danger)' }}>Access Prohibited</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
          You do not have the authorization credentials required to access this node.
        </p>
      </div>
      <Link to="/dashboard" className="btn-premium" style={{ textDecoration: 'none' }}>
        Return to Safety
      </Link>
    </div>
  );
};

export default Unauthorized;
