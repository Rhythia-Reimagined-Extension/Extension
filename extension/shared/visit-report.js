// =============================================
// Reimagined for Rhythia — profile visit reports, both looks
// =============================================
// With the player's own switch on (Report profile visits, shared/consent.js reportsAllowed), each profile opened
// sends only its public ID to the history service, which then starts keeping that player's history
// (POST /api/telemetry/visit). Classic reports from its profile and history tables, Exodus from its profile
// (exodus/pages/profile.js). A player is reported at most once an hour, kept across reloads and tabs; the hour
// is given back when the service refused the report, was busy or did not answer. A change of the history choice
// (or a clearing of history) cancels the reports in flight.

var RhythiaX = RhythiaX || {};

RhythiaX.reportVpsPlayerVisit = RhythiaX.reportVpsPlayerVisit || (function () {
  'use strict';

  const URL = 'https://rhythia.shuriel.com/api/telemetry/visit';
  const VISIT_COOLDOWN_KEY = 'rhythiax_visit_report_cooldowns';
  // The service takes one visit report per player and address an hour; another one within the hour does nothing.
  const VISIT_COOLDOWN_MS = 60 * 60 * 1000;
  const HISTORY_CLEAR_KEY = 'rhythiax_history_clear_generation';
  let privacyRevision = 0;
  const visitRequests = new Set();
  if (typeof chrome !== 'undefined') chrome.storage?.onChanged?.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.rhythiaxDataSettings || changes[HISTORY_CLEAR_KEY]) {
      privacyRevision++;
      visitRequests.forEach(controller => controller.abort());
    }
  });

  // The player's explicit choice; an absent one never sends visits.
  async function isTelemetryEnabled() {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return false;
    try {
      const res = await new Promise(resolve => {
        chrome.storage.local.get(['rhythiaxDataSettings'], result => {
          resolve(chrome.runtime?.lastError ? null : result);
        });
      });
      if (!res) return false;
      // The choice lives in the data settings; the update from 1.1 copied the old separate switch there.
      return RhythiaX.Consent?.reportsAllowed?.(res.rhythiaxDataSettings) === true;
    } catch (_) {
      return false;
    }
  }

  const reportedVisitsThisSession = new Map();
  const pendingVisitReports = new Set();

  // Gives back the hour taken for a report that was turned away, unless a newer report replaced it.
  function releaseVisitCooldown(id, at) {
    if (reportedVisitsThisSession.get(id) === at) reportedVisitsThisSession.delete(id);
    return new Promise(resolve => {
      try {
        chrome.storage.local.get({ [VISIT_COOLDOWN_KEY]: {} }, result => {
          const stored = chrome.runtime?.lastError ? null : result?.[VISIT_COOLDOWN_KEY];
          if (!stored || Number(stored[id]) !== at) return resolve();
          const next = { ...stored };
          delete next[id];
          chrome.storage.local.set({ [VISIT_COOLDOWN_KEY]: next }, () => resolve());
        });
      } catch (_) { resolve(); }
    });
  }

  /**
   * Report a profile visit to the history service for its crawler's discovery queue.
   * @param {number|string} playerId
   */
  return async function reportVpsPlayerVisit(playerId) {
    const id = parseInt(playerId, 10);
    if (isNaN(id) || id <= 0) return;
    const revision = privacyRevision;
    const enabled = await isTelemetryEnabled();
    if (!enabled || revision !== privacyRevision) return;

    if (pendingVisitReports.has(id)) return;
    pendingVisitReports.add(id);
    try {
      const now = Date.now();
      const sessionAge = now - (reportedVisitsThisSession.get(id) || 0);
      if (sessionAge >= 0 && sessionAge < VISIT_COOLDOWN_MS) return;
      const stored = await new Promise(resolve => {
        if (typeof chrome === 'undefined' || !chrome.storage?.local) return resolve(null);
        try {
          chrome.storage.local.get({ [VISIT_COOLDOWN_KEY]: {} }, result => {
            resolve(chrome.runtime?.lastError ? null : result?.[VISIT_COOLDOWN_KEY] || {});
          });
        } catch (_) { resolve(null); }
      });
      if (!stored) return;
      const storedAge = now - (Number(stored[id]) || 0);
      if (storedAge >= 0 && storedAge < VISIT_COOLDOWN_MS) return;
      const recent = Object.entries(stored)
        .filter(([, at]) => now - Number(at) >= 0 && now - Number(at) < VISIT_COOLDOWN_MS)
        .sort(([, a], [, b]) => Number(b) - Number(a))
        .slice(0, 99);
      const next = Object.fromEntries(recent);
      next[id] = now;
      const saved = await new Promise(resolve => {
        try {
          chrome.storage.local.set({ [VISIT_COOLDOWN_KEY]: next }, () => resolve(!chrome.runtime?.lastError));
        } catch (_) { resolve(false); }
      });
      if (!saved || revision !== privacyRevision || !await isTelemetryEnabled() || revision !== privacyRevision) return;
      reportedVisitsThisSession.set(id, now);
      const controller = new AbortController();
      visitRequests.add(controller);
      let turnedAway = false;
      try {
        const response = await (RhythiaX.Net?.fetch || fetch)(URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: id }),
          signal: controller.signal
        });
        turnedAway = response?.status === 429 || response?.status === 503;
      } catch (_) {
        turnedAway = true;
      } finally { visitRequests.delete(controller); }
      // A refusal (429), a busy service (503) or no answer at all gives the player's hour back; both answers also
      // pause the report budget for their Retry-After (shared/net.js). Any other answer, an error included,
      // holds the hour, so a failing service is not sent the same report on every visit.
      if (turnedAway && revision === privacyRevision) await releaseVisitCooldown(id, now);
    } finally {
      pendingVisitReports.delete(id);
    }
  };
})();
