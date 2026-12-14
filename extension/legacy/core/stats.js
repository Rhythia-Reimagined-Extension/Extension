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
  return deduped.reduce((sum, s) => sum + (RhythiaX.parseLocalizedNumber
    ? RhythiaX.parseLocalizedNumber(s.weightedRp)
    : (Number.parseFloat(String(s.weightedRp ?? '').replace(/,/g, '')) || 0)), 0);
};

RhythiaX.calcRawUnweightedRp = function (scores) {
  if (!scores.length) return 0;
  const deduped = RhythiaX.dedupeScores(scores);
  return deduped.reduce((sum, s) => sum + (RhythiaX.parseLocalizedNumber
    ? RhythiaX.parseLocalizedNumber(s.rpEarned)
    : (Number.parseFloat(String(s.rpEarned ?? '').replace(/,/g, '')) || 0)), 0);
};
