// frontend/src/pages/Register.jsx
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const [form, setForm] = useState({ full_name: '', farm_name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="auth-wrap">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2 style={{ color: '#15803d', marginBottom: '0.4rem' }}>Create Farm Account</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1.2rem' }}>Register your poultry operation on PoultryMind</p>
        {error && <div className="badge badge-red" style={{ display: 'block', marginBottom: '1rem', padding: '0.5rem' }}>{error}</div>}
        <div style={{ marginBottom: '0.75rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Full Name</label>
          <input className="input" required onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        </div>
        <div style={{ marginBottom: '0.75rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Farm Name</label>
          <input className="input" required onChange={(e) => setForm({ ...form, farm_name: e.target.value })} />
        </div>
        <div style={{ marginBottom: '0.75rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Email</label>
          <input className="input" type="email" required onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div style={{ marginBottom: '1.2rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>Password (min 6 chars)</label>
          <input className="input" type="password" required minLength={6} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button className="btn" style={{ width: '100%', justifyContent: 'center' }} type="submit">Register</button>
        <p style={{ marginTop: '1rem', fontSize: '0.84rem', textAlign: 'center' }}>
          Already registered? <Link to="/login" style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>Sign In</Link>
        </p>
      </form>
    </div>
  );
}