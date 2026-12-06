// frontend/src/pages/Biosecurity.jsx (Feature 4)
import React, { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Biosecurity() {
  const [data, setData] = useState({ tasks: [], visitors: [] });
  const [taskForm, setTaskForm] = useState({ task_title: '', category: 'Disinfection', due_date: new Date().toISOString().slice(0, 10) });
  const [visForm, setVisForm] = useState({ visit_date: new Date().toISOString().slice(0, 10), visitor_name: '', purpose: '', vehicle_plate: '', sanitized_entry: true });

  const load = () => api.get('/biosecurity').then((res) => setData(res.data));
  useEffect(() => { load(); }, []);

  const addTask = async (e) => {
    e.preventDefault();
    await api.post('/biosecurity/tasks', taskForm);
    setTaskForm({ ...taskForm, task_title: '' });
    load();
  };

  const completeTask = async (id) => {
    await api.patch(`/biosecurity/tasks/${id}/complete`);
    load();
  };

  const addVisitor = async (e) => {
    e.preventDefault();
    await api.post('/biosecurity/visitors', visForm);
    setVisForm({ ...visForm, visitor_name: '', purpose: '', vehicle_plate: '' });
    load();
  };

  const completedCount = data.tasks.filter((t) => t.status === 'Completed').length;
  const complianceRate = data.tasks.length ? Math.round((completedCount / data.tasks.length) * 100) : 100;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>Farm Biosecurity Compliance Tracker</h2>
        <span className="badge badge-green" style={{ fontSize: '0.9rem', padding: '0.45rem 0.9rem' }}>
          Compliance Score: {complianceRate}% ({completedCount}/{data.tasks.length} Tasks)
        </span>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Schedule Biosecurity Protocol</div>
          <form onSubmit={addTask} className="form-grid">
            <input className="input" placeholder="Protocol / Task Description" value={taskForm.task_title} onChange={(e) => setTaskForm({ ...taskForm, task_title: e.target.value })} required />
            <select value={taskForm.category} onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}>
              <option>Cleaning</option><option>Disinfection</option><option>Entry Protocol</option><option>Vaccination Check</option>
            </select>
            <input className="input" type="date" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} required />
            <button className="btn" type="submit">Add Protocol</button>
          </form>

          <table>
            <thead><tr><th>Task</th><th>Category</th><th>Due</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {data.tasks.map((t) => (
                <tr key={t.id}>
                  <td>{t.task_title}</td>
                  <td>{t.category}</td>
                  <td>{t.due_date}</td>
                  <td>
                    <span className={`badge ${t.status === 'Completed' ? 'badge-green' : t.status === 'Missed' ? 'badge-red' : 'badge-amber'}`}>
                      {t.status}
                    </span>
                  </td>
                  <td>
                    {t.status !== 'Completed' && (
                      <button className="btn btn-outline" onClick={() => completeTask(t.id)}>Mark Done</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="card">
          <div className="card-title">Farm Gate Visitor & Vehicle Log</div>
          <form onSubmit={addVisitor} className="form-grid">
            <input className="input" type="date" value={visForm.visit_date} onChange={(e) => setVisForm({ ...visForm, visit_date: e.target.value })} required />
            <input className="input" placeholder="Visitor Full Name" value={visForm.visitor_name} onChange={(e) => setVisForm({ ...visForm, visitor_name: e.target.value })} required />
            <input className="input" placeholder="Purpose of Visit" value={visForm.purpose} onChange={(e) => setVisForm({ ...visForm, purpose: e.target.value })} required />
            <input className="input" placeholder="Vehicle Plate (optional)" value={visForm.vehicle_plate} onChange={(e) => setVisForm({ ...visForm, vehicle_plate: e.target.value })} />
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}>
              <input type="checkbox" checked={visForm.sanitized_entry} onChange={(e) => setVisForm({ ...visForm, sanitized_entry: e.target.checked })} />
              Sanitized at Gate
            </label>
            <button className="btn" type="submit">Log Visitor</button>
          </form>

          <table>
            <thead><tr><th>Date</th><th>Visitor</th><th>Purpose</th><th>Vehicle</th><th>Sanitized</th></tr></thead>
            <tbody>
              {data.visitors.map((v) => (
                <tr key={v.id}>
                  <td>{v.visit_date}</td><td>{v.visitor_name}</td><td>{v.purpose}</td><td>{v.vehicle_plate}</td>
                  <td>{v.sanitized_entry ? <span className="badge badge-green">Yes</span> : <span className="badge badge-red">No</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}