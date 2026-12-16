// =============================================
// Reimagined for Rhythia — Constants
// =============================================

var RhythiaX = RhythiaX || {};

// Synchronously initialize active stats tab from localStorage to prevent layout flash
try {
  document.documentElement.dataset.rhythiaxStatsTab = localStorage.getItem('rhythiax_active_stats_tab') || 'reimagined';
} catch (_) {}

// ─── Constants ───────────────────────────────
RhythiaX.SCORE_SELECTOR = 'div.relative.py-2, div.relative.overflow-hidden.rounded-lg.border';

RhythiaX.normalizeSpeed = function (speed) {
  const value = Number.parseFloat(speed);
  return Number.isFinite(value) ? value.toFixed(2) : '1.00';
};
