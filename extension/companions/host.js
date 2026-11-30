// =============================================
// Reimagined for Rhythia — the companion
// =============================================
// A small companion that stands beside the profile's avatar: Lacuna, the cat or the Rhythia Cube (one
// folder each here in companions/), chosen in the popup's Christmas tab. Click it and it reacts; hold and drag it to move
// it: it is lifted, swings with the drag and falls where it is let go. Where it stands (from the avatar) is
// saved per look (PLACE_KEYS); the popup's Reset position removes both, and it goes back beside the avatar. Exodus
// (exodus/core/shell.js) and Classic (legacy/content/features/companion/service.js) mount it; it knows neither of
// them, only the avatar element they point it at.
//
// A kind (RhythiaX.Pets[name]) is { name, css (optional), create(ctx) }. ctx: sound(name), say(text), shift(dx, dy), relabel(),
// options (the popup's companion settings), still.
// create() returns { el, w, h, foot (empty px under the feet), side (empty px at each side), fit (how tall
// the drawing itself is, for previews), label(),
// pick(), land() or, for a kind that moves itself (custom), swing(vx) and drop(); click(),
// pause(on), destroy() }.

var RhythiaX = RhythiaX || {};

RhythiaX.Companion = (function () {
  'use strict';

  const SETTINGS_KEY = 'rhythiaxCompanion';
  // Where it stands, per look: { fx, fy }.
  const PLACE_KEYS = { exodus: 'rhythiaxCompanionExodus', classic: 'rhythiaxCompanionClassic' };
  const DEFAULTS = { pet: 'lacuna', lacunaLook: 'xmas', catPose: 'sit', sound: true, volume: 60 };
  const EDGE = 8, SLOP = 5, LIFT = 22;

  const HOST_CSS = `
:host{display:block;position:absolute;left:0;top:0;z-index:30;contain:layout style}
:host([hidden]){display:none}
.box{position:relative;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;outline:none;-webkit-tap-highlight-color:transparent}
.box:focus-visible{outline:2px solid #f3b652;outline-offset:2px;border-radius:14px}
.box.held{cursor:grabbing}
.tilt{transform-origin:50% 8%}
.say{position:absolute;left:50%;top:-4px;font:600 14px/1 system-ui,"Segoe UI",sans-serif;color:#e9d5ff;pointer-events:none;opacity:0;white-space:nowrap;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.say.on{animation:say 1.8s ease-out}
@keyframes say{0%{opacity:0;transform:translate(-50%,6px)}15%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-14px)}}
.off *{animation-play-state:paused!important}`;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const num = v => (Number.isFinite(v) && Math.abs(v) < 20000 ? v : null);
  const storage = () => (typeof chrome !== 'undefined' && chrome.storage?.local) || null;

  // The popup's companion settings with defaults filled in and unknown values dropped.
  function settingsOf(raw) {
    const s = { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
    if (!RhythiaX.Pets?.[s.pet]) s.pet = DEFAULTS.pet;
    if (!RhythiaX.Pets?.lacuna?.looks?.[s.lacunaLook]) s.lacunaLook = DEFAULTS.lacunaLook;
    if (!RhythiaX.Pets?.cat?.POSES?.includes(s.catPose)) s.catPose = DEFAULTS.catPose;
    s.sound = s.sound !== false;
    s.volume = clamp(Number.isFinite(+s.volume) ? +s.volume : DEFAULTS.volume, 0, 100);
    return s;
  }
  function applySound(s) { RhythiaX.PetSounds?.setEnabled(s.sound); RhythiaX.PetSounds?.setVolume(s.volume / 100); }

  // opts.anchor(): the avatar element it stands beside, asked again on every placement (a page may draw a
  // new one). opts.key: the chrome.storage.local key its place is saved under. opts.gap: the space left
  // between the drawing and the avatar, in px.
  function mount(opts) {
    const anchorOf = typeof opts?.anchor === 'function' ? opts.anchor : () => null;
    const key = String(opts?.key || '');
    const gap = Number.isFinite(opts?.gap) ? opts.gap : 24;
    // A page without the parts it needs (an old browser, a test page) gets no companion.
    const host = document.createElement('rhythiax-companion');
    if (typeof host.attachShadow !== 'function' || typeof ResizeObserver === 'undefined' || typeof IntersectionObserver === 'undefined' || !RhythiaX.Pets) return null;
    const ac = new AbortController(), sig = { signal: ac.signal };
    const root = host.attachShadow({ mode: 'open' });
    host.hidden = true;
    (document.body || document.documentElement).appendChild(host);

    let settings = settingsOf(null);
    // Saved place: the feet's middle, from the avatar's top-left corner; null until it is first moved.
    let saved = null;
    let pet = null, box = null, lift = null, tilt = null, sayEl = null;
    let anchor = null, left = 0, top = 0, press = null, visible = true, redrawLater = false;
    const timers = [];

    const sound = name => RhythiaX.PetSounds?.play(name);
    function say(text) { if (!sayEl) return; sayEl.textContent = text; sayEl.classList.remove('on'); void sayEl.offsetWidth; sayEl.classList.add('on'); }
    function label() { box?.setAttribute('aria-label', `${pet?.label?.() || 'Companion'}. Click to play, drag to move.`); }
    function save() {
      const s = storage();
      if (!s || !key) return;
      try { s.set({ [key]: { fx: saved?.fx ?? null, fy: saved?.fy ?? null } }); } catch (_) {}
    }

    // The kind chosen in the popup, drawn into the box (again whenever the choice changes).
    function build() {
      pet?.destroy?.();
      const kind = RhythiaX.Pets[settings.pet];
      root.innerHTML = `<style>${HOST_CSS}${kind.css || ''}</style><div class="box" role="button" tabindex="0"><div class="lift"><div class="tilt"></div></div><span class="say"></span></div>`;
      box = root.querySelector('.box'); lift = root.querySelector('.lift'); tilt = root.querySelector('.tilt'); sayEl = root.querySelector('.say');
      pet = kind.create({ sound, say, shift, relabel: label, options: settings, still: false });
      tilt.appendChild(pet.el);
      box.style.width = `${pet.w}px`; box.style.height = `${pet.h}px`;
      box.classList.toggle('off', !visible);
      pet.pause?.(!visible);
      label();
      io.disconnect(); io.observe(box);
      place();
    }

    // Page coordinates of the box an absolutely placed element of <body> is laid out in.
    function origin() {
      const parent = host.offsetParent;
      if (!parent || getComputedStyle(parent).position === 'static') return { x: 0, y: 0 };
      const r = parent.getBoundingClientRect();
      return { x: r.left + scrollX, y: r.top + scrollY };
    }
    function anchorBox() {
      const el = anchorOf();
      if (el !== anchor) { if (anchor) ro.unobserve(anchor); anchor = el || null; if (anchor) ro.observe(anchor); }
      if (!anchor?.isConnected) return null;
      const r = anchor.getBoundingClientRect();
      return r.width || r.height ? { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } : null;
    }
    function moveTo(x, y) {
      const o = origin();
      left = x; top = y;
      host.style.left = `${Math.round(x - o.x)}px`;
      host.style.top = `${Math.round(y - o.y)}px`;
    }
    const feet = () => ({ x: left + pet.w / 2, y: top + pet.h - pet.foot });
    const clampX = x => clamp(x, EDGE - pet.side, Math.max(EDGE, document.documentElement.clientWidth - pet.w + pet.side - EDGE));
    // Stands left of the avatar, feet level with its bottom edge. With no room there (a narrow window) it
    // stays away, unless the player put it somewhere; a saved place is kept inside the page's width.
    function place() {
      if (press?.moved || !pet) return;
      const a = anchorBox();
      if (!a) { host.hidden = true; return; }
      let x, y;
      if (saved) {
        x = clampX(a.x + saved.fx - pet.w / 2);
        y = Math.max(EDGE, a.y + saved.fy - pet.h + pet.foot);
      } else {
        x = a.x - gap - pet.w + pet.side;
        y = a.y + a.h - pet.h + pet.foot;
        if (x + pet.side < EDGE) { host.hidden = true; return; }
      }
      moveTo(x, y);
      host.hidden = false;
    }
    function remember() {
      const a = anchorBox();
      if (!a) return;
      const f = feet();
      saved = { fx: Math.round(f.x - a.x), fy: Math.round(f.y - a.y) };
      save();
    }
    // A kind that moved itself while settling (the cube tipping over) moves the box with it.
    function shift(dx, dy) { moveTo(clampX(left + dx), Math.max(EDGE, top + dy)); remember(); }

    let queued = 0;
    const replace = () => { if (!queued) queued = requestAnimationFrame(() => { queued = 0; place(); }); };
    const ro = new ResizeObserver(replace);
    ro.observe(document.documentElement);
    addEventListener('resize', replace, sig);
    // Pages slide their header in when they open; look again once it has settled.
    for (const ms of [150, 600, 1200]) timers.push(setTimeout(replace, ms));
    // Nothing animates while it is off screen.
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; box?.classList.toggle('off', !visible); pet?.pause?.(!visible); });

    // ─── Holding and dragging ──────
    let vx = 0, lastX = 0, lastT = 0, angle = 0, frame = 0;
    function swing() {
      vx *= 0.86;
      angle += (clamp(vx * 14, -22, 22) - angle) * 0.18;
      tilt.style.transform = `rotate(${angle.toFixed(2)}deg)`;
      frame = requestAnimationFrame(swing);
    }
    function hold() {
      box.classList.add('held');
      vx = 0; angle = 0;
      pet.pick();
      if (pet.custom) return;
      lift.getAnimations().forEach(a => a.cancel());
      lift.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${LIFT}px)` }], { duration: 230, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards' });
      frame = requestAnimationFrame(swing);
    }
    function letGo() {
      box.classList.remove('held');
      remember();
      if (pet.custom) { pet.drop(); return; }
      cancelAnimationFrame(frame);
      tilt.style.transform = '';
      tilt.animate([{ transform: `rotate(${angle}deg)` }, { transform: `rotate(${-angle * 0.3}deg)` }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
      // It falls from where it was lifted to, faster and faster, then lands.
      const now = pet;
      lift.getAnimations().forEach(a => a.cancel());
      lift.animate([{ transform: `translateY(-${LIFT}px)` }, { transform: 'translateY(0)' }], { duration: 190, easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' })
        .finished.then(() => { if (pet === now) { pet.land(); save(); } }, () => {});
    }
    function react() { pet.click(); label(); save(); }

    root.addEventListener('pointerdown', e => {
      if (e.button !== 0 || press || !box?.contains(e.target)) return;
      e.preventDefault();
      try { box.setPointerCapture(e.pointerId); } catch (_) {}
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.pageX - left, dy: e.pageY - top, moved: false };
    }, sig);
    root.addEventListener('pointermove', e => {
      if (!press || e.pointerId !== press.id) return;
      if (!press.moved) {
        if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < SLOP) return;
        press.moved = true; lastX = e.clientX; lastT = performance.now();
        hold();
      }
      const now = performance.now(), dt = Math.max(1, now - lastT);
      vx = vx * 0.6 + ((e.clientX - lastX) / dt) * 0.4;
      lastX = e.clientX; lastT = now;
      pet.swing?.(vx);
      moveTo(clampX(e.pageX - press.dx), Math.max(EDGE + LIFT, e.pageY - press.dy));
    }, sig);
    function release(e) {
      if (!press || e.pointerId !== press.id) return;
      const was = press;
      press = null;
      if (was.moved) letGo();
      else if (e.type === 'pointerup') react();
      // A choice made in the popup while it was held is drawn now.
      if (redrawLater) { redrawLater = false; build(); }
    }
    root.addEventListener('pointerup', release, sig);
    root.addEventListener('pointercancel', release, sig);
    root.addEventListener('lostpointercapture', release, sig);

    // Keyboard: Enter or Space plays, the arrows move it (Shift for larger steps).
    const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    root.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); react(); return; }
      const step = STEP[e.key];
      if (!step || !anchorBox()) return;
      e.preventDefault();
      const n = e.shiftKey ? 40 : 10;
      moveTo(clampX(left + step[0] * n), Math.max(EDGE, top + step[1] * n));
      remember();
    }, sig);

    // The companion settings, the saved place, then the first drawing. A change in the popup redraws it.
    const s = storage();
    const start = got => {
      if (ac.signal.aborted) return;
      settings = settingsOf(got?.[SETTINGS_KEY]);
      applySound(settings);
      const v = got?.[key];
      if (v && typeof v === 'object') {
        const fx = num(v.fx), fy = num(v.fy);
        if (fx !== null && fy !== null) saved = { fx, fy };
      }
      build();
    };
    if (s) {
      try { s.get([SETTINGS_KEY, key].filter(Boolean), start); } catch (_) { start(null); }
      const onChange = (changes, area) => {
        if (area !== 'local' || ac.signal.aborted) return;
        // Reset position in the popup: back beside the avatar (unless it is held now).
        if (key && key in changes && changes[key].newValue === undefined && saved) { saved = null; place(); }
        if (!(SETTINGS_KEY in changes)) return;
        const next = settingsOf(changes[SETTINGS_KEY].newValue);
        const redraw = ['pet', 'lacunaLook', 'catPose'].some(k => next[k] !== settings[k]);
        settings = next;
        applySound(settings);
        if (redraw && press) redrawLater = true;
        else if (redraw) build();
      };
      chrome.storage.onChanged.addListener(onChange);
      ac.signal.addEventListener('abort', () => chrome.storage.onChanged.removeListener(onChange));
    } else start(null);

    return {
      // Placed again now, e.g. after the page drew a new header.
      refresh: replace,
      destroy() {
        ac.abort();
        ro.disconnect();
        io.disconnect();
        cancelAnimationFrame(frame);
        cancelAnimationFrame(queued);
        timers.forEach(clearTimeout);
        pet?.destroy?.();
        RhythiaX.PetSounds?.stop();
        host.remove();
      },
    };
  }

  // SETTINGS_KEY, DEFAULTS and settingsOf are read by the tests (the popup's defaults must match).
  return { mount, SETTINGS_KEY, PLACE_KEYS, DEFAULTS, settingsOf };
})();
