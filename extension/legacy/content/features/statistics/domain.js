// Pure statistics calculations. DOM and feature settings remain in later layers.
var RhythiaX = RhythiaX || {};

(function () {
  function averageAccuracy(scores, player) {
    const raw = String(player?.avgAccuracy ?? '').trim();
    if (raw) {
      const parsed = RhythiaX.parseLocalizedNumber(raw);
      const value = RhythiaX.normalizeDataMetricValue('avgAccuracy', parsed);
      if (value !== null && value !== undefined) return value.toFixed(2);
    }
    const values = scores.map(score => RhythiaX.parseLocalizedNumber(score.accuracy)).filter(value => value > 0);
    return values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(2) : '—';
  }
  function mapsPerWeek(playCount, hereSince) {
    const parsedPlay = Number(playCount);
    const weeks = RhythiaX.weeksSince(hereSince);
    return weeks > 0 && parsedPlay > 0 ? (parsedPlay / weeks).toFixed(1) : '—';
  }
  RhythiaX.StatisticsDomain = { averageAccuracy, mapsPerWeek };
})();
