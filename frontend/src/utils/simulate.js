// Feed cost optimisation & profit simulation (pure functions, so the formulas are testable).
//   daily feed (kg)  = daily_kg_per_100_birds x birds / 100
//   total feed (kg)  = daily feed x days
//   feed cost        = total feed x price per kg
//   other cost       = other daily cost x days
//   total cost       = feed cost + other cost
//   eggs produced    = birds x laying rate % / 100 x days
//   revenue          = eggs produced x price per egg
//   profit           = revenue - total cost
export function simulate(plan, p) {
  const birds = Number(p.birds) || 0;
  const days = Number(p.days) || 0;
  const rate = Number(p.layingRatePct) || 0;
  const dailyKg = (Number(plan.daily_kg_per_100_birds) * birds) / 100;
  const totalKg = dailyKg * days;
  const feedCost = totalKg * Number(plan.price_per_kg);
  const otherCost = (Number(p.otherDailyCost) || 0) * days;
  const totalCost = feedCost + otherCost;
  const eggs = ((birds * rate) / 100) * days;
  const revenue = eggs * (Number(p.eggPrice) || 0);
  const profit = revenue - totalCost;
  return {
    dailyKg, totalKg, feedCost, otherCost, totalCost, eggs, revenue, profit,
    feedCostPerEgg: eggs > 0 ? feedCost / eggs : null,
    costPerEgg: eggs > 0 ? totalCost / eggs : null,
    marginPct: revenue > 0 ? (profit / revenue) * 100 : null
  };
}
