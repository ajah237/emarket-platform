import React, { useState, useEffect } from 'react';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ isOpen, onClose, onNotify }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [role, setRole] = useState('buyer'); // 'buyer' | 'seller'
  const { login, register } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      setPassword('');
    }
  }, [isOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === 'login') {
        await login(normalizedEmail, password);
        if (onNotify) onNotify('Welcome back!', 'success');
        onClose();
      } else {
        await register({
          name: name.trim(),
          email: normalizedEmail,
          password,
          role,
          storeName: role === 'seller' ? storeName.trim() : undefined,
          storeDescription: role === 'seller' ? storeDescription.trim() : undefined,
          phone: phone.trim() || undefined,
        });
        if (onNotify) onNotify('Account registered successfully!', 'success');
        onClose();
      }
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={mode === 'login' ? 'Sign In' : 'Create Account'}>
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', marginBottom: '1.25rem' }}>
        <button
          type="button"
          onClick={() => { setMode('login'); setError(''); }}
          style={{
            flex: 1,
            padding: '0.625rem',
            background: 'none',
            border: 'none',
            borderBottom: mode === 'login' ? '2px solid var(--primary)' : '2px solid transparent',
            fontWeight: 700,
            color: mode === 'login' ? 'var(--primary)' : 'var(--text-muted)',
            cursor: 'pointer',
          }}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => { setMode('register'); setError(''); }}
          style={{
            flex: 1,
            padding: '0.625rem',
            background: 'none',
            border: 'none',
            borderBottom: mode === 'register' ? '2px solid var(--primary)' : '2px solid transparent',
            fontWeight: 700,
            color: mode === 'register' ? 'var(--primary)' : 'var(--text-muted)',
            cursor: 'pointer',
          }}
        >
          Register
        </button>
      </div>

      {error && (
        <div style={{ background: 'var(--danger-light)', color: 'var(--danger)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.875rem' }}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {mode === 'register' && (
          <>
            <div className="form-group">
              <label className="form-label">I want to:</label>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="role"
                    value="buyer"
                    checked={role === 'buyer'}
                    onChange={() => setRole('buyer')}
                  />
                  Buy products
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.875rem', cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="role"
                    value="seller"
                    checked={role === 'seller'}
                    onChange={() => setRole('seller')}
                  />
                  Sell products (Seller account)
                </label>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-input"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
              />
            </div>

            {role === 'seller' && (
              <>
                <div className="form-group">
                  <label className="form-label">Store / Business Name *</label>
                  <input
                    className="form-input"
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Apex Electronics"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Store Description</label>
                  <textarea
                    className="form-textarea"
                    value={storeDescription}
                    onChange={(e) => setStoreDescription(e.target.value)}
                    placeholder="Brief description of your store and products..."
                  />
                </div>
              </>
            )}
          </>
        )}

        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            className="form-input"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            className="form-input"
            type="password"
            required
            minLength={mode === 'register' ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={mode === 'register' ? 'Min 8 characters (letters + numbers)' : 'Enter your password'}
          />
          {mode === 'register' && (
            <p className="form-help">Must be at least 8 characters and contain at least one letter and one number.</p>
          )}
        </div>

        {mode === 'register' && (
          <div className="form-group">
            <label className="form-label">Phone Number (optional)</label>
            <input
              className="form-input"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+237 600 000 000"
            />
          </div>
        )}

        <button className="btn btn-primary btn-lg" style={{ width: '100%', marginTop: '0.5rem' }} disabled={submitting}>
          {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>
      </form>
    </Modal>
  );
}
