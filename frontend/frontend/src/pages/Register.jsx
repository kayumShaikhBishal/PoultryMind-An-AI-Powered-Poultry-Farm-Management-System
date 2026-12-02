import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Warehouse, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/AuthShell';
import { Alert } from '../components/ui';
import { errMsg } from '../utils/format';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const [form, setForm] = useState({ full_name: '', farm_name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!EMAIL_RE.test(form.email.trim())) return setError('Enter a valid email address.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    setBusy(true);
    try {
      await register({ ...form, email: form.email.trim() });
      navigate('/');
    } catch (err) { setError(errMsg(err, 'Registration failed.')); }
    setBusy(false);
  };

  return (
    <AuthShell title="Set up your farm in a minute."
      subtitle="Create an account, add your flock, and start tracking eggs, feed, costs and biosecurity from day one.">
      <form className="auth-card" onSubmit={handleSubmit} aria-label="Register form" noValidate>
        <h2>Create your farm account</h2>
        <p className="lead">It is free to start. You can add your records right after.</p>
        <Alert type="error">{error}</Alert>
        <div className="field"><label htmlFor="reg-name">Full name</label>
          <div className="input-wrap"><User size={17} className="lead-icon" />
            <input id="reg-name" className="input" placeholder="e.g. Abdul Kayum" value={form.full_name} onChange={set('full_name')} required maxLength={100} /></div></div>
        <div className="field"><label htmlFor="reg-farm">Farm name</label>
          <div className="input-wrap"><Warehouse size={17} className="lead-icon" />
            <input id="reg-farm" className="input" placeholder="e.g. Green Valley Poultry" value={form.farm_name} onChange={set('farm_name')} required maxLength={120} /></div></div>
        <div className="field"><label htmlFor="reg-email">Email</label>
          <div className="input-wrap"><Mail size={17} className="lead-icon" />
            <input id="reg-email" className="input" type="email" placeholder="you@farm.com" value={form.email} onChange={set('email')} required /></div></div>
        <div className="field"><label htmlFor="reg-pass">Password (min 6 characters)</label>
          <div className="input-wrap"><Lock size={17} className="lead-icon" />
            <input id="reg-pass" className="input" type={show ? 'text' : 'password'} placeholder="At least 6 characters" value={form.password} onChange={set('password')} required />
            <button type="button" className="reveal" aria-label={show ? 'Hide characters' : 'Show characters'} onClick={() => setShow((s) => !s)}>{show ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></div>
        <button className="btn btn-block" type="submit" disabled={busy}>{busy ? 'Creating account...' : 'Create account'}</button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </AuthShell>
  );
}
