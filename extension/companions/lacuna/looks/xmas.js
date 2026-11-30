// =============================================
// Reimagined for Rhythia — Lacuna Christmas
// =============================================
// Lacuna in a Santa hat and a striped scarf, a bell in its right hand; it plays Deck the Halls. How a Christmas look
// rests, plays and stops is in ../carols.js.

var RhythiaX = RhythiaX || {};

(function () {
  'use strict';

  const L = RhythiaX.Pets.lacuna, F = L.figure, INK = F.INK;

  L.looks.xmas = L.festive('xmas', {
    name: 'Christmas', carol: 'deck',
    svg: `
  ${F.body}
  <g class="lx-neck">
    <rect x="124" y="128" width="20" height="58" rx="7" fill="#d62839" stroke="${INK}" stroke-width="8" transform="rotate(9 134 128)"/>
    <path d="M128 160 L146 163 M126 172 L144 175" stroke="#fff" stroke-width="4" stroke-linecap="round" transform="rotate(9 134 128)"/>
    <rect x="88" y="118" width="64" height="22" rx="11" fill="#d62839" stroke="${INK}" stroke-width="8"/>
    <path d="M100 129 H140" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 8"/>
  </g>
  ${F.head()}
  <g class="lx-top">
    <g class="lx-tip"><path d="M138 4 C156 2 172 14 178 30 C180 35 176 39 172 36 C166 26 156 20 146 20 Z" fill="#e23b3b" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
      <circle cx="176" cy="38" r="12" fill="#fff" stroke="${INK}" stroke-width="8"/></g>
    <path d="M86 32 C88 4 108 -12 134 -10 C142 -9 146 0 146 20 C148 24 150 28 152 32 Z" fill="#e23b3b" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    <path d="M100 22 C104 6 116 -2 128 -4" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>
    <rect x="74" y="24" width="92" height="22" rx="11" fill="#fff" stroke="${INK}" stroke-width="8"/>
  </g>
  ${F.handL}
  ${F.handR()}`,
  });
})();
