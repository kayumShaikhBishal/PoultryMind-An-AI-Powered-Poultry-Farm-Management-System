import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import CrudManager from '../components/CrudManager';
import { Bar, baseOptions } from '../components/charts';
import { Alert, Empty, PageHeader, Stat } from '../components/ui';
import { today, errMsg } from '../utils/format';

const badge = { Completed: 'badge-green', Pending: 'badge-amber', Missed: 'badge-red' };

export default function Biosecurity() {
  const [key, setKey] = useState(0);
  const [report, setReport] = useState(null);
  const [reminders, setReminders] = useState({ missed: [], due_soon: [] });
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api.get('/biosecurity/report').then((r) => setReport(r.data)).catch((e) => setError(errMsg(e)));
    api.get('/biosecurity').then((r) => setReminders(r.data.reminders)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load, key]);
  const bump = () => setKey((k) => k + 1);

  const act = async (row, action, done) => {
    try { await api.patch(`/biosecurity/tasks/${row.id}/${action}`); done(); }
    catch (err) { setError(errMsg(err)); }
  };

  const taskFields = [
    { name: 'task_title', label: 'Task', placeholder: 'e.g. Footbath disinfectant change' },
    { name: 'category', label: 'Category', type: 'select', options: ['Cleaning', 'Disinfection', 'Entry Protocol', 'Vaccination Check'], default: 'Cleaning' },
    { name: 'due_date', label: 'Due date', type: 'date', default: today },
    { name: 'repeat', label: 'Repeat (cleaning schedule)', type: 'select', options: [{ value: 'None', label: 'One time' }, 'Daily', 'Weekly', 'Monthly'], default: 'None', createOnly: true, required: false },
    { name: 'occurrences', label: 'Number of times (if repeating)', type: 'number', min: 1, max: 52, step: 1, default: 4, createOnly: true, required: false }
  ];
  const visitorFields = [
    { name: 'visit_date', label: 'Date', type: 'date', default: today },
    { name: 'visitor_name', label: 'Visitor name', placeholder: 'e.g. Dr. Hasan' },
    { name: 'purpose', label: 'Purpose', placeholder: 'e.g. Flock inspection' },
    { name: 'vehicle_plate', label: 'Vehicle plate (optional)', required: false },
    { name: 'sanitized_entry', label: 'Followed entry protocol (sanitized)', type: 'checkbox', default: true }
  ];

  const bycat = {
    labels: (report?.byCategory || []).map((c) => c.category),
    datasets: [
      { label: 'Completed', data: (report?.byCategory || []).map((c) => c.completed), backgroundColor: '#1f9d55' },
      { label: 'Missed', data: (report?.byCategory || []).map((c) => c.missed), backgroundColor: '#e5484d' },
      { label: 'Pending', data: (report?.byCategory || []).map((c) => c.pending), backgroundColor: '#f5b82e' }
    ]
  };

  return (
    <>
      <PageHeader title="Biosecurity Compliance Tracker" subtitle="Cleaning schedules, disinfection, entry procedures and visitor logs, with compliance history." />
      <Alert type="error">{error}</Alert>
      {reminders.missed.length > 0 && <Alert type="error">{reminders.missed.length} missed task(s): {reminders.missed.slice(0, 3).map((t) => `${t.task_title} (${t.due_date})`).join('; ')}</Alert>}
      {reminders.due_soon.length > 0 && <Alert type="warning">Due within 3 days: {reminders.due_soon.map((t) => `${t.task_title} (${t.due_date})`).join('; ')}</Alert>}

      {report && (
        <div className="grid-4">
          <Stat label="Compliance rate" value={report.compliance_rate_pct === null ? 'n/a' : `${report.compliance_rate_pct}%`} sub="completed / (completed + missed)" />
          <Stat label="Completed" value={report.totals.Completed} />
          <Stat label="Missed" value={report.totals.Missed} tone={report.totals.Missed > 0 ? 'bad' : undefined} />
          <Stat label="Pending" value={report.totals.Pending} />
          <Stat label="Visitors sanitized" value={report.visitors.sanitized_rate_pct === null ? 'n/a' : `${report.visitors.sanitized_rate_pct}%`} sub={`${report.visitors.sanitized} of ${report.visitors.total} visits`} />
        </div>
      )}

      <CrudManager title="Biosecurity Task" endpoint="/biosecurity/tasks" fields={taskFields} dateField addLabel="Add task" refreshKey={key} onChange={bump}
        columns={[{ key: 'task_title', label: 'Task' }, { key: 'category', label: 'Category' }, { key: 'due_date', label: 'Due' },
          { key: 'status', label: 'Status', render: (r) => <span className={`badge ${badge[r.status]}`}>{r.status}</span> },
          { key: 'completed_at', label: 'Completed at', render: (r) => r.completed_at || '-' }]}
        rowActions={(row, done) => row.status === 'Completed'
          ? <button type="button" className="btn btn-sm btn-outline" onClick={() => act(row, 'reopen', done)}>Reopen</button>
          : <button type="button" className="btn btn-sm" onClick={() => act(row, 'complete', done)}>Mark done</button>} />

      <CrudManager title="Visitor Log" endpoint="/biosecurity/visitors" fields={visitorFields} dateField addLabel="Log visitor" refreshKey={key} onChange={bump}
        columns={[{ key: 'visit_date', label: 'Date' }, { key: 'visitor_name', label: 'Visitor' }, { key: 'purpose', label: 'Purpose' }, { key: 'vehicle_plate', label: 'Vehicle' },
          { key: 'sanitized_entry', label: 'Entry protocol', render: (r) => <span className={`badge ${r.sanitized_entry ? 'badge-green' : 'badge-red'}`}>{r.sanitized_entry ? 'Sanitized' : 'Not followed'}</span> }]} />

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Compliance by category</div>
          {!report || report.byCategory.length === 0 ? <Empty>No tasks yet.</Empty> : <div className="chart-box"><Bar data={bycat} options={{ ...baseOptions, scales: { x: { stacked: true }, y: { stacked: true, ticks: { precision: 0 } } } }} /></div>}
        </div>
        <div className="card">
          <div className="card-title">Compliance history by month</div>
          {!report || report.byMonth.length === 0 ? <Empty>No completed or missed tasks yet.</Empty> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Month</th><th>Completed</th><th>Missed</th><th>Rate</th></tr></thead>
              <tbody>{[...report.byMonth].reverse().map((m) => (
                <tr key={m.month}><td>{m.month}</td><td>{m.completed}</td><td>{m.missed}</td><td>{Math.round((m.completed / (m.completed + m.missed)) * 100)}%</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      </div>
      {report && <p className="note">{report.formula}</p>}
    </>
  );
}
