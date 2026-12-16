// =============================================
// Reimagined for Rhythia — decorations held over avatars
// =============================================
// For a page whose avatars cannot wear a decoration themselves (Rhythia's own page under Classic: its avatars clip
// what leaves their box, and React owns their elements), the decorations are drawn in a layer of their own over the
// page and under its dialogs (seasonal/christmas/christmas.js) and kept over each avatar as the page scrolls. Nothing is added to the page.
// Each avatar wears its player's decoration (seasonal/christmas/decor.js), in the same frame as Exodus' (180% of the
// avatar, the avatar at 40%, 60% of it); a large one moves, the small ones hold still. Exodus does not use this.
//
//   const pins = RhythiaX.ChristmasPins.create(layer, { find: () => [{ el, id, rich }], top: () => px });
//   pins.set(live | null);  pins.refresh();  pins.destroy();
// find: the avatars on the page now, each with its player's number and whether the player is a supporter (asked
// again by refresh(), when the look sees its page change); top: where the page starts under a fixed top bar, as a
// decoration over an avatar scrolled under the bar would be drawn over the bar.

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasPins = (function () {
  'use strict';

  const D = () => RhythiaX.ChristmasDecor;
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // From this width an avatar's decoration moves.
  const MOVES_FROM = 60;

  function create(layer, opts) {
    const pins = new Map(), urls = new Map();
    let live = null, table = null, raf = 0, listening = false;

    function art(k, id, rich, still, shape) {
      if (!urls.has(k)) urls.set(k, RhythiaX.ChristmasArt.url(D().svg(id, { rich, still, shape })));
      return urls.get(k);
    }
    // Both passes measure every avatar before writing anything, so the page is laid out once, not once per avatar.
    function find() {
      const found = [];
      for (const t of opts.find()) {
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
      const top = opts.top();
      for (const [p, r] of [...pins].map(([el, pin]) => [pin, el.getBoundingClientRect()])) {
        const w = r.width * 1.8, x = r.left - r.width * 0.4, y = r.top - r.width * 0.6;
        const hidden = !r.width || r.bottom < top || r.top > innerHeight;
        p.hidden = hidden;
        if (hidden) continue;
        p.style.width = p.style.height = `${Math.round(w)}px`;
        p.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
        // Under the top bar the decoration is cut off where the page starts.
        p.style.clipPath = y < top ? `inset(${Math.round(top - y)}px 0 0 0)` : '';
      }
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(place); };
    function set(next) {
      const on = Boolean(next && next.decor !== 'off');
      if (on) {
        live = next; table = D().table(next);
        if (!listening) {
          listening = true;
          addEventListener('scroll', onScroll, { passive: true, capture: true });
          addEventListener('resize', onScroll);
        }
        find();
        return;
      }
      live = table = null;
      removeEventListener('scroll', onScroll, { capture: true });
      removeEventListener('resize', onScroll);
      listening = false;
      cancelAnimationFrame(raf); raf = 0;
      for (const p of pins.values()) p.remove();
      pins.clear();
    }
    return { set, refresh: () => { if (live) find(); }, destroy: () => set(null) };
  }

  const css = '.xm-pin{position:fixed;left:0;top:0;background:center/100% 100% no-repeat;pointer-events:none}';

  return { create, css };
})();
