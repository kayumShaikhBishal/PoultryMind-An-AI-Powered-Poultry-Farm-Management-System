// frontend/src/pages/Login.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sprout } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('demo@poultrymind.edu');
  const [password, setPassword] = useState('Demo@1234');
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem', color: '#15803d' }}>
          <Sprout size={28} />
          <h2>PoultryMind</h2>
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.25rem' }}>
          AI-Powered Poultry Farm Management System
        </p>
        {error && <div className="badge badge-red" style={{ display: 'block', marginBottom: '1rem', padding: '0.5rem' }}>{error}</div>}
        <div style={{ marginBottom: '0.85rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Email Address</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="btn" style={{ width: '100%', justifyContent: 'center' }} type="submit">Sign In</button>
        <p style={{ marginTop: '1rem', fontSize: '0.84rem', textAlign: 'center' }}>
          New farm account? <Link to="/register" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>Register here</Link>
        </p>
      </form>
    </div>
  );
}