// The first card a new player gets (shared/notices.js): Classic or Exodus. Exodus switches the look, as the popup
// does. Either answer, or Exodus switched on some other way, is remembered in rhythiaxExodusIntro and the card never
// comes back.
var RhythiaX = RhythiaX || {};

(function () {
  if (RhythiaX.LookChoice) return;

  // The value the card of 1.3.0 saved: a player who answered that one is not asked again.
  const SEEN = '1.3.0';
  let card = null;

  // A profile in each look, in the theme's own colours: t text, m muted, b box, a accent.
  const FILL = {
    t: 'fill:var(--rhythiax-text-strong)', m: 'fill:var(--rhythiax-text-muted);opacity:.55',
    b: 'fill:var(--rhythiax-text-muted);opacity:.16', a: 'fill:var(--rhythiax-accent)',
  };
  function draw(boxes) {
    const make = (name, attributes) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
      return node;
    };
    const svg = make('svg', { viewBox: '0 0 120 72', 'aria-hidden': 'true' });
    svg.append(...boxes.map(([x, y, width, height, fill, rx = 1]) => {
      const rect = make('rect', { x, y, width, height, rx });
      rect.style.cssText = FILL[fill];
      return rect;
    }));
    return svg;
  }
  const classic = () => draw([
    [8, 6, 104, 22, 'b', 4], [12, 10, 14, 14, 'm', 3], [30, 12, 28, 3.4, 't'], [30, 18.5, 18, 2.4, 'm'],
    ...[70, 84, 98].flatMap(x => [[x, 11, 10, 12, 'b', 2], [x + 2, 15.5, 6, 2.6, 'a']]),
    ...[33, 46, 59].flatMap(y => [[8, y, 104, 10, 'b', 3], [11, y + 2, 6, 6, 'm', 1.5], [21, y + 2.4, 32, 2.4, 't'],
      [21, y + 6, 20, 1.8, 'm'], [94, y + 3.6, 14, 2.8, 'a']]),
  ]);
  const exodus = () => draw([
    [0, 0, 120, 20, 'b', 0], [8, 12, 18, 18, 'm', 2], [31, 23, 40, 5, 't'], [8, 36, 104, .6, 'm', 0],
    ...[8, 35, 62, 89].flatMap(x => [[x, 39.5, 12, 1.8, 'm'], [x, 43, 18, 3.4, x === 8 ? 'a' : 't']]), [8, 50, 104, .6, 'm', 0],
    ...[54, 60.5, 67].flatMap(y => [[8, y, 38, 2.2, 't'], [60, y, 12, 2.2, 'm'], [80, y, 10, 2.2, 'm'], [100, y, 12, 2.2, 'a']]),
  ]);

  function answer(event, exodus) {
    if (!event.isTrusted) return;
    card.setBusy(true);
    const values = { rhythiaxExodusIntro: SEEN };
    if (exodus) values.rhythiaxExodus = true;
    chrome.storage.local.set(values, () => {
      if (chrome.runtime.lastError) {
        card.setBusy(false);
        card.setStatus('Not saved. Try again.');
        return;
      }
      card?.close(); card = null;
    });
  }

  function check() {
    if (RhythiaX.extensionContextInvalidated) return;
    chrome.storage.local.get({ rhythiaxExodusIntro: null, rhythiaxExodus: false }, got => {
      if (chrome.runtime.lastError || got.rhythiaxExodusIntro === SEEN) return;
      if (got.rhythiaxExodus === true) { chrome.storage.local.set({ rhythiaxExodusIntro: SEEN }); return; }
      if (card) return;
      card = RhythiaX.Notices.show({
        id: 'look-choice',
        wait: 0,
        label: 'Reimagined',
        title: 'Pick a look',
        body: ['You can change it any time in the popup.'],
        actions: [
          { text: 'Classic', note: 'Rhythia’s own pages, with more on them', art: classic(), run: event => answer(event, false) },
          { text: 'Exodus', note: 'Every page redesigned', art: exodus(), run: event => answer(event, true) },
        ],
      });
    });
  }

  // Marks the card as set up: the check at the top of this file skips a second run in the same tab.
  RhythiaX.LookChoice = {};
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !card) return;
    if (changes.rhythiaxExodusIntro?.newValue === SEEN || changes.rhythiaxExodus?.newValue === true) { card.close(); card = null; }
  });
  if (document.body) check();
  else document.addEventListener('DOMContentLoaded', check, { once: true });
})();
