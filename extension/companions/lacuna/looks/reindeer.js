// =============================================
// Reimagined for Rhythia — Lacuna Reindeer
// =============================================
// Lacuna as a reindeer: antlers, soft ears and a collar of sleigh bells; it plays Jingle Bells. How a Christmas look
// rests, plays and stops is in ../carols.js.

var RhythiaX = RhythiaX || {};

(function () {
  'use strict';

  const L = RhythiaX.Pets.lacuna, F = L.figure, INK = F.INK;
  // One antler from its root on the head's top corner, mirrored for the other side.
  const ANTLER = 'M100 40 C96 22 88 10 78 -2 M90 18 C80 16 72 10 68 0 M84 6 C88 -4 88 -12 86 -20';
  const antler = flip => `<g${flip ? ' transform="translate(240 0) scale(-1 1)"' : ''}>
    <path d="${ANTLER}" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${ANTLER}" fill="none" stroke="#a8743f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const ear = flip => `<g${flip ? ' transform="translate(240 0) scale(-1 1)"' : ''}><ellipse cx="74" cy="56" rx="13" ry="8" transform="rotate(-28 74 56)" fill="#c89462" stroke="${INK}" stroke-width="7"/>
    <ellipse cx="74" cy="56" rx="6" ry="3" transform="rotate(-28 74 56)" fill="#f2c4b4"/></g>`;
  const sleighBell = x => `<circle cx="${x}" cy="140" r="7" fill="#f5c451" stroke="${INK}" stroke-width="4"/><path d="M${x - 3} 141 H${x + 3}" stroke="${INK}" stroke-width="2"/>`;

  L.looks.reindeer = L.festive('reindeer', {
    name: 'Reindeer', carol: 'jingle',
    svg: `
  ${F.body}
  <g class="lx-neck"><rect x="88" y="120" width="64" height="16" rx="8" fill="#2f8a4b" stroke="${INK}" stroke-width="7"/>
    <path d="M96 128 H144" stroke="#d62839" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 7"/>${[104, 120, 136].map(sleighBell).join('')}</g>
  <g class="lx-top">${antler(false)}${antler(true)}${ear(false)}${ear(true)}</g>
  ${F.head()}
  ${F.handL}
  ${F.handR()}`,
  });
})();
