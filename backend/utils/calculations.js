function mortalityRatePct(totalDeaths, activeBirds) {
  const denominator = activeBirds + totalDeaths;
  return denominator > 0
    ? Number(((totalDeaths / denominator) * 100).toFixed(2))
    : 0;
}

module.exports = { mortalityRatePct };
