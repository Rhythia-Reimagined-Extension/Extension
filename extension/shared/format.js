// =============================================
// Reimagined for Rhythia — text for markup and numbers
// =============================================
// HTML escaping and number formatting, written once for Exodus, Classic and the popup.

var RhythiaX = RhythiaX || {};

// A value as text for HTML markup and attributes: & < > " ' escaped (' as &#39;); null and undefined give ''.
RhythiaX.escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// A number with d decimals and thousands commas (en-US); no number gives 0.
RhythiaX.formatFixed = (n, d = 0) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
