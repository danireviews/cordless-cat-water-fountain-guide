/**
 * Estimates usable refill interval (with 20% pump safety reserve) and real-world battery duration
 * for cordless battery-operated cat water fountains.
 */
export function evaluateFountain(unit, input) {
  const catCount = Math.max(1, Number(input.catCount) || 2);
  const mode = input.mode || 'sensor'; // 'sensor' | 'timed'
  const requireFullStainless = Boolean(input.requireFullStainless);
  const bedroomQuiet = Boolean(input.bedroomQuiet);

  // Average cat hydration + evaporation ~220 ml/day; reserve 20% for pump immersion
  const usableMl = unit.tankLiters * 1000 * 0.8;
  const dailyDrawMl = catCount * 220;
  const refillDays = +(usableMl / dailyDrawMl).toFixed(1);

  // Multi-cat traffic reduces single-cat rated battery days
  const modeFactor = mode === 'timed' ? 0.72 : 1.0;
  const trafficFactor = 1 / (1 + (catCount - 1) * 0.28);
  const estBatteryDays = Math.max(7, Math.round(unit.ratedBatteryDays * modeFactor * trafficFactor));

  const notes = [];
  let score = 100;

  if (refillDays < 3.0) {
    notes.push(`Refills needed every ~${refillDays} days with ${catCount} cats (consider a 3.5L tank).`);
    score -= 22;
  }

  if (requireFullStainless && !unit.fullStainlessTank) {
    notes.push('Stainless drinking tray only (lower reservoir is plastic).');
    score -= 20;
  }

  if (bedroomQuiet && unit.noiseDb > 26) {
    notes.push(`Rated ~${unit.noiseDb} dB (quieter ~25 dB pumps are better for silent bedrooms).`);
    score -= 12;
  }

  if (unit.batteryMah >= 5000) score += 6;
  if (unit.filterLayers >= 5) score += 4;

  const fits = refillDays >= 3.0 && (!requireFullStainless || unit.fullStainlessTank);

  return {
    id: unit.id,
    fits,
    score: Math.min(100, Math.max(0, score)),
    refillDays,
    estBatteryDays,
    notes,
  };
}

export function rankFountains(catalog, input) {
  return catalog
    .map((unit) => ({ unit, eval: evaluateFountain(unit, input) }))
    .sort((a, b) => Number(b.eval.fits) - Number(a.eval.fits) || b.eval.score - a.eval.score);
}
