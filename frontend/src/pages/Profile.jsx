import React, { useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { Alert, PageHeader } from '../components/ui';
import { errMsg } from '../utils/format';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ full_name: user.full_name, farm_name: user.farm_name });
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [pwMsg, setPwMsg] = useState({ type: '', text: '' });

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', form);
      updateUser(data.user, data.token);
      setMsg({ type: 'success', text: 'Profile updated.' });
    } catch (err) { setMsg({ type: 'error', text: errMsg(err) }); }
  };
  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.new_password !== pw.confirm) return setPwMsg({ type: 'error', text: 'New password and confirmation do not match.' });
    try {
      await api.put('/auth/password', { current_password: pw.current_password, new_password: pw.new_password });
      setPw({ current_password: '', new_password: '', confirm: '' });
      setPwMsg({ type: 'success', text: 'Password changed.' });
    } catch (err) { setPwMsg({ type: 'error', text: errMsg(err) }); }
  };

  return (
    <>
      <PageHeader title="My Profile" subtitle="Update your account details and password." />
      <div className="grid-2">
        <form className="card" onSubmit={saveProfile} aria-label="Profile form">
          <div className="card-title">Account details</div>
          <Alert type={msg.type || 'error'}>{msg.text}</Alert>
          <div className="field"><label htmlFor="pf-email">Email</label><input id="pf-email" className="input" value={user.email} disabled /></div>
          <div className="field"><label htmlFor="pf-name">Full name</label><input id="pf-name" className="input" required maxLength={100} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></div>
          <div className="field"><label htmlFor="pf-farm">Farm name</label><input id="pf-farm" className="input" required maxLength={120} value={form.farm_name} onChange={(e) => setForm({ ...form, farm_name: e.target.value })} /></div>
          <button className="btn" type="submit">Save profile</button>
        </form>
        <form className="card" onSubmit={savePassword} aria-label="Password form">
          <div className="card-title">Change password</div>
          <Alert type={pwMsg.type || 'error'}>{pwMsg.text}</Alert>
          <div className="field"><label htmlFor="pw-cur">Current password</label><input id="pw-cur" className="input" type="password" required value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} /></div>
          <div className="field"><label htmlFor="pw-new">New password (min 6 characters)</label><input id="pw-new" className="input" type="password" required minLength={6} value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} /></div>
          <div className="field"><label htmlFor="pw-con">Confirm new password</label><input id="pw-con" className="input" type="password" required value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></div>
          <button className="btn" type="submit">Change password</button>
        </form>
      </div>
    </>
  );
}
