// =============================================
// Reimagined for Rhythia — Christmas scene
// =============================================
// What stands behind the page, in the empty space beside its content column, and the garland, drawn with
// seasonal/christmas/art.js. The scene is one of:
// - forest: a large tree with a star, a smaller one in front and a paler one behind, on each side;
// - tree: one tall Christmas tree dressed in baubles and lights, with presents at its foot;
// - presents: a heap of presents, the upper ones standing on the lids of the lower ones;
// - canes: candy canes standing in the snow, one with a bow, their hooks to either side;
// - stars: stars across the top of the window and now and then one falling, behind the content.
// Every scene but the stars stands in a snow drift at the bottom of the window, its feet in the snow, and only where
// the space beside the column is wide enough, so nothing sits behind text. The garland hangs under the look's top bar:
// a wire in swags between hooks, with a bulb every few steps. Lights: 'off', 'steady' or 'twinkle'. On a light page
// the colours are lighter and the snow has a grey-blue rim, so both read there.
// A little moves on its own: the trees sway, now and then a present hops, the snow glints. Only whole drawings move
// (their opacity, turn or place), which the browser does without drawing them again: the bulbs twinkle in three
// groups, each a layer over its drawing, not one by one.
//
//   const sc = RhythiaX.ChristmasScene.create(layer);           // layer: the element behind the page content
//   sc.set({ scene, lights, light, page: '#rrggbb', column: () => ({ left, right }), bar: () => element|null });
//   sc.layout();   // after a resize or when the column moves
//   sc.run(true / false);   // the falling stars, only while the page is seen
//   sc.destroy();

var RhythiaX = RhythiaX || {};

RhythiaX.ChristmasScene = (function () {
  'use strict';

  const A = () => RhythiaX.ChristmasArt;
  const MIN_SPACE = 120;
  const DRIFT_H = 34;
  const { r1 } = RhythiaX.ThemePictures;

  // ─── Colours (mixed with shared/colour.js, which both looks load first) ───
  function palette(light, page, haze = 0) {
    const p = light
      ? { hi: '#4b9670', mid: '#2f7353', lo: '#1c4c37', snow: '#ffffff', snowEdge: '#a9bccf', trunk: '#6a4b36' }
      : { hi: '#2f6e50', mid: '#1d4d38', lo: '#0f2d21', snow: '#eef4fa', snowEdge: '#c3d1e0', trunk: '#3c2b21' };
    if (!haze) return p;
    // A tree further back takes on some of the page's colour, as if seen through the cold air.
    return Object.fromEntries(Object.entries(p).map(([k, v]) => [k, RhythiaX.Colour.mix(v, page, haze)]));
  }

  // ─── Twinkling ───
  // Bulbs in three groups, neighbours in different ones: each group is a layer with the drawing's viewBox over it and
  // fades on its own rhythm. phase moves all three, so two drawings never twinkle together.
  const TWINKLE = [[2.6, 0], [3.4, 1.2], [4.2, 2.5]];
  function twinkling(viewBox, marks, phase = 0, { cls = 'xm-tw', attrs = '', css = '' } = {}) {
    return TWINKLE.map(([d, o], g) => {
      const body = marks.filter((_, i) => i % TWINKLE.length === g).join('');
      return body ? `<svg class="${cls}" viewBox="${viewBox}"${attrs} style="--d:${d}s;--o:-${r1((o + phase) % d)}s${css}" aria-hidden="true">${body}</svg>` : '';
    }).join('');
  }

  // ─── Pieces, each placed from the window's edge (edge: 'left' or 'right') ───
  let uid = 0;
  const place = (edge, x, w, h, extra = '') => `style="${edge}:${r1(x)}px;width:${r1(w)}px;height:${r1(h)}px${extra}"`;
  // A tree swaying a little from its foot, its bulbs in layers over it.
  function treeSvg(pal, edge, x, width, { lights, star, baubles }) {
    const id = ++uid, T = A().tree(pal, `xt${id}`), k = width / T.width, box = `0 -6 ${T.width} ${T.height + 6}`;
    const bulbs = lights === 'off' ? [] : T.lights.map(([bx, by], i) => `<circle cx="${bx}" cy="${by}" r="2.6" fill="${A().BULBS[(i * 5 + id) % A().BULBS.length]}"/>`
      + `<circle cx="${r1(bx - 0.8)}" cy="${r1(by - 0.8)}" r=".8" fill="#fff" opacity=".75"/>`);
    const top = star ? `<g transform="translate(60 6)">${A().goldDefs(`xs${id}`)}${A().starBody(0, 0, 9, `xs${id}`)}</g>` : '';
    return `<div class="xm-piece xm-sway" ${place(edge, x, width, (T.height + 6) * k, `;--sw:${r1(7 + (id % 4) * 1.3)}s;--so:-${id % 7}s`)}>`
      + `<svg viewBox="${box}" aria-hidden="true">${T.svg}${baubles ? A().baubles(`xb${id}`) : ''}${top}</svg>${twinkling(box, bulbs, id * 0.7)}</div>`;
  }
  // A present whose foot is bottom px above the window's edge (in the snow, or on the lid of the one under it), snow on
  // its lid, leaning by tilt degrees. hop: it hops now and then, that many seconds into its loop (-1: it never does).
  // Its drawing is 56 wide and 44 tall; the box' foot is 2 above the drawing's bottom, the lid's top 40.
  const IN_SNOW = 9;
  function presentSvg(edge, x, size, wrap, bottom, tilt = 0, hop = -1) {
    const turn = edge === 'left' ? tilt : -tilt;
    return `<svg class="xm-piece${hop >= 0 ? ' xm-hop' : ''}" viewBox="4 18 56 44" ${place(edge, x, size, size * 44 / 56, `;bottom:${r1(bottom)}px${turn ? `;transform:rotate(${turn}deg);transform-origin:50% 90%` : ''}${hop >= 0 ? `;--ho:-${hop}s` : ''}`)} aria-hidden="true">${A().present(wrap, true)}</svg>`;
  }
  // Where a present of size z stands on one of size under whose foot is at b: on its lid, a little into the snow there.
  const onLid = (b, under, z) => b + under * 40 / 56 - z * 2 / 56 - 1.5;
  // A cane whose stick stands x px from the edge, leaning by tilt degrees from its foot; flip: its hook to the other side.
  // In its 40 wide drawing the stick is at 30 (at 10 when flipped), its hook reaching to 12.
  function caneSvg(edge, x, h, tilt, bow, flip) {
    const cane = RhythiaX.ChristmasDecor.caneShape(30, 14, 112, 9, undefined, 8);
    const ribbon = bow ? '<g transform="translate(30 30)"><path d="M0 0 C-9 -9 -18 -4 -16 2 C-14 7 -7 5 0 0 Z M0 0 C9 -9 18 -4 16 2 C14 7 7 5 0 0 Z" fill="#2f8a4b"/>'
      + '<path d="M-1 1 L-6 14 M1 1 L6 14" stroke="#2f8a4b" stroke-width="3" stroke-linecap="round"/><circle r="3" fill="#23703c"/></g>' : '';
    const w = h * 40 / 116, stick = flip ? 10 : 30;
    return `<svg class="xm-piece" viewBox="0 0 40 116" ${place(edge, x - w * (edge === 'left' ? stick : 40 - stick) / 40, w, h, `;transform:rotate(${edge === 'left' ? tilt : -tilt}deg)${flip ? ' scaleX(-1)' : ''};transform-origin:50% 100%`)} aria-hidden="true">${cane}${ribbon}</svg>`;
  }

  // The drift the scene stands in: low rounded hills from the window's edge, the lit side on top, their top between 15
  // and 25 px above the window's bottom. Towards the content column it slopes down to nothing over the last
  // taper(width) px, so it ends in the snow instead of being cut off at the column. Drawn for the left side (the column
  // on its right); the right side's is its mirror.
  const taper = width => Math.min(64, Math.max(30, width * 0.2));
  function driftSvg(width, pal, light, edge) {
    const bumps = Math.max(2, Math.round(width / 90)), hills = width - taper(width);
    let d = `M0 ${DRIFT_H} L0 18`, end = 0;
    for (let i = 0; i < bumps; i++) {
      const x0 = (i / bumps) * hills, x1 = ((i + 1) / bumps) * hills, top = 6 + ((i * 7) % 3) * 4;
      end = 16 + (i % 2) * 3;
      d += ` C${r1(x0 + (x1 - x0) * 0.3)} ${top} ${r1(x0 + (x1 - x0) * 0.7)} ${top} ${r1(x1)} ${end}`;
    }
    d += ` C${r1(hills + (width - hills) * 0.45)} ${end} ${r1(hills + (width - hills) * 0.55)} ${DRIFT_H - 1} ${r1(width)} ${DRIFT_H} Z`;
    return `<svg class="xm-drift" viewBox="0 0 ${r1(width)} ${DRIFT_H}" preserveAspectRatio="none" style="width:${r1(width)}px;height:${DRIFT_H}px${edge === 'right' ? ';transform:scaleX(-1)' : ''}" aria-hidden="true">`
      + `<path d="${d}" fill="${pal.snow}" stroke="${light ? pal.snowEdge : 'none'}" stroke-width="1"/></svg>`;
  }
  // Glints in the drift: a few small sparkles, each lighting up now and then on its own rhythm, low enough to be on the
  // snow wherever its top is, so never on the slope down by the column.
  function glints(space, edge) {
    const rnd = A().random(Math.round(space)), n = Math.max(2, Math.round(space / 110)), cut = taper(space), from = edge === 'right' ? cut : 0;
    let out = '';
    for (let i = 0; i < n; i++) {
      out += `<i class="xm-glint" style="left:${r1(from + (i + 0.2 + rnd() * 0.6) / n * (space - cut))}px;bottom:${r1(3 + rnd() * 5)}px;--d:${r1(5 + rnd() * 4)}s;--o:-${r1(rnd() * 8)}s">`
        + `<svg viewBox="-6 -6 12 12" aria-hidden="true">${A().star4(0, 0, 5.6, '#9fbfe4')}<circle r="1.2" fill="#fff"/></svg></i>`;
    }
    return out;
  }

  // ─── One side of the scene: the space beside the column, from the window's edge ───
  // The pieces stand in the room the full drift has: the space less its slope down by the column.
  function side(scene, space, o, edge) {
    const room = space - taper(space);
    const H = window.innerHeight, pal = palette(o.light, o.page), big = Math.min(room * 0.5, 230, H * 0.62 * 120 / 206);
    let pieces = '';
    if (scene === 'forest') {
      const xBig = room * 0.1;
      pieces = treeSvg(palette(o.light, o.page, o.light ? 0.45 : 0.4), edge, xBig + big * 0.62, big * 0.72, { lights: o.lights })
        + treeSvg(pal, edge, xBig, big, { lights: o.lights, star: true })
        + treeSvg(pal, edge, xBig + big * 0.78, big * 0.55, { lights: o.lights });
    } else if (scene === 'tree') {
      const w = Math.min(room * 0.62, 280, H * 0.72 * 120 / 206), x = Math.max(8, (room - w) / 2 - room * 0.04);
      // [from the tree's left in its widths, size, paper, how far it leans, hop]
      pieces = treeSvg(pal, edge, x, w, { lights: o.lights, star: true, baubles: true })
        + [[-0.08, 0.3, 0, -4, -1], [0.68, 0.26, 2, 6, -1], [0.4, 0.2, 3, 0, 3], [0.88, 0.17, 1, 82, -1]]
          .map(([dx, s, wrap, tilt, hop]) => presentSvg(edge, x + w * dx, w * s, wrap + (edge === 'right' ? 1 : 0), IN_SNOW, tilt, hop)).join('');
    } else if (scene === 'presents') {
      const s = Math.min(room * 0.28, 110);
      // [from the heap's left in sizes, size, paper, the one it stands on (-1: the snow), how far it leans, hop]. Only ones
      // with nothing on them hop; the last one fell over. The heap is about 3.3 sizes wide, in the middle of the room.
      const HEAP = [[0, 1, 0, -1, -3, -1], [1.06, 0.86, 2, -1, 5, -1], [2, 0.72, 1, -1, -6, 4.5], [0.14, 0.7, 3, 0, 8, -1], [1.18, 0.58, 4, 1, -10, -1], [0.28, 0.46, 0, 3, 4, 1.5], [2.8, 0.42, 3, -1, 84, -1]];
      const left = Math.max(8, (room - 3.3 * s) / 2), feet = [];
      pieces = HEAP.map(([dx, k, wrap, on, tilt, hop], i) => {
        feet[i] = on < 0 ? IN_SNOW : onLid(feet[on], s * HEAP[on][1], s * k);
        return presentSvg(edge, left + s * dx, s * k, wrap + (edge === 'right' ? 2 : 0), feet[i], tilt, hop);
      }).join('');
    } else if (scene === 'canes') {
      const h = Math.min(H * 0.5, room * 1.15, 360);
      // [where the stick stands from the edge, height, lean, a bow, hook turned]: the hooks of neighbours at different
      // heights, so none crosses another; the other side is the mirror of this one.
      pieces = [[0.33, 1, 5, true, false], [0.58, 0.78, -5, false, true], [0.84, 0.6, 7, false, false], [0.1, 0.46, -8, false, true]]
        .map(([dx, k, tilt, bow, flip]) => caneSvg(edge, room * dx, h * k, tilt, bow, flip !== (edge === 'right'))).join('');
    }
    return `<div class="xm-side ${edge}" style="width:${r1(space)}px">${pieces}${scene === 'stars' ? '' : driftSvg(space, pal, o.light, edge) + glints(space, edge)}</div>`;
  }

  // Stars across the top of the window: fixed points that twinkle, drawn once for the window's size.
  function sky(light) {
    const rnd = A().random(7), marks = [];
    const W = window.innerWidth, H = Math.round(window.innerHeight * 0.45);
    for (let i = 0; i < Math.round(W / 22); i++) {
      const big = rnd() < 0.15, x = rnd() * W, y = rnd() * H, r = big ? 1.8 : 0.7 + rnd() * 0.8;
      marks.push(big ? A().star4(x, y, 5, light ? '#d9a521' : '#fff6d8') : `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${light ? '#9fb3c8' : '#ffffff'}" opacity=".7"/>`);
    }
    return twinkling(`0 0 ${W} ${H}`, marks, 0, { cls: 'xm-sky xm-tw', css: `;height:${H}px` });
  }

  // ─── The garland ───
  // Hooks every ~170px along the bar; between two hooks the wire hangs in a curve, with bulbs along it: the wire and the
  // bulbs' caps in one drawing, the bulbs in layers over it.
  function garlandSvg(width, light) {
    const span = Math.max(120, width / Math.max(1, Math.round(width / 170))), n = Math.round(width / span), sag = 13, drop = 3, h = drop + sag + 16;
    let wire = `M0 ${drop}`;
    const bulbs = [];
    for (let i = 0; i < n; i++) {
      const x0 = i * span, x1 = x0 + span;
      wire += ` Q${r1(x0 + span / 2)} ${r1(drop + sag * 2)} ${r1(x1)} ${drop}`;
      const per = 5;
      for (let k = 1; k <= per; k++) {
        const t = k / (per + 1), x = x0 + t * span, y = drop + 2 * (1 - t) * t * sag * 2;
        // The bulb hangs straight down from the wire, turned a little with the wire's slope.
        const slope = Math.atan2(2 * sag * 2 * (1 - 2 * t), span) * 180 / Math.PI * 0.5;
        bulbs.push([x, y, slope, (i * per + k)]);
      }
    }
    const at = (x, y, a) => `<g transform="translate(${r1(x)} ${r1(y)}) rotate(${r1(a)})">`;
    const caps = bulbs.map(([x, y, a]) => `${at(x, y, a)}<rect x="-1.6" y="0" width="3.2" height="3" rx=".6" fill="${light ? '#5b6b62' : '#2a3a31'}"/></g>`).join('');
    const glass = bulbs.map(([x, y, a, i]) => `${at(x, y, a)}<ellipse cx="0" cy="7" rx="3" ry="4.4" fill="${A().BULBS[i % A().BULBS.length]}"/>`
      + '<ellipse cx="-1" cy="5.6" rx=".9" ry="1.5" fill="#fff" opacity=".7"/></g>');
    const box = `0 0 ${r1(width)} ${h}`;
    return `<svg class="xm-garland" viewBox="${box}" style="height:${h}px" preserveAspectRatio="none" aria-hidden="true">`
      + `<path d="${wire}" fill="none" stroke="${light ? '#41594b' : '#1b3326'}" stroke-width="1.4"/>${caps}</svg>`
      + twinkling(box, glass, 0, { attrs: ' preserveAspectRatio="none"', css: `;height:${h}px` });
  }

  function create(layer) {
    const box = document.createElement('div');
    box.className = 'xm-trees';
    layer.appendChild(box);
    let o = { scene: 'off', lights: 'off', light: false, page: '#000000', column: null, bar: null };
    let garland = null, drawnFor = '', barFor = null, running = false, timer = 0;

    function layout() {
      const col = o.column?.(), W = window.innerWidth;
      const left = col ? Math.max(0, col.left) : 0, right = col ? Math.max(0, W - col.right) : 0;
      const key = [o.scene, Math.round(left / 8), Math.round(right / 8), window.innerHeight >> 4, W >> 5, o.lights, o.light, o.page].join();
      if (key !== drawnFor) {
        drawnFor = key;
        box.innerHTML = o.scene === 'off' ? ''
          : (o.scene === 'stars' ? sky(o.light) : '')
            + (left >= MIN_SPACE ? side(o.scene, left, o, 'left') : '') + (right >= MIN_SPACE ? side(o.scene, right, o, 'right') : '');
      }
      // The sky's stars twinkle whatever the lights do.
      box.dataset.lights = o.scene === 'stars' ? 'twinkle' : o.lights;
      // The garland: under the bar, as wide as it, drawn again when its width changes.
      const bar = o.lights !== 'off' ? o.bar?.() : null;
      if (!bar) { garland?.remove(); garland = null; barFor = null; return; }
      const w = Math.round(bar.getBoundingClientRect().width);
      const gk = `${w}|${o.light}`;
      if (!garland || barFor !== bar || garland.dataset.key !== gk || !garland.isConnected) {
        garland?.remove();
        garland = document.createElement('div');
        garland.className = 'xm-garland-box';
        garland.dataset.key = gk;
        garland.innerHTML = garlandSvg(w, o.light);
        bar.appendChild(garland);
        barFor = bar;
      }
      garland.dataset.lights = o.lights;
    }

    // ─── Falling stars (scene 'stars') ───
    // Every few seconds a star falls across the upper part of the window, behind the content.
    function fall() {
      timer = 0;
      if (!running || o.scene !== 'stars') return;
      const el = document.createElement('i');
      el.className = o.light ? 'xm-fall gold' : 'xm-fall';
      const x = window.innerWidth * (0.15 + Math.random() * 0.8), y = 30 + Math.random() * window.innerHeight * 0.3, len = 220 + Math.random() * 220;
      el.style.left = `${x}px`; el.style.top = `${y}px`;
      box.appendChild(el);
      const a = el.animate([{ transform: 'rotate(150deg) translateX(0)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `rotate(150deg) translateX(${len}px)`, opacity: 0 }],
        { duration: 1400, easing: 'cubic-bezier(.3,.1,.3,1)' });
      a.finished.then(() => el.remove(), () => el.remove());
      timer = setTimeout(fall, 2500 + Math.random() * 5000);
    }
    function run(on) {
      running = Boolean(on);
      clearTimeout(timer); timer = 0;
      if (running && o.scene === 'stars') timer = setTimeout(fall, 1200);
    }
    function set(next) {
      const was = o.scene;
      o = { ...o, ...next };
      layout();
      if (o.scene !== was) run(running);
    }

    return {
      set, layout, run,
      destroy() { run(false); box.remove(); garland?.remove(); garland = null; },
    };
  }

  const css = `
.xm-trees{position:absolute;inset:0;overflow:hidden}
.xm-side{position:absolute;bottom:0;height:100%}
.xm-side.left{left:0}
.xm-side.right{right:0}
.xm-piece{position:absolute;bottom:10px;overflow:visible}
.xm-piece>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.xm-drift{position:absolute;left:0;bottom:0;display:block}
.xm-glint{position:absolute;width:11px;height:11px;margin-left:-5.5px;opacity:0;animation:xmGlint var(--d,6s) ease-in-out var(--o,0s) infinite}
.xm-glint svg{display:block;width:100%;height:100%}
.xm-sky{position:absolute;left:0;top:0;width:100%;overflow:visible}
.xm-fall{position:absolute;width:130px;height:2px;border-radius:2px;transform-origin:0 50%;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,247,214,.9) 85%,#fff)}
.xm-fall.gold{background:linear-gradient(90deg,rgba(217,165,33,0),rgba(217,165,33,.85) 85%,#b7791f)}
.xm-garland-box{position:absolute;left:0;right:0;top:100%;height:0;pointer-events:none;z-index:1}
.xm-garland{display:block;width:100%;overflow:visible}
.xm-garland-box .xm-tw{position:absolute;left:0;top:0;width:100%;overflow:visible}
[data-lights="twinkle"] .xm-tw{animation:xmTwinkle var(--d,3s) ease-in-out var(--o,0s) infinite}
.xm-sway{transform-origin:50% 100%;animation:xmSway var(--sw,8s) ease-in-out var(--so,0s) infinite}
.xm-hop{animation:xmHop 9s ease-out var(--ho,0s) infinite}
@keyframes xmTwinkle{0%,100%{opacity:1}50%{opacity:.75}}
@keyframes xmSway{0%,100%{rotate:-.5deg}50%{rotate:.5deg}}
@keyframes xmHop{0%,88%,94%,98%,100%{translate:0 0}91%{translate:0 -7px}96%{translate:0 -2.5px}}
@keyframes xmGlint{0%,80%,100%{opacity:0;scale:.3}88%{opacity:1;scale:1}}
@media (prefers-reduced-motion:reduce){.xm-tw,.xm-sway,.xm-hop,.xm-glint{animation:none!important}}
`;

  return { create, css };
})();
