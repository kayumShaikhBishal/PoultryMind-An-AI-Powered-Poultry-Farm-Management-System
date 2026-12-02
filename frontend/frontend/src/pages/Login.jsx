import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { Alert } from '../components/ui';
import { errMsg } from '../utils/format';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await login(email.trim(), password);
      navigate('/');
    } catch (err) { setError(errMsg(err, 'Login failed.')); }
    setBusy(false);
  };

  return (
    <AuthShell title="Every egg counted. Every risk spotted."
      subtitle="PoultryMind keeps your flock records in one place, forecasts egg production and warns you early when something looks off.">
      <form className="auth-card" onSubmit={handleSubmit} aria-label="Sign in form">
        <h2>Welcome back</h2>
        <p className="lead">Sign in to see how your farm is doing today.</p>
        <Alert type="error">{error}</Alert>
        <div className="field"><label htmlFor="login-email">Email address</label>
          <div className="input-wrap"><Mail size={17} className="lead-icon" />
            <input id="login-email" className="input" type="email" autoComplete="username" placeholder="you@farm.com" value={email} onChange={(e) => setEmail(e.target.value)} required /></div></div>
        <div className="field"><label htmlFor="login-password">Password</label>
          <div className="input-wrap"><Lock size={17} className="lead-icon" />
            <input id="login-password" className="input" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" className="reveal" aria-label={show ? 'Hide characters' : 'Show characters'} onClick={() => setShow((s) => !s)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
        <button className="btn btn-block" type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <div className="demo-box">
          <span>Just looking around? Try the demo farm.</span>
          <button type="button" className="btn btn-sm btn-yolk" onClick={() => { setEmail('demo@poultrymind.edu'); setPassword('Demo@1234'); }}>Fill demo login</button>
        </div>
        <p className="auth-switch">New to PoultryMind? <Link to="/register">Create a farm account</Link></p>
      </form>
    </AuthShell>
  );
}
