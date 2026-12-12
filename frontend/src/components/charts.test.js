import { eggTooltipRows, barGradient } from './charts';

test('egg tooltip rows: damaged is zero-padded, source defaults to Live, note is optional', () => {
  const rows = eggTooltipRows({ damaged_eggs: 3, source: 'Sample', notes: 'Heat in shed 2' });
  expect(rows).toEqual([
    { label: 'Damaged', value: '03' },
    { label: 'Source', value: 'Sample' },
    { label: 'Note', value: 'Heat in shed 2', wide: true }
  ]);
  expect(eggTooltipRows({ damaged_eggs: 12 }, false)).toEqual([
    { label: 'Damaged', value: '12' },
    { label: 'Source', value: 'Live' }
  ]);
});

test('bar fill is the plain colour until the chart has been laid out (and for legend swatches)', () => {
  const fill = barGradient('#16a34a');
  expect(fill({ chart: { chartArea: undefined } })).toBe('#16a34a');
  expect(fill({ chart: { chartArea: { top: 0, bottom: 100 } }, parsed: undefined })).toBe('#16a34a');
});
