// =============================================
// Reimagined for Rhythia — Classic's companion
// =============================================
// The companion beside the profile's avatar (companions/host.js): on profiles only, while a seasonal event runs
// (legacy/content/features/christmas/service.js), the Companion switch is on and Exodus does not show the page.
// sync() is cheap and is called on every page change, on Rhythia's own changes to the page, when the switches
// change and when the event starts or ends.

var RhythiaX = RhythiaX || {};

RhythiaX.ClassicCompanion = (function () {
  let pet = null;
  let shownFor = '';

  // Rhythia's big profile avatar, in its .relative.shrink-0 box.
  function avatar() {
    const img = RhythiaX.qsa('img[src*="user-avatar"]').find(el => el.closest('.relative.shrink-0'));
    return img?.closest('.relative.shrink-0') || null;
  }

  function wanted() {
    return Boolean(RhythiaX.Companion) && Boolean(RhythiaX.ClassicChristmas?.live) && RhythiaX.ClassicIdle?.isSuspended?.() !== true
      && RhythiaX.PageRouteContext?.type?.() === 'profile' && RhythiaX.isModuleEnabled?.('companion') !== false;
  }

  function stop() {
    pet?.destroy();
    pet = null;
    shownFor = '';
  }

  function sync() {
    if (!wanted()) { stop(); return; }
    const id = String(RhythiaX.PageRouteContext.playerId?.() || '');
    if (pet && id === shownFor) { pet.refresh(); return; }
    stop();
    shownFor = id;
    // Rhythia's avatar sits inside the profile card, about 24px from its edge; the gap clears the card.
    pet = RhythiaX.Companion.mount({ anchor: avatar, key: RhythiaX.Companion.PLACE_KEYS.classic, gap: 48 });
  }

  RhythiaX.ClassicIdle?.onSuspend?.(stop);
  RhythiaX.ClassicIdle?.onResume?.(sync);

  return { sync, stop };
})();
