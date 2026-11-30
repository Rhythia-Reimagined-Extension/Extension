// =============================================
// Reimagined for Rhythia — click bursts
// =============================================
// A click sends a few snowflakes or gold sparkles out from where the player clicked; they fade in about 0.6 s. They
// are drawn in the Christmas front layer, which takes no clicks (seasonal/christmas/christmas.js). At most one burst
// every 90 ms, so a fast double click does not pile them up. Nothing with reduced motion.
//
//   const sp = RhythiaX.ChristmasSparks.create(layer);
//   sp.set({ click: 'off' | 'snow' | 'sparkle', light });
//   sp.destroy();

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasSparks = (function () {
  'use strict';

  const A = () => RhythiaX.ChristmasArt;
  const REDUCED = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GAP_MS = 90, COUNT = 7;

  function create(layer) {
    let o = { click: 'off', light: false }, last = 0;

    function particle(kind) {
      const el = document.createElement('i');
      el.className = 'xm-p';
      const size = kind === 'snow' ? 9 + Math.random() * 7 : 8 + Math.random() * 8;
      el.style.width = el.style.height = `${size}px`;
      el.innerHTML = kind === 'snow'
        ? `<svg viewBox="-12 -12 24 24" aria-hidden="true">${A().flake(o.light ? '#7f97b3' : '#ffffff', 2)}</svg>`
        : `<svg viewBox="-10 -10 20 20" aria-hidden="true"><defs><linearGradient id="xmg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#d97706"/></linearGradient></defs>${A().star4(0, 0, 9, 'url(#xmg)')}</svg>`;
      return el;
    }
    function burst(x, y) {
      if (!layer.isConnected) return;
      for (let i = 0; i < COUNT; i++) {
        const p = particle(o.click), a = (i / COUNT) * Math.PI * 2 + Math.random() * 0.6, d = 22 + Math.random() * 26;
        p.style.left = `${x}px`; p.style.top = `${y}px`;
        layer.appendChild(p);
        const dx = Math.cos(a) * d, dy = Math.sin(a) * d, turn = (Math.random() - 0.5) * 160;
        const anim = p.animate([
          { transform: 'translate(-50%,-50%) scale(.4) rotate(0deg)', opacity: 0 },
          { transform: `translate(calc(-50% + ${dx * 0.55}px),calc(-50% + ${dy * 0.55}px)) scale(1) rotate(${turn * 0.5}deg)`, opacity: 1, offset: 0.35 },
          { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy + 10}px)) scale(.7) rotate(${turn}deg)`, opacity: 0 },
        ], { duration: 560 + Math.random() * 160, easing: 'cubic-bezier(.2,.7,.2,1)' });
        anim.finished.then(() => p.remove(), () => p.remove());
      }
    }
    function onPointer(e) {
      if (REDUCED || o.click === 'off' || e.button !== 0 || !e.isTrusted) return;
      const now = performance.now();
      if (now - last < GAP_MS) return;
      last = now;
      burst(e.clientX, e.clientY);
    }
    document.addEventListener('pointerdown', onPointer, true);

    return {
      set(next) { o = { ...o, ...next }; },
      destroy() { document.removeEventListener('pointerdown', onPointer, true); },
    };
  }

  const css = `
.xm-p{position:fixed;display:block;pointer-events:none;will-change:transform,opacity}
.xm-p svg{display:block;width:100%;height:100%;overflow:visible}
`;

  return { create, css };
})();
