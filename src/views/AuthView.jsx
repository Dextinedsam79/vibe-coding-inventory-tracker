import React, { useState } from 'react';
import { useAuth } from '../context/authContext';

export default function AuthView() {
  const { login, signup, resetPassword, error, setError } = useAuth();
  const [mode, setMode] = useState('login'); // login, register, reset
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Manager');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email || (mode !== 'reset' && !password)) {
      setError('Please fill in all required fields.');
      return;
    }

    if (mode === 'login') {
      login(email, password);
    } else if (mode === 'register') {
      if (!name) {
        setError('Please provide your name.');
        return;
      }
      signup(name, email, password, role);
    } else if (mode === 'reset') {
      resetPassword(email);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="logo-container" style={{ justifyContent: 'center' }}>
            <div className="logo-icon">SP</div>
            <div className="logo-text" style={{ color: 'var(--primary)' }}>StockPilot</div>
          </div>
          <p className="auth-subtitle">AI-Assisted Inventory Cockpit</p>
        </div>

        <h2 className="auth-title" style={{ textAlign: 'center' }}>
          {mode === 'login' && 'Sign In'}
          {mode === 'register' && 'Register Manager Account'}
          {mode === 'reset' && 'Reset Password'}
        </h2>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="Samuel Okeke"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="manager@stockpilot.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {mode !== 'reset' && (
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          )}

          {mode === 'register' && (
            <div className="form-group">
              <label className="form-label">Role</label>
              <select
                className="form-input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="Manager">Manager</option>
                <option value="Store Operations Manager">Store Operations Manager</option>
              </select>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 'var(--space-sm)' }}>
            {mode === 'login' && 'Sign In'}
            {mode === 'register' && 'Create Account'}
            {mode === 'reset' && 'Send Reset Instructions'}
          </button>
        </form>

        <div className="auth-footer">
          {mode === 'login' && (
            <>
              <span className="auth-link" onClick={() => { setMode('reset'); setError(''); }}>Forgot Password?</span>
              <br />
              Don't have an account? <span className="auth-link" onClick={() => { setMode('register'); setError(''); }}>Register here</span>
            </>
          )}
          {mode === 'register' && (
            <>
              Already have an account? <span className="auth-link" onClick={() => { setMode('login'); setError(''); }}>Sign In</span>
            </>
          )}
          {mode === 'reset' && (
            <>
              Back to <span className="auth-link" onClick={() => { setMode('login'); setError(''); }}>Sign In</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
