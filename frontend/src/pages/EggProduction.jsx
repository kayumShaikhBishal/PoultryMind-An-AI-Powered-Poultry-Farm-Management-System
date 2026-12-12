import React, { useState } from 'react';
import CrudManager from '../components/CrudManager';
import ReportChart from '../components/ReportChart';
import { eggTooltipRows } from '../components/charts';
import { PageHeader } from '../components/ui';
import { today, num } from '../utils/format';

export default function EggProduction() {
  const [key, setKey] = useState(0);
  const fields = [
    { name: 'production_date', label: 'Date', type: 'date', default: today },
    { name: 'eggs_collected', label: 'Eggs collected', type: 'number', min: 0, step: 1, placeholder: 'e.g. 3300' },
    { name: 'damaged_eggs', label: 'Damaged eggs', type: 'number', min: 0, step: 1, default: 0, required: false },
    { name: 'notes', label: 'Notes (optional)', required: false, placeholder: 'e.g. Normal collection' }
  ];
  const columns = [
    { key: 'production_date', label: 'Date' },
    { key: 'eggs_collected', label: 'Eggs collected', render: (r) => num(r.eggs_collected) },
    { key: 'damaged_eggs', label: 'Damaged' },
    { key: 'sellable', label: 'Sellable', render: (r) => num(r.eggs_collected - r.damaged_eggs) },
    { key: 'notes', label: 'Notes' }
  ];
  return (
    <>
      <PageHeader title="Egg Production" subtitle="Record daily collections, then review daily, weekly and monthly trends." />
      <CrudManager title="Egg Production Records" endpoint="/operations/eggs" fields={fields} columns={columns} dateField
        addLabel="Add production record" onChange={() => setKey((k) => k + 1)} />
      <ReportChart title="Production report" url="/operations/eggs/report" refreshKey={key} valueKey="total_eggs" valueLabel="Eggs Collected" color="#16a34a"
        tooltipExtras={(r, period) => eggTooltipRows(r, period === 'daily')}
        tableColumns={[
          { key: 'total_eggs', label: 'Total eggs', render: (r) => num(r.total_eggs) },
          { key: 'damaged_eggs', label: 'Damaged' },
          { key: 'days', label: 'Days logged' },
          { key: 'avg_per_day', label: 'Average per day', render: (r) => num(r.avg_per_day) }
        ]} />
    </>
  );
}
