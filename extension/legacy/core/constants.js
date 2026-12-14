// =============================================
// Reimagined for Rhythia — Constants
// =============================================

var RhythiaX = RhythiaX || {};

// Synchronously initialize active stats tab from localStorage to prevent layout flash
try {
  const activeStatsTab = (typeof localStorage !== 'undefined' && localStorage.getItem('rhythiax_active_stats_tab')) || 'reimagined';
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.rhythiaxStatsTab = activeStatsTab;
  }
} catch (_) {}

// ─── Constants ───────────────────────────────
// A value as text for HTML markup and attributes: & < > " ' escaped (' as &#39;); null and undefined
// give ''.
RhythiaX.escapeHtml = function (value) {
  return String(value ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
};

RhythiaX.SCORE_SELECTOR = 'div.relative.py-2, div.relative.overflow-hidden.rounded-lg.border';

RhythiaX.normalizeSpeed = function (speed) {
  const value = Number.parseFloat(speed);
  return Number.isFinite(value) ? value.toFixed(2) : '1.00';
};
