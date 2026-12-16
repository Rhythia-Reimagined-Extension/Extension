// =============================================
// Reimagined for Rhythia — Stats calculations
// =============================================

var RhythiaX = RhythiaX || {};

// ─── Weighted RP calculation ────────────────
// Simply sums the weighted RP values from scores (scraped from page or API).
// No client-side math — the page/API already computes this correctly.
RhythiaX.calcWeightedRp = function (scores) {
  if (!scores.length) return 0;
  const deduped = RhythiaX.dedupeScores(scores);
  if (!deduped.length) return 0;
  return deduped.reduce((sum, s) => sum + RhythiaX.parseLocalizedNumber(s.weightedRp), 0);
};

RhythiaX.calcRawUnweightedRp = function (scores) {
  if (!scores.length) return 0;
  const deduped = RhythiaX.dedupeScores(scores);
  return deduped.reduce((sum, s) => sum + RhythiaX.parseLocalizedNumber(s.rpEarned), 0);
};
