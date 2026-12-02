import { simulate } from './simulate';

const plan = { price_per_kg: 0.5, daily_kg_per_100_birds: 11 };
const p = { birds: 1000, days: 10, layingRatePct: 80, eggPrice: 0.1, otherDailyCost: 5 };

test('feed simulation formulas', () => {
  const r = simulate(plan, p);
  expect(r.dailyKg).toBeCloseTo(110);          // 11 x 1000 / 100
  expect(r.totalKg).toBeCloseTo(1100);         // x 10 days
  expect(r.feedCost).toBeCloseTo(550);         // x Tk 0.50
  expect(r.otherCost).toBeCloseTo(50);         // 5 x 10
  expect(r.totalCost).toBeCloseTo(600);
  expect(r.eggs).toBeCloseTo(8000);            // 1000 x 80% x 10
  expect(r.revenue).toBeCloseTo(800);          // x Tk 0.10
  expect(r.profit).toBeCloseTo(200);
  expect(r.costPerEgg).toBeCloseTo(0.075);
  expect(r.marginPct).toBeCloseTo(25);
});

test('handles zero eggs and zero revenue without dividing by zero', () => {
  const r = simulate(plan, { ...p, layingRatePct: 0 });
  expect(r.costPerEgg).toBeNull();
  expect(r.marginPct).toBeNull();
  expect(r.profit).toBeCloseTo(-600);
});

test('a cheaper feed is not automatically more profitable', () => {
  const cheap = simulate({ price_per_kg: 0.4, daily_kg_per_100_birds: 11 }, { ...p, layingRatePct: 70 });
  const dear = simulate({ price_per_kg: 0.6, daily_kg_per_100_birds: 11 }, { ...p, layingRatePct: 95 });
  expect(cheap.feedCost).toBeLessThan(dear.feedCost);
  expect(dear.profit).toBeGreaterThan(cheap.profit);
});
