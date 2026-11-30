// =============================================
// Reimagined for Rhythia — Lacuna Santa
// =============================================
// Lacuna as Santa: the red coat with its white trim, a black belt with a gold buckle, a white beard, a fur collar and
// the hat; it plays We Wish You a Merry Christmas. How a Christmas look rests, plays and stops is in ../carols.js.

var RhythiaX = RhythiaX || {};

(function () {
  'use strict';

  const L = RhythiaX.Pets.lacuna, F = L.figure, INK = F.INK;
  // The beard: soft curls from cheek to cheek under the eyes, and a moustache.
  const BEARD = 'M84 94 C80 104 84 116 92 122 C94 132 104 138 112 136 C116 142 124 142 128 136 C136 138 146 132 148 122 C156 116 160 104 156 94 C146 102 134 98 120 98 C106 98 94 102 84 94 Z';

  L.looks.santa = L.festive('santa', {
    name: 'Santa', carol: 'wish',
    svg: `
  <g class="lx-body">
    <rect x="97" y="146" width="46" height="82" rx="22" fill="#d62839" stroke="${INK}" stroke-width="11"/>
    <path d="M100 212 H140" stroke="#fff" stroke-width="9" stroke-linecap="round"/>
    <rect x="95" y="180" width="50" height="11" fill="${INK}"/>
    <rect x="113" y="178" width="14" height="15" rx="2" fill="none" stroke="#f5c451" stroke-width="4"/>
    <path d="M120 152 V176" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>
  </g>
  <g class="lx-neck"><rect x="90" y="120" width="60" height="20" rx="10" fill="#fff" stroke="${INK}" stroke-width="8"/></g>
  ${F.head('', `<path d="${BEARD}" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M100 100 C106 94 114 96 120 101 C126 96 134 94 140 100 C134 106 126 106 120 102 C114 106 106 106 100 100 Z" fill="#fff" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M98 116 C104 122 112 124 118 122 M122 124 C130 126 138 122 142 116" fill="none" stroke="#d7dde6" stroke-width="3" stroke-linecap="round"/>`)}
  <g class="lx-top">
    <g class="lx-tip"><path d="M138 4 C156 2 172 14 178 30 C180 35 176 39 172 36 C166 26 156 20 146 20 Z" fill="#d62839" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
      <circle cx="176" cy="38" r="12" fill="#fff" stroke="${INK}" stroke-width="8"/></g>
    <path d="M86 32 C88 4 108 -12 134 -10 C142 -9 146 0 146 20 C148 24 150 28 152 32 Z" fill="#d62839" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>
    <rect x="74" y="24" width="92" height="22" rx="11" fill="#fff" stroke="${INK}" stroke-width="8"/>
  </g>
  ${F.handL}
  ${F.handR()}`,
  });
})();
