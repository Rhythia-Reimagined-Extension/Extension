// =============================================
// Reimagined for Rhythia — decorations held over avatars
// =============================================
// For a page whose avatars cannot wear a decoration themselves (Rhythia's own page under Classic: its avatars clip
// what leaves their box, and React owns their elements), the decorations are drawn in a layer of their own in the page,
// over its content and under its top bar and dialogs (seasonal/christmas/christmas.js). They are placed on the page, not
// on the window, so the browser scrolls each one together with its avatar.
// Each avatar wears its player's decoration (seasonal/christmas/decor.js), in the same frame as Exodus' (180% of the
// avatar, the avatar at 40%, 60% of it); a large one moves, the small ones hold still. Exodus does not use this.
//
//   const pins = RhythiaX.ChristmasPins.create(layer, () => [{ el, id, rich }]);
//   pins.set(live | null);  pins.refresh();  pins.destroy();
// The function gives the avatars on the page now, each with its player's number and whether the player is a supporter
// (asked again by refresh(), when the look sees its page change). The layer is as large as the page.

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasPins = (function () {
  'use strict';

  const D = () => RhythiaX.ChristmasDecor;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // From this width an avatar's decoration moves.
  const MOVES_FROM = 60;

  function create(layer, avatars) {
    const pins = new Map(), urls = new Map();
    let live = null, table = null, raf = 0, sized = null;

    function art(k, id, rich, still, shape) {
      if (!urls.has(k)) urls.set(k, RhythiaX.ChristmasArt.url(D().svg(id, { rich, still, shape })));
      return urls.get(k);
    }
    // Both passes measure every avatar before writing anything, so the page is laid out once, not once per avatar.
    function find() {
      const found = [];
      for (const t of avatars()) {
        const deco = t.el.isConnected ? D().pick(t.id, live, table) : '';
        if (!deco) continue;
        const r = t.el.getBoundingClientRect(), shape = parseFloat(getComputedStyle(t.el).borderTopLeftRadius) >= r.width / 2 - 1 ? 'round' : 'square';
        found.push({ el: t.el, deco, rich: Boolean(t.rich), still: REDUCED || r.width < MOVES_FROM, shape });
      }
      const seen = new Set();
      for (const { el, deco, rich, still, shape } of found) {
        seen.add(el);
        let p = pins.get(el);
        if (!p) { p = document.createElement('i'); p.className = 'xm-pin'; layer.appendChild(p); pins.set(el, p); }
        const k = `${deco}|${rich}|${still}|${shape}`;
        if (p.dataset.look !== k) { p.dataset.look = k; p.style.backgroundImage = art(k, deco, rich, still, shape); }
      }
      for (const [el, p] of pins) if (!seen.has(el)) { p.remove(); pins.delete(el); }
      place();
    }
    function place() {
      raf = 0;
      const page = layer.getBoundingClientRect();
      for (const [p, r] of [...pins].map(([el, pin]) => [pin, el.getBoundingClientRect()])) {
        p.hidden = !r.width;
        if (p.hidden) continue;
        p.style.width = p.style.height = `${Math.round(r.width * 1.8)}px`;
        p.style.transform = `translate(${Math.round(r.left - r.width * 0.4 - page.left)}px,${Math.round(r.top - r.width * 0.6 - page.top)}px)`;
      }
    }
    const moved = () => { if (!raf) raf = requestAnimationFrame(place); };
    // Only a list scrolling inside the page moves its avatars on the page.
    const onScroll = e => { if (e.target !== document) moved(); };
    function set(next) {
      const on = Boolean(next && next.decor !== 'off');
      if (on) {
        live = next; table = D().table(next);
        if (!sized) {
          sized = new ResizeObserver(moved);
          sized.observe(layer);
          addEventListener('scroll', onScroll, { passive: true, capture: true });
        }
        find();
        return;
      }
      live = table = null;
      removeEventListener('scroll', onScroll, { capture: true });
      sized?.disconnect(); sized = null;
      cancelAnimationFrame(raf); raf = 0;
      for (const p of pins.values()) p.remove();
      pins.clear();
    }
    return { set, refresh: () => { if (live) find(); }, destroy: () => set(null) };
  }

  const css = '.xm-pin{position:absolute;left:0;top:0;background:center/100% 100% no-repeat;pointer-events:none}';

  return { create, css };
})();
