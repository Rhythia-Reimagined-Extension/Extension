// =============================================
// Reimagined for Rhythia — Lacuna: what every look shares
// =============================================
// The CSS all of Lacuna's looks use: the figure and its shadow, the blink, and being held, dropped and still. `late`
// goes after the looks' own CSS; each look's `held` CSS (carols.js) comes after it, so being held wins over a step's motion.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.lacuna = Object.assign(RhythiaX.Pets.lacuna || {}, (function () {
  'use strict';

  const css = `
.lac{position:relative}
.lac .fig{position:absolute;inset:0;width:100%;height:100%;overflow:visible;transform-origin:50% 86%}
.lac .shadow{position:absolute;left:30%;right:30%;bottom:13px;height:8px;border-radius:50%;background:rgba(0,0,0,.24);transition:opacity .3s,transform .3s}
.lac.held .shadow{opacity:0;transform:scale(.6)}
@keyframes lac-blink{0%,93%,98%,100%{transform:scaleY(1)}95.5%{transform:scaleY(.1)}}`;

  const late = `
@keyframes lh-body{0%,100%{transform:scale(.97,1.04)}50%{transform:scale(.98,1.06) translateY(1px)}}
@keyframes lh-head{0%,100%{transform:translateY(3px) rotate(-4deg)}50%{transform:translateY(4px) rotate(-2deg)}}
.lac.drop .fig{animation:lac-drop .65s ease-out}
.lac.drop .shadow{animation:lac-drop-shadow .65s ease-out}
@keyframes lac-drop{0%{transform:translateY(-6px) scale(.96,1.05)}18%{transform:translateY(0) scale(1.12,.86)}45%{transform:translateY(-16px) scale(.95,1.06)}70%{transform:translateY(0) scale(1.06,.94)}85%{transform:translateY(-3px) scale(.99,1.01)}100%{transform:none}}
@keyframes lac-drop-shadow{0%,18%,70%,100%{transform:scale(1)}45%{transform:scale(.7);opacity:.6}}
.lac.still *{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){.lac *,.lac .fig,.lac .shadow{animation:none!important}}`;

  return { looks: RhythiaX.Pets.lacuna?.looks || {}, partsCss: css, partsLate: late };
})());
