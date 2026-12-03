import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function DemoLoginBar({ onNotify }) {
  const { user, quickLogin, logout } = useAuth();

  const handleQuick = async (role) => {
    try {
      const u = await quickLogin(role);
      if (onNotify) onNotify(`Switched to demo ${role}: ${u.name}`, 'success');
    } catch (err) {
      if (onNotify) onNotify(err.message, 'error');
    }
  };

  return (
    <div className="demo-bar">
      <div className="demo-bar-left">
        <span className="demo-bar-badge">ICT 6112 Final Exam Demo</span>
        <span className="demo-bar-label">Quick Role Switcher:</span>
      </div>

      <div className="demo-bar-buttons">
        <button
          className="demo-btn"
          onClick={() => handleQuick('buyer')}
          style={{ background: user?.role === 'buyer' ? 'rgba(255,255,255,0.3)' : undefined }}
        >
          Buyer (Brenda)
        </button>
        <button
          className="demo-btn"
          onClick={() => handleQuick('seller')}
          style={{ background: user?.role === 'seller' ? 'rgba(255,255,255,0.3)' : undefined }}
        >
          Seller (Grace Tech)
        </button>
        <button
          className="demo-btn"
          onClick={() => handleQuick('admin')}
          style={{ background: user?.role === 'admin' ? 'rgba(255,255,255,0.3)' : undefined }}
        >
          Admin (Site Admin)
        </button>

        {user && (
          <button
            className="demo-btn"
            style={{ opacity: 0.8 }}
            onClick={() => {
              logout();
              if (onNotify) onNotify('Logged out', 'info');
            }}
          >
            Clear Session
          </button>
        )}
      </div>
    </div>
  );
}
