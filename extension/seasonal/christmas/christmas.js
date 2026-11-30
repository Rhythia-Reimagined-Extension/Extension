// =============================================
// Reimagined for Rhythia — Christmas on the page
// =============================================
// Puts the Christmas event on a page, for either look. The look passes what only it knows (where its content
// column and top bar are, whether it shows the page, its page colour, its own CSS for decorations on its avatars);
// everything else is here:
// - The settings (seasonal/season.js): read from chrome.storage, followed when the popup changes them, and checked
//   again at midnight, so the event starts and ends by itself.
// - Two layers. Behind the page's content: the scene (seasonal/christmas/scene.js) and the snow
//   (seasonal/christmas/snow.js). Over it, taking no clicks: the click bursts (seasonal/christmas/sparks.js) and
//   decorations held over avatars (seasonal/christmas/pins.js). The garland hangs under the look's top bar.
// - The scene: the one chosen, or with Mixed another one on each page the look shows (page()), never the same twice
//   in a row.
// - Once a season, a card in the corner says the effects are on, with Turn off.
// Nothing runs while the look does not show the page (Exodus gave it to Classic, or the other way round), and the
// motion stops in a hidden tab.
//
//   const xm = RhythiaX.Christmas.start({
//     back: () => element,          // the snow and the scene go in here, first, behind everything else in it
//     front: () => element,         // the bursts and held decorations go in here, last
//     styles: () => node,           // where the event's <style> goes (a shadow root or document.head)
//     showing: () => bool,          // the look shows the page now
//     light: () => bool,            // the page is light
//     page: () => '#rrggbb',        // the page colour, for the trees in the distance
//     column: () => ({ left, right }) | null,  // the content column, in window pixels
//     bar: () => element | null,    // the top bar, for the garland (positioned, so the garland can hang from it)
//     css: live => string,          // the look's own rules while the event runs (decorations on its avatars)
//     pins: { find, top } | null,   // decorations held over avatars that cannot wear one (seasonal/christmas/pins.js)
//     theme: { model, name },       // the look's own themes (shared/exodus-themes.js or classic-themes.js), for Try Snowing Dark
//     onLive: live => {},           // told each time what runs changes (null: nothing)
//   });
//   xm.refresh();   // after the look redrew its page or changed its colours
//   xm.page();      // the look shows another page: Mixed picks another scene
//   xm.avatars();   // the page changed: the held decorations (pins) find its avatars again

var RhythiaX = RhythiaX || {};

RhythiaX.Christmas = (function () {
  'use strict';

  const S = () => RhythiaX.Season;
  // The Christmas theme the event's card offers to try (seasonal/christmas/themes.js).
  const TRY = 'Snowing Dark';
  // Missing where a page runs the look without the extension's storage (a test's stand-in): then nothing runs.
  const storage = () => (typeof chrome !== 'undefined' ? chrome.storage : null);
  const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The layer rules. The back layer sits under the content (z-index -1 among the look's background layers, which
  // are lower: see exodus/core/own-theme.js); the front layer over everything, taking no clicks itself. Held
  // decorations have a layer of their own over the page but under its dialogs and menus (z-index 50 on Rhythia's page).
  const LAYER_CSS = `
.xm-back{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;contain:strict}
.xm-back canvas{position:absolute;inset:0;display:block}
.xm-back canvas[hidden]{display:none}
.xm-back .xm-snow.col{--m:linear-gradient(90deg,#000 calc(var(--col-l) - 60px),rgba(0,0,0,.32) calc(var(--col-l) + 100px),rgba(0,0,0,.32) calc(var(--col-r) - 100px),#000 calc(var(--col-r) + 60px));-webkit-mask-image:var(--m);mask-image:var(--m)}
.xm-front{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden}
.xm-pins{position:fixed;inset:0;z-index:40;pointer-events:none;overflow:hidden}
`;

  function start(look) {
    let store = {}, live = null, back = null, front = null, pinLayer = null, style = null, snow = null, scene = null, sparks = null, pins = null;
    let midnight = 0, card = null, raf = 0, picked = '', day = '';

    // ─── Layers ───
    function build() {
      const b = look.back?.(), f = look.front?.(), st = look.styles?.();
      if (!b || !f || !st) return false;
      if (!back || !back.isConnected || back.parentNode !== b) {
        back?.remove();
        back = document.createElement('div');
        back.className = 'xm-back';
        back.setAttribute('aria-hidden', 'true');
        b.insertBefore(back, b.firstChild);
        scene?.destroy();
        scene = RhythiaX.ChristmasScene.create(back);
        const canvas = document.createElement('canvas');
        canvas.className = 'xm-snow';
        canvas.hidden = true;
        back.appendChild(canvas);
        snow?.destroy();
        snow = RhythiaX.ChristmasSnow.create(canvas);
      }
      if (!front || !front.isConnected || front.parentNode !== f) {
        front?.remove();
        front = document.createElement('div');
        front.className = 'xm-front';
        f.appendChild(front);
        sparks?.destroy();
        sparks = RhythiaX.ChristmasSparks.create(front);
        pins?.destroy(); pinLayer?.remove();
        pins = pinLayer = null;
        if (look.pins) {
          pinLayer = document.createElement('div');
          pinLayer.className = 'xm-pins';
          f.insertBefore(pinLayer, front);
          pins = RhythiaX.ChristmasPins.create(pinLayer, look.pins);
        }
      }
      if (!style || !style.isConnected || style.parentNode !== st) {
        style?.remove();
        style = document.createElement('style');
        style.id = 'xm-style';
        // In a shadow root the look's own styles come first; the event's rules go in after them.
        st.appendChild(style);
      }
      return true;
    }
    function teardown() {
      snow?.destroy(); scene?.destroy(); sparks?.destroy(); pins?.destroy();
      snow = scene = sparks = pins = null;
      back?.remove(); front?.remove(); style?.remove();
      pinLayer?.remove();
      back = front = pinLayer = style = null;
    }

    // The scene shown: the one chosen, or with Mixed the one picked for this page.
    function sceneOf() {
      if (live.scene !== 'mix') return live.scene;
      if (!picked) { const others = S().SCENES; picked = others[Math.floor(Math.random() * others.length)]; }
      return picked;
    }
    // Another page: Mixed picks again, not the scene just shown.
    function page() {
      if (picked) { const others = S().SCENES.filter(x => x !== picked); picked = others[Math.floor(Math.random() * others.length)]; }
      refresh();
    }
    const moving = () => !REDUCED && !document.hidden && Boolean(live) && look.showing();

    // ─── Drawing what runs ───
    // A new season in which no choice is made yet (no card seen, nothing set in the popup, which marks the season too):
    // the event comes back on, so a Turn off lasts only the Christmas it was made in, and the card asks again.
    function newSeason() {
      const id = S().current(store), key = S().event(id)?.key, tag = id && S().seasonTag(id);
      if (!tag || store[S().NOTICE_KEY] === tag || store[key]?.on !== false) return;
      store = { ...store, [key]: { ...store[key], on: true } };
      storage()?.local?.set({ [key]: store[key] });
    }
    function apply() {
      const was = live;
      newSeason();
      live = S().live(store);
      if (!live || !look.showing()) {
        if (back) teardown();
        if (JSON.stringify(was) !== JSON.stringify(live)) look.onLive?.(live);
        return;
      }
      if (!build()) return;
      const light = Boolean(look.light());
      // Given again only when it changed: the look's rules are large (supporters' banners), and assigning them restyles
      // the whole page.
      const rules = LAYER_CSS + RhythiaX.ChristmasScene.css + RhythiaX.ChristmasSparks.css + (pins ? RhythiaX.ChristmasPins.css : '') + (look.css?.(live, { light }) || '');
      if (style.textContent !== rules) style.textContent = rules;
      scene.set({ scene: sceneOf(), lights: live.lights, light, page: look.page?.() || '#000000', column: look.column, bar: look.bar });
      scene.run(moving());
      snow.set({ amount: live.snow, light });
      snow.run(moving() && live.snow !== 'off');
      fadeOverColumn();
      sparks.set({ click: live.click, light });
      pins?.set(live);
      if (JSON.stringify(was) !== JSON.stringify(live)) look.onLive?.(live);
      notice();
    }
    // Snow falls at about a third over the look's content column, so small text there stays readable, and fully
    // beside it; set again only when the column moved.
    function fadeOverColumn() {
      const el = back?.querySelector('.xm-snow'), col = look.column?.();
      if (!el) return;
      const key = col ? `${Math.round(col.left)},${Math.round(col.right)}` : '';
      if (el.dataset.col === key) return;
      el.dataset.col = key;
      el.classList.toggle('col', Boolean(col));
      if (col) { el.style.setProperty('--col-l', `${Math.round(col.left)}px`); el.style.setProperty('--col-r', `${Math.round(col.right)}px`); }
    }
    // A redraw of the page or a resize: the column and the bar may have moved.
    function refresh() {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; if (live && look.showing()) apply(); else if (back) apply(); });
    }

    // ─── The card, once a season ───
    // Only in a tab the player sees: on 1 December every open tab starts the event at once, and a tab in the background
    // that showed it first would use up the season's card unseen (onVisible shows it there later).
    function notice() {
      const tag = S().seasonTag(live.id);
      if (!tag || document.hidden || store[S().NOTICE_KEY] === tag || card || !RhythiaX.Notices?.show) return;
      // After the online-history card, if both are asked for (shared/notices.js wait); the season counts as seen
      // once the card is drawn.
      card = RhythiaX.Notices.show({
        id: 'season-christmas',
        wait: 1,
        onShow: () => { storage()?.local?.set({ [S().NOTICE_KEY]: tag }); store[S().NOTICE_KEY] = tag; },
        label: 'Christmas',
        title: 'Snow, lights and decorations are on',
        body: ['Reimagined dresses up for Christmas until 6 January. Your theme and settings stay as they are.',
          'Change or turn off each effect in the popup, under Christmas.'],
        actions: [
          { text: 'Keep them', kind: 'primary', run: () => { card?.close(); card = null; } },
          { text: 'Turn off', run: () => { save({ on: false }); card?.close(); card = null; } },
          ...(look.theme && RhythiaX.ChristmasThemes ? [{ text: `Try ${TRY}`, run: tryTheme }] : []),
        ],
      });
    }
    // Try Snowing Dark: that Christmas theme becomes an own theme of this look and is used, as in the popup.
    async function tryTheme() {
      const XT = RhythiaX.ChristmasThemes, { model, name } = look.theme;
      const r = await XT.use(XT.LIST.findIndex(d => d.name === TRY), name, [[model, name]]).catch(() => ({}));
      if (r.full) card?.setStatus(`Your own themes are full (${r.full}). Delete one in the popup first.`);
      else if (r.next) { card?.close(); card = null; }
      else card?.setStatus('Not saved. Try again.');
    }
    function save(patch) {
      const id = live?.id || 'christmas', key = S().event(id)?.key;
      if (!key) return;
      storage()?.local?.get([key], got => storage().local.set({ [key]: { ...(got?.[key] || {}), ...patch } }));
    }

    // ─── Settings and time ───
    function read() {
      storage()?.local?.get(S().STORE_KEYS, got => {
        if (chrome.runtime?.lastError) return;
        store = got || {};
        apply();
      });
    }
    function atMidnight() {
      clearTimeout(midnight);
      day = new Date().toDateString();
      midnight = setTimeout(() => { apply(); atMidnight(); }, S().msToMidnight());
    }
    const onChanged = (changes, area) => {
      if (area !== 'local' || !S().STORE_KEYS.some(k => k in changes)) return;
      for (const k of S().STORE_KEYS) if (k in changes) store[k] = changes[k].newValue;
      apply();
    };
    const onVisible = () => {
      // A computer asleep over midnight may not have run the midnight check.
      if (!document.hidden && new Date().toDateString() !== day) { apply(); atMidnight(); return; }
      if (!snow || !live) return;
      snow.run(moving() && live.snow !== 'off'); scene.run(moving());
      if (!document.hidden) notice();
    };
    // The window's size moves only the scene and the garland (the snow follows it by itself, the pins every frame).
    const onResize = () => scene?.layout();

    storage()?.onChanged?.addListener(onChanged);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('resize', onResize);
    read();
    atMidnight();

    return {
      refresh, page,
      avatars: () => pins?.refresh(),
      get live() { return live; },
    };
  }

  return { start };
})();
