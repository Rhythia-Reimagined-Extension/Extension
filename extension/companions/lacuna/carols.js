// =============================================
// Reimagined for Rhythia — Lacuna: carols and Christmas motion
// =============================================
// What Lacuna's Christmas looks (looks/xmas.js, santa.js, reindeer.js) share:
// - Three carols, each about 8 seconds on the accordion (sounds.js), quietly, over an oom-pah bass: Deck the Halls
//   (Welsh, traditional), We Wish You a Merry Christmas (English, traditional) and Jingle Bells (James Lord
//   Pierpont, 1857). All three are in the public domain. Each also comes faster.
// - A player that can stop a carol halfway: every carol goes through one gain of its own, faded out on stop().
// - A hand bell (chime), rung now and then while Lacuna rests.
// - The motion, as CSS for a look's parts (lx-body, lx-head, lx-top, lx-neck, lx-hand-l, lx-hand-r, lx-bell):
//   resting (a slow sway, and the bell rung every 12 s by the look's setup), dancing to the carol, dancing faster.
//   The scarf or collar (lx-neck) swings with the dance.
// A Christmas look's steps are resting, playing and playing faster: a click goes to the next one and the third stops
// the carol (the look's setup, see festive()). A carol that ends by itself takes Lacuna back to resting.

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.lacuna = Object.assign(RhythiaX.Pets.lacuna || {}, (function () {
  'use strict';

  const L = RhythiaX.Pets.lacuna;
  const { chime } = RhythiaX.PetSounds.tools;
  const VOLUME = 0.55;

  // ─── The carols ───
  // A tune as [beats, MIDI note] in order (0 for a rest), and its bass as [beats, chord name] per bar part.
  const CHORD = { C: [48, [60, 64, 67]], F: [53, [65, 69, 72]], G: [55, [62, 67, 71]], G7: [55, [62, 65, 71]], D: [50, [62, 66, 69]], A: [57, [61, 64, 69]], Am: [57, [60, 64, 69]], E: [52, [59, 64, 68]] };
  const TUNES = {
    // Deck the Halls, in C: "Deck the halls with boughs of holly, fa la la la la, la la la la", twice.
    deck: { beat: 0.27, notes: [[1.5, 67], [0.5, 65], [1, 64], [1, 62], [1, 60], [1, 62], [1, 64], [1, 60], [0.5, 62], [0.5, 64], [0.5, 65], [0.5, 62], [1.5, 64], [0.5, 62], [1, 60], [1, 59], [2, 60]],
      bass: [[4, 'C'], [4, 'C'], [2, 'G7'], [2, 'C'], [2, 'G'], [2, 'C']], twice: true },
    // We Wish You a Merry Christmas, in G, three beats a bar: the verse up to "and a happy New Year".
    wish: { beat: 0.3, notes: [[1, 62], [1, 67], [0.5, 67], [0.5, 69], [0.5, 67], [0.5, 66], [1, 64], [1, 64], [1, 64], [1, 69], [0.5, 69], [0.5, 71], [0.5, 69], [0.5, 67],
      [1, 66], [1, 62], [1, 62], [1, 71], [0.5, 71], [0.5, 72], [0.5, 71], [0.5, 69], [1, 67], [1, 64], [0.5, 62], [0.5, 62], [1, 64], [1, 69], [1, 66], [3, 67]],
      bass: [[1, 0], [3, 'G'], [3, 'C'], [3, 'A'], [3, 'D'], [3, 'E'], [3, 'Am'], [3, 'D'], [3, 'G']] },
    // Jingle Bells, in C: the chorus, "Jingle bells, jingle bells, jingle all the way … in a one-horse open sleigh".
    jingle: { beat: 0.26, notes: [[1, 76], [1, 76], [2, 76], [1, 76], [1, 76], [2, 76], [1, 76], [1, 79], [1.5, 72], [0.5, 74], [4, 76],
      [1, 77], [1, 77], [1.5, 77], [0.5, 77], [1, 77], [1, 76], [1, 76], [0.5, 76], [0.5, 76], [1, 76], [1, 74], [1, 74], [1, 76], [2, 74], [2, 79]],
      bass: [[4, 'C'], [4, 'C'], [4, 'C'], [4, 'C'], [4, 'F'], [4, 'C'], [4, 'G'], [4, 'G']] },
  };
  // A tune as accordion chords (sounds.js accordion): the tune on top, the bass on the beat, the chord on the offbeat.
  function chords(tune, speed) {
    const b = tune.beat * speed, out = [];
    const once = start => {
      let t = start;
      for (const [len, m] of tune.notes) { if (m) out.push([t * b, [m], len * b * 0.9]); t += len; }
      let u = start;
      for (const [len, name] of tune.bass) {
        const ch = CHORD[name];
        for (let k = 0; ch && k < len; k++) out.push([(u + k) * b, k % 2 ? ch[1] : [ch[0]], b * 0.6]);
        u += len;
      }
      return t;
    };
    const end = once(0);
    const total = tune.twice ? once(end) : end;
    return { chords: out, seconds: total * b };
  }

  // ─── The player ───
  let playing = null;
  function stop() {
    if (!playing) return;
    const { c, g } = playing;
    try { g.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => g.disconnect(), 400); } catch (_) {}
    playing = null;
  }
  // Registers a carol at both speeds; returns how long each lasts.
  const lengths = {};
  for (const [id, tune] of Object.entries(TUNES)) {
    for (const [suffix, speed] of [['', 1], ['-fast', 0.72]]) {
      const { chords: list, seconds } = chords(tune, speed);
      lengths[id + suffix] = seconds;
      RhythiaX.PetSounds.register({
        [`lacuna-carol-${id}${suffix}`]: (c, o, t) => {
          stop();
          const g = c.createGain();
          g.gain.value = VOLUME;
          g.connect(o);
          playing = { c, g };
          L.accordion(c, g, t, list, 0.9);
          chime(c, g, t, [1975.5, 2637], 0.07, 0.1);
        },
      });
    }
  }
  RhythiaX.PetSounds.register({ 'lacuna-bell': (c, o, t) => chime(c, o, t, [1975.5, 2637, 1975.5], 0.08, 0.1) });

  // ─── The motion ───
  // CSS for look id: resting, dancing, dancing faster, the bell's ring (class ring, set by setup), and being held.
  function motion(id) {
    const ON = `.lac[data-look="${id}"]`, S0 = `${ON}[data-step="0"]`, S1 = `${ON}[data-step="1"]`, S2 = `${ON}[data-step="2"]`;
    const css = `
${ON} :is(.lx-head,.lx-body,.lx-top,.lx-neck,.lx-hand-l,.lx-hand-r,.lx-bell,.lx-tip){transform-box:fill-box;transform-origin:center}
${ON} .lx-skin{fill:#fff;transition:fill .3s}
.lac.blush${ON} .lx-skin{fill:#ffe1e6}
${ON} .lx-body{transform-origin:50% 100%}
${ON} .lx-top{transform-origin:50% 100%}
${ON} .lx-tip{transform-origin:0 0;animation:lxTip 3.4s infinite ease-in-out}
${ON} .lx-neck{transform-origin:50% 0}
${ON} .lx-bell{transform-origin:50% 0}
${ON} .lx-hand-r{transform-origin:50% 30%}
${ON} .lx-cheeks{fill:#ff6f86;opacity:0;transition:opacity .3s}
.lac.blush${ON} .lx-cheeks,${ON}[data-blush] .lx-cheeks{opacity:.9}
${ON} .lx-eyes{transform-box:fill-box;transform-origin:center;animation:lac-blink 4.5s infinite ease-in-out}
${ON} .lx-face>g{opacity:0;transition:opacity .12s}
${ON}:not([data-face]) .lx-face>.lx-open,${ON}[data-face="happy"] .lx-face>.lx-happy,${ON}[data-face="super"] .lx-face>.lx-super{opacity:1}

/* Resting: a slow sway; now and then the bell is rung (class ring) */
${S0} .lx-body{animation:lxSwayBody 3.6s infinite ease-in-out}
${S0} .lx-head{animation:lxSwayHead 3.6s infinite ease-in-out -.2s}
${S0} .lx-top{animation:lxSwayTop 3.6s infinite ease-in-out -.35s}
${S0} .lx-neck{animation:lxSwayNeck 3.6s infinite ease-in-out -.3s}
${S0} .lx-hand-l{animation:lxSwayHl 3.6s infinite ease-in-out -.3s}
${S0} .lx-hand-r{animation:lxSwayHr 3.6s infinite ease-in-out -.3s}
${S0} .lx-bell{animation:lxBellRest 3.6s infinite ease-in-out}
${S0}.ring .lx-hand-r{animation:lxRingHand .24s 5 ease-in-out}
${S0}.ring .lx-bell{animation:lxRingBell .24s 5 ease-in-out}

/* Dancing to the carol */
${S1} .lx-body{animation:lxDBody .8s infinite ease-in-out}
${S1} .lx-head{animation:lxDHead .8s infinite ease-in-out}
${S1} .lx-top{animation:lxDTop .8s infinite ease-in-out -.06s}
${S1} .lx-neck{animation:lxDNeck .8s infinite ease-in-out -.12s}
${S1} .lx-hand-l{animation:lxDHl .8s infinite ease-in-out}
${S1} .lx-hand-r{animation:lxDHr .8s infinite ease-in-out}
${S1} .lx-bell{animation:lxRingBell .4s infinite ease-in-out}

/* Dancing faster */
${S2} .lx-body{animation:lxDBody .56s infinite ease-in-out}
${S2} .lx-head{animation:lxDHead .56s infinite ease-in-out}
${S2} .lx-top{animation:lxDTop2 .56s infinite ease-in-out -.04s}
${S2} .lx-neck{animation:lxDNeck2 .56s infinite ease-in-out -.08s}
${S2} .lx-hand-l{animation:lxDHl .56s infinite ease-in-out}
${S2} .lx-hand-r{animation:lxDHr .56s infinite ease-in-out}
${S2} .lx-bell{animation:lxRingBell .28s infinite ease-in-out}`;
    const held = `
.lac.held${ON} .lx-top{animation:lxHeldTop .7s infinite ease-in-out}
.lac.held${ON} .lx-head{animation:lh-head .7s infinite ease-in-out}
.lac.held${ON} .lx-body{animation:lh-body .7s infinite ease-in-out}
.lac.held${ON} .lx-neck{animation:lxDNeck .7s infinite ease-in-out}
.lac.held${ON} .lx-hand-l{animation:lxHeldHl .35s infinite ease-in-out}
.lac.held${ON} .lx-hand-r{animation:lxHeldHr .35s infinite ease-in-out -.17s}
.lac.held${ON} .lx-bell{animation:lxRingBell .3s infinite ease-in-out}
.lac.held${ON} .lx-eyes{animation:none;transform:scaleY(.35)}`;
    return { css, held };
  }
  // The keyframes, once for all three looks.
  const KEYFRAMES = `
@keyframes lxTip{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(7deg)}}
@keyframes lxSwayBody{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg) translateY(-3px)}}
@keyframes lxSwayHead{0%,100%{transform:translateX(-2px) rotate(-3deg)}50%{transform:translate(2px,-4px) rotate(3deg)}}
@keyframes lxSwayTop{0%,100%{transform:translateX(-3px) rotate(-4deg)}50%{transform:translate(3px,-5px) rotate(4deg)}}
@keyframes lxSwayNeck{0%,100%{transform:rotate(-2deg)}50%{transform:translateY(-3px) rotate(3deg)}}
@keyframes lxSwayHl{0%,100%{transform:none}50%{transform:translate(-2px,-4px) rotate(-5deg)}}
@keyframes lxSwayHr{0%,100%{transform:none}50%{transform:translate(2px,-4px) rotate(5deg)}}
@keyframes lxBellRest{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
@keyframes lxRingHand{0%,100%{transform:translate(-4px,-22px) rotate(-14deg)}50%{transform:translate(2px,-26px) rotate(12deg)}}
@keyframes lxRingBell{0%,100%{transform:rotate(-24deg)}50%{transform:rotate(24deg)}}
@keyframes lxDBody{0%,100%{transform:translate(-2px,2px) rotate(-4deg) scale(1.02,.98)}25%{transform:translate(0,-7px) rotate(0) scale(.98,1.02)}50%{transform:translate(2px,2px) rotate(4deg) scale(1.02,.98)}75%{transform:translate(0,-7px) rotate(0) scale(.98,1.02)}}
@keyframes lxDHead{0%,100%{transform:translate(-4px,2px) rotate(-6deg)}25%{transform:translate(0,-8px) rotate(0)}50%{transform:translate(4px,2px) rotate(6deg)}75%{transform:translate(0,-8px) rotate(0)}}
@keyframes lxDTop{0%,100%{transform:translate(-5px,0) rotate(-8deg)}25%{transform:translate(0,-12px) rotate(0)}50%{transform:translate(5px,0) rotate(8deg)}75%{transform:translate(0,-12px) rotate(0)}}
@keyframes lxDTop2{0%,100%{transform:translate(-7px,0) rotate(-11deg)}25%{transform:translate(0,-15px) rotate(0)}50%{transform:translate(7px,0) rotate(11deg)}75%{transform:translate(0,-15px) rotate(0)}}
@keyframes lxDNeck{0%,100%{transform:translate(-2px,1px) rotate(-7deg)}25%{transform:translate(0,-6px) rotate(2deg)}50%{transform:translate(2px,1px) rotate(7deg)}75%{transform:translate(0,-6px) rotate(-2deg)}}
@keyframes lxDNeck2{0%,100%{transform:translate(-3px,1px) rotate(-11deg)}25%{transform:translate(0,-7px) rotate(3deg)}50%{transform:translate(3px,1px) rotate(11deg)}75%{transform:translate(0,-7px) rotate(-3deg)}}
@keyframes lxDHl{0%,100%{transform:translate(-5px,-9px) rotate(-15deg)}50%{transform:translate(4px,7px) rotate(12deg)}}
@keyframes lxDHr{0%,100%{transform:translate(-4px,-18px) rotate(-12deg)}50%{transform:translate(5px,-28px) rotate(15deg)}}
@keyframes lxHeldTop{0%,100%{transform:translateY(-2px) rotate(-6deg)}50%{transform:translateY(-6px) rotate(4deg)}}
@keyframes lxHeldHl{0%,100%{transform:translate(12px,-60px) rotate(-16deg)}50%{transform:translate(9px,-66px) rotate(-26deg)}}
@keyframes lxHeldHr{0%,100%{transform:translate(-12px,-60px) rotate(16deg)}50%{transform:translate(-9px,-66px) rotate(26deg)}}`;

  // The shared parts of a Christmas Lacuna: body, head with its eyes, hands; a look adds what it wears. The eyes smile:
  // resting, two crescents; playing, thin arcs; playing faster, two points.
  const INK = '#111';
  const figure = { INK,
    body: `<g class="lx-body"><rect class="lx-skin" x="97" y="146" width="46" height="82" rx="22" stroke="${INK}" stroke-width="11"/></g>`,
    head: (under = '', over = '') => `<g class="lx-head"><rect class="lx-skin" x="82" y="34" width="76" height="84" rx="24" stroke="${INK}" stroke-width="11"/>${under}
      <g class="lx-cheeks"><ellipse cx="99" cy="99" rx="9" ry="5"/><ellipse cx="141" cy="99" rx="9" ry="5"/></g>
      <g class="lx-eyes lx-face">
        <g class="lx-open" fill="#141414" stroke="#141414" stroke-width="2.4" stroke-linejoin="round"><path d="M101.5 84.5 C103 74 114 74 115.5 84.5 C112 80 105 80 101.5 84.5 Z"/><path d="M123.5 84.5 C125 74 136 74 137.5 84.5 C134 80 127 80 123.5 84.5 Z"/></g>
        <g class="lx-happy" fill="none" stroke="#141414" stroke-width="4.6" stroke-linecap="round"><path d="M101 85 Q108.5 74 116 85"/><path d="M123 85 Q130.5 74 138 85"/></g>
        <g class="lx-super" fill="none" stroke="#141414" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"><path d="M101 86 L108.5 76 L116 86"/><path d="M123 86 L130.5 76 L138 86"/></g>
      </g>${over}</g>`,
    handL: `<g class="lx-hand-l"><rect class="lx-skin" x="46" y="96" width="28" height="29" rx="10" stroke="${INK}" stroke-width="10"/></g>`,
    // The right hand with a bell under it (fill: the bell's colour).
    handR: (fill = '#f5c451') => `<g class="lx-hand-r"><g class="lx-bell"><path d="M180 124 V132" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M166 160 C166 142 172 132 180 132 C188 132 194 142 194 160 Z" fill="${fill}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
      <rect x="162" y="157" width="36" height="8" rx="4" fill="${fill}" stroke="${INK}" stroke-width="6"/><circle cx="180" cy="171" r="5" fill="${INK}"/>
      <path d="M172 150 C172 142 175 138 179 137" fill="none" stroke="#fff6d8" stroke-width="3" stroke-linecap="round"/></g>
      <rect class="lx-skin" x="166" y="96" width="28" height="29" rx="10" stroke="${INK}" stroke-width="10"/></g>`,
  };

  // A Christmas look: its name, its carol, its drawing. Steps: resting, playing, playing faster; a
  // click goes on, the third back to resting and the carol stops; a carol that ends takes it back to resting. Resting,
  // the bell rings every 12 s (heard only shortly after the player touched it, like every sound it makes itself).
  function festive(id, { name, carol, svg }) {
    const { css, held } = motion(id);
    return {
      name, svg, css, held,
      vw: 240, vh: 270, w: 120, h: 135, foot: 18, side: 20, fit: 128,
      steps: [
        { label: `${name.toLowerCase()}, resting` },
        { label: 'playing a carol', face: 'happy', sound: `lacuna-carol-${carol}` },
        { label: 'playing faster', face: 'super', blush: true, sound: `lacuna-carol-${carol}-fast` },
      ],
      pickSound: 'lacuna-bell',
      setup(api) {
        let end = 0;
        api.every(12000, () => { if (api.step === 0 && !api.held) { api.again(api.el, 'ring', 1300); api.ambient('lacuna-bell'); } });
        return {
          step(n, clicked) {
            api.cancel(end);
            if (n === 0) { if (clicked) stop(); return; }
            end = api.later(lengths[carol + (n === 2 ? '-fast' : '')] * 1000 + 300, () => api.go(0));
          },
          destroy() { stop(); },
        };
      },
    };
  }

  return { festive, figure, carolCss: KEYFRAMES };
})());
