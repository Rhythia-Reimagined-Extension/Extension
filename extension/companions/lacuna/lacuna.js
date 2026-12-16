// =============================================
// Reimagined for Rhythia — Lacuna
// =============================================
// The small Rhythian, dressed for Christmas in three looks chosen in the popup (looks/: Christmas, Santa, Reindeer;
// what they share is in carols.js). A click moves a look to its next step (back to the first after the last). Held:
// hands up, eyes squeezed, a blush; let go: lands with a squash and one hop. The accordion is in sounds.js, the
// shared CSS in parts.js. What create() returns is described in companions/host.js.
//
// A look is { name, vw, vh (its drawing's size), w, h, foot, side, fit, css, held (CSS after being held), svg,
// steps: [{ label, face, blush, sound }], pickSound, setup(api) }. Every look starts at its first step.
// setup() may return { step(n, clicked), destroy() }; api.go(n) moves to step n.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.lacuna = Object.assign(RhythiaX.Pets.lacuna || {}, (function () {
  'use strict';

  const L = RhythiaX.Pets.lacuna;
  const ORDER = ['xmas', 'santa', 'reindeer'];
  const BLUSH_AFTER_DROP = 1400;
  // Sounds a look makes by itself (the bell while resting) play only this long after the player last touched
  // it: a profile left open goes quiet, and browsers keep a page silent until the player does something.
  const AMBIENT_MS = 20000;

  function create(ctx) {
    const id = Object.hasOwn(L.looks, ctx.options.lacunaLook) ? ctx.options.lacunaLook : ORDER[0], look = L.looks[id], steps = look.steps;
    const still = Boolean(ctx.still);
    const el = document.createElement('div');
    el.className = still ? 'lac still' : 'lac';
    el.dataset.look = id;
    el.style.width = `${look.w}px`; el.style.height = `${look.h}px`;
    el.innerHTML = `<div class="shadow"></div><svg class="fig" viewBox="0 0 ${look.vw} ${look.vh}" aria-hidden="true" focusable="false">${look.svg}</svg>`;
    let step = 0;
    let touched = -Infinity, paused = false, held = false;
    const timers = new Set(), again = new Map();
    const now = () => performance.now();

    const api = {
      el,
      get step() { return step; },
      get held() { return held; },
      ambient(name) { if (!paused && now() - touched < AMBIENT_MS) ctx.sound(name); },
      later(ms, fn) {
        if (still) return 0;
        const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
        timers.add(t);
        return t;
      },
      cancel(t) { clearTimeout(t); timers.delete(t); },
      every(ms, fn) {
        if (still) return 0;
        const t = setInterval(() => { if (!paused) fn(); }, ms);
        timers.add(t);
        return t;
      },
      // Plays a one-off CSS animation (a class on target for ms) again from its start.
      again(target, cls, ms) {
        if (!target || still) return;
        const list = again.get(target) || {};
        api.cancel(list[cls]);
        target.classList.remove(cls); void target.getBoundingClientRect(); target.classList.add(cls);
        list[cls] = api.later(ms, () => target.classList.remove(cls));
        again.set(target, list);
      },
      face(f) { if (f) el.dataset.face = f; else delete el.dataset.face; },
      go(n) { if (steps[n] && n !== step) { setStep(n, false); ctx.relabel?.(); } },
    };

    const life = (!still && look.setup?.(api)) || {};
    function setStep(next, clicked) {
      step = next;
      el.dataset.step = String(next);
      const s = steps[next];
      api.face(s.face);
      if (s.blush) el.dataset.blush = ''; else delete el.dataset.blush;
      if (clicked && s.sound) ctx.sound(s.sound);
      life.step?.(next, clicked);
    }
    setStep(step, false);

    return {
      el, w: look.w, h: look.h, foot: look.foot, side: look.side, fit: look.fit,
      label: () => `Lacuna ${look.name}, ${steps[step].label}`,
      pause(on) { paused = on; },
      pick() {
        touched = now(); held = true;
        el.classList.remove('drop'); el.classList.add('held', 'blush');
        ctx.sound(look.pickSound);
      },
      land() {
        touched = now(); held = false;
        el.classList.remove('held'); void el.offsetWidth; el.classList.add('drop');
        api.later(700, () => el.classList.remove('drop'));
        api.later(BLUSH_AFTER_DROP, () => { if (!held) el.classList.remove('blush'); });
        ctx.sound('lacunaDrop');
      },
      click() {
        touched = now();
        setStep((step + 1) % steps.length, true);
      },
      destroy() {
        timers.forEach(t => { clearTimeout(t); clearInterval(t); });
        timers.clear();
        life.destroy?.();
      },
    };
  }

  // The looks' CSS goes between the shared parts' and the rules for being held, then each look's `held`.
  const looks = ORDER.map(k => L.looks[k]).filter(Boolean);
  const css = L.partsCss + L.carolCss + looks.map(l => l.css || '').join('') + L.partsLate + looks.map(l => l.held || '').join('');

  return { name: 'Lacuna', css, create };
})());
