import React, { useState } from 'react';
import CrudManager from '../components/CrudManager';
import ReportChart from '../components/ReportChart';
import { PageHeader, Stat } from '../components/ui';
import { today } from '../utils/format';

export default function Mortality() {
  const [key, setKey] = useState(0);
  const fields = [
    { name: 'mortality_date', label: 'Date', type: 'date', default: today },
    { name: 'bird_category', label: 'Bird category', type: 'select', options: ['Layer', 'Broiler', 'Chick', 'Breeder'], default: 'Layer' },
    { name: 'quantity', label: 'Quantity', type: 'number', min: 1, step: 1 },
    { name: 'cause_note', label: 'Note (optional)', required: false, placeholder: 'e.g. Heat stress' }
  ];
  const columns = [
    { key: 'mortality_date', label: 'Date' },
    { key: 'bird_category', label: 'Category' },
    { key: 'quantity', label: 'Birds lost' },
    { key: 'cause_note', label: 'Note' }
  ];
  return (
    <>
      <PageHeader title="Mortality" subtitle="Daily losses by bird category. Recording a loss also reduces the matching flock's bird count." />
      <CrudManager title="Mortality Records" endpoint="/operations/mortality" fields={fields} columns={columns} dateField
        addLabel="Add mortality record" onChange={() => setKey((k) => k + 1)} />
      <ReportChart title="Mortality report" url="/operations/mortality/report" refreshKey={key} valueKey="total_deaths" valueLabel="Birds lost" color="#e5484d"
        tooltipExtras={(r) => [{ label: 'Records', value: String(r.records) }]}
        tableColumns={[{ key: 'total_deaths', label: 'Birds lost' }, { key: 'records', label: 'Records' }]}>
        {(d) => (
          <div className="grid-4" style={{ marginTop: '1rem' }}>
            <Stat label="Total birds lost" value={d.summary.total_deaths} />
            <Stat label="Active birds now" value={d.summary.active_birds} />
            <Stat label="Mortality rate" value={`${d.summary.mortality_rate_pct}%`} sub="lost / (active + lost)" />
            {d.byCategory.map((c) => <Stat key={c.bird_category} label={`${c.bird_category} losses`} value={c.total_deaths} />)}
          </div>
        )}
      </ReportChart>
    </>
  );
}
