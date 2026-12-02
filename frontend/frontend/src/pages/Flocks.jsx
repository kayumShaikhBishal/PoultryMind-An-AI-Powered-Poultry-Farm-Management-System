import React from 'react';
import CrudManager from '../components/CrudManager';
import { PageHeader } from '../components/ui';
import { today, num } from '../utils/format';

export default function Flocks() {
  const fields = [
    { name: 'batch_name', label: 'Batch name', placeholder: 'e.g. Batch A - Isa Brown' },
    { name: 'bird_type', label: 'Bird type', type: 'select', options: ['Layer', 'Broiler', 'Breeder'], default: 'Layer' },
    { name: 'initial_count', label: 'Initial birds', type: 'number', min: 0, step: 1 },
    { name: 'current_count', label: 'Current birds (blank = initial)', type: 'number', min: 0, step: 1, required: false },
    { name: 'hatch_date', label: 'Hatch date', type: 'date', default: today },
    { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Sold', 'Closed'], default: 'Active' }
  ];
  const columns = [
    { key: 'batch_name', label: 'Batch' }, { key: 'bird_type', label: 'Type' },
    { key: 'initial_count', label: 'Initial', render: (r) => num(r.initial_count) },
    { key: 'current_count', label: 'Current', render: (r) => num(r.current_count) },
    { key: 'hatch_date', label: 'Hatched' },
    { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.status === 'Active' ? 'badge-green' : 'badge-amber'}`}>{r.status}</span> }
  ];
  return (
    <>
      <PageHeader title="Flocks" subtitle="Bird batches on your farm. Active flocks make up the bird total on the dashboard." />
      <CrudManager title="Flock Records" endpoint="/operations/flocks" fields={fields} columns={columns} addLabel="Add flock" />
    </>
  );
}
