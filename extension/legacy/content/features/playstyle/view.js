// =============================================
// Reimagined for Rhythia — Playstyle (Classic)
// The Lock top's skills against the players ranked near it, from the history service's insight answer (online
// history, top 5,000), in Rhythia's bordered panels: Skillset, What you play, Against them, Star rating by month and
// How you miss. Without the answer, one line on why (or the offer to turn on online history) and the map types of
// the top when they are known.
// =============================================

var RhythiaX = RhythiaX || {};

(function () {
  const { panel, metricCard, comeIn } = RhythiaX.PlaystyleUi;
  const SKILL = RhythiaX.GameTerms.SKILLS;
  const NEAR_TOP = 5000;
  const esc = s => RhythiaX.escapeHtml(String(s ?? ''));
  const fmt = n => Number(n || 0).toLocaleString('en-US');
  const stars = v => '★ ' + Number(v).toFixed(2);
  const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(2) + '★';
  const plural = (n, word) => fmt(n) + ' ' + word + (n === 1 ? '' : 's');
  const MAP_TYPES = ['jump', 'stream', 'tech', 'varied'];
  const monthName = (ym, o = { month: 'long', year: 'numeric' }) => new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
  const insightLink = id => `<p class="rhythiax-ps-note rhythiax-ps-more"><a href="https://shuriel.com/reimagined/insight/?p=${esc(encodeURIComponent(id))}" target="_blank" rel="noopener">More in Insight</a></p>`;

  let lastRenderCall = null;
  // The last answer drawn, so a redraw of the same player shows it at once instead of loading again.
  let held = null;
  let renderGen = 0;
  // An answer without skills is a new object each time, so two of them draw the same when they give the same reason.
  const sameAnswer = (a, b) => a === b || (!a?.available && !b?.available && a?.reason === b?.reason);

  // One skill's place against the players near the rank, on a scale of 1.5★ either way: the point and its 90% range,
  // and a verdict only when that range leaves out 0.
  const at = x => 50 + Math.max(-1.5, Math.min(1.5, x)) / 1.5 * 50;
  function verdictOf(v) {
    if (!v) return null;
    const cls = v.lo > 0 ? 'up' : v.hi < 0 ? 'down' : 'even';
    return { cls, text: cls === 'up' ? 'Stronger' : cls === 'down' ? 'Weaker' : 'No difference', num: cls === 'even' ? '' : signed(v.stars) };
  }
  function skillRow(s, v) {
    const [name, tip] = SKILL[s.key], vd = verdictOf(v);
    const scale = v
      ? `<span class="rhythiax-sk-bar is-${vd.cls}" title="Likely between ${signed(v.lo)} and ${signed(v.hi)}${s.maps ? ', from ' + plural(s.maps, 'map') : ''}"><i class="mid"></i><i class="rg" style="left:${at(v.lo).toFixed(1)}%;width:${(at(v.hi) - at(v.lo)).toFixed(1)}%"></i><i class="pt" style="left:${at(v.stars).toFixed(1)}%"></i></span>`
      : '<span class="rhythiax-sk-bar"><i class="mid"></i></span>';
    const sub = s.key === 'stamina' ? (s.burstyStars != null ? stars(s.burstyStars) + ' with breaks' : '') : s.maps ? plural(s.maps, 'map') : '';
    return `<div class="rhythiax-sk" style="--sk:var(--ps-${s.key})"><span class="rhythiax-sk-name" title="${tip}"><i></i>${name}</span>${scale}`
      + `<span class="rhythiax-sk-vd${vd ? ' is-' + vd.cls : ''}">${vd ? vd.text + (vd.num ? ` <b>${vd.num}</b>` : '') : ''}</span>`
      + `<span class="rhythiax-sk-lv"><b>${s.stars != null ? stars(s.stars) : '—'}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>`;
  }

  // A button in a panel's heading that shows or hides a line of help under it.
  function helpLine(head, label, text) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'rhythiax-faq-btn';
    btn.textContent = label;
    btn.setAttribute('aria-expanded', 'false');
    head.appendChild(btn);
    const how = document.createElement('p');
    how.className = 'rhythiax-ps-how';
    how.hidden = true;
    how.textContent = text;
    btn.addEventListener('click', () => {
      how.hidden = !how.hidden;
      btn.classList.toggle('active', !how.hidden);
      btn.setAttribute('aria-expanded', String(!how.hidden));
    });
    return how;
  }

  function skillset(d, w) {
    const { box, head } = panel('rhythiax-skillset', 'skills', 'Skillset', d.band ? `Against #${fmt(d.band.from)}-${fmt(d.band.to)}` : 'Own plays only');
    const how = helpLine(head, 'How it works', 'Each play is set against how these players play the same map at the same speed. Plays close to the hardest count the most. ★ 8.13 means the best plays of that kind are worth a perfect play on an 8.13★ map.');
    const vs = d.vs || {}, ex = d.example;
    const thin = !d.vs && { plays: 'Too few maps of a known type to set against them yet.', filling: 'The players ranked around are being read. Check back in a few days.', band: 'Too few players ranked around have been read lately.' }[d.thin];
    const rows = document.createElement('div');
    rows.className = 'rhythiax-sk-rows';
    rows.innerHTML = (d.vs ? `<div class="rhythiax-sk rhythiax-sk-axis"><span></span><span class="rhythiax-sk-scale"><span>Weaker</span><span>Players near ${w.them}</span><span>Stronger</span></span><span class="rhythiax-sk-vd"></span><span class="rhythiax-sk-lv">Star rating</span></div>` : '')
      + d.skills.map(s => skillRow(s, vs[s.key])).join('')
      + (ex ? `<p class="rhythiax-ps-lead">${w.own ? 'Holding you back' : 'Weakest'}: <strong>${SKILL[ex.kind][0].toLowerCase()}</strong>, such as <a href="/maps/${esc(ex.id)}">${esc(ex.map)}</a> at ${esc(ex.speed)}×.</p>` : '')
      + (thin ? `<p class="rhythiax-ps-note">${thin}</p>` : '') + insightLink(w.id);
    box.append(how, rows);
    return box;
  }

  // A bar split by share, as the parts [key, share, colour].
  function shareBar(parts) {
    const bar = document.createElement('div');
    bar.className = 'rhythiax-breakdown-bar';
    parts.filter(([, n]) => n > 0).forEach(([k, n, color, name]) => {
      const piece = document.createElement('span');
      piece.style.flexGrow = String(n);
      piece.style.background = color;
      piece.title = `${name}: ${n}%`;
      bar.appendChild(piece);
    });
    return bar;
  }
  function legendItem(name, color, value, note) {
    const item = document.createElement('div');
    item.className = 'rhythiax-breakdown-item';
    item.style.setProperty('--breakdown-color', color);
    item.innerHTML = `<i class="rhythiax-breakdown-dot"></i><span class="rhythiax-breakdown-label">${name}</span><span class="rhythiax-breakdown-count">${value}</span><span class="rhythiax-breakdown-share">${note || ''}</span>`;
    return item;
  }

  function playsPanel(p, w) {
    const { box } = panel('rhythiax-plays', 'plays', w.own ? 'What you play' : 'What they play', 'Best 100');
    const kinds = Object.keys(SKILL).filter(k => (p.types.you?.[k] || 0) > 0 || (p.types.near?.[k] || 0) > 0);
    const parts = side => kinds.map(k => [k, side[k] || 0, `var(--ps-${k})`, SKILL[k][0]]);
    const mix = document.createElement('div');
    mix.className = 'rhythiax-mix';
    [[w.own ? 'You' : w.name, p.types.you], [`Near ${w.them}`, p.types.near]].filter(([, side]) => side).forEach(([label, side]) => {
      const name = document.createElement('span');
      name.textContent = label;
      mix.append(name, shareBar(parts(side)));
    });
    const legend = document.createElement('div');
    legend.className = 'rhythiax-breakdown-grid';
    kinds.forEach(k => legend.appendChild(legendItem(SKILL[k][0], `var(--ps-${k})`, (p.types.you?.[k] || 0) + '%', p.types.near ? `near ${p.types.near[k] || 0}%` : '')));
    const figures = document.createElement('div');
    figures.className = 'rhythiax-m4-grid';
    p.figures.forEach(f => figures.appendChild(metricCard(f.label, f.you, f.near ? `Near ${w.them} ${f.near}` : '').card));
    box.append(mix, legend, figures);
    return box;
  }

  function sidesPanel(d, w) {
    const { box } = panel('rhythiax-sides', 'sides', 'Against them', `${w.own ? 'Your' : 'Their'} RP / theirs`);
    const list = (title, maps, cls) => `<div class="rhythiax-side"><span class="rhythiax-m4-label">${title}</span>${maps.length
      ? `<ol>${maps.slice(0, 4).map(m => `<li><a href="/maps/${esc(m.id)}" title="${esc(m.map)}">${esc(m.map)}</a><span><b class="is-${cls}">${fmt(m.you)}</b> / ${fmt(m.near)}</span></li>`).join('')}</ol>`
      : '<p class="rhythiax-ps-note">None yet.</p>'}</div>`;
    const sides = document.createElement('div');
    sides.className = 'rhythiax-sides-list';
    sides.innerHTML = list('Ahead', d.ahead || [], 'up') + list('Behind', d.behind || [], 'down');
    box.appendChild(sides);
    return box;
  }

  // Each kind's star rating at the end of each of the last months while it has enough plays: a line per kind, the
  // biggest rise since a kind's first month, and the last rating under it. null when no month has a rating.
  const LV_KINDS = ['jumps', 'spinning', 'streams', 'techs', 'stamina'];
  function levelsPanel(lv) {
    const kinds = LV_KINDS.filter(k => lv.some(m => m[k] != null));
    if (!kinds.length) return null;
    const { box } = panel('rhythiax-levels', 'summary', 'Star rating', 'By month');
    const vals = lv.flatMap(m => kinds.map(k => m[k]).filter(v => v != null));
    const W = 1000, H = 200, T = 10, B = 10, lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * .15 || .1, a = lo - pad, b = hi + pad;
    const x = i => i * W / (lv.length - 1), y = v => H - B - (v - a) / (b - a) * (H - T - B);
    const line = k => lv.map((m, i) => m[k] == null ? '' : `${i && lv[i - 1][k] != null ? 'L' : 'M'}${x(i).toFixed(1)},${y(m[k]).toFixed(1)}`).join('');
    const last = k => lv.findLast(m => m[k] != null)[k], first = k => lv.find(m => m[k] != null);
    const step = kinds.map(k => [k, lv.at(-1)[k] != null ? lv.at(-1)[k] - first(k)[k] : 0]).sort((p, q) => q[1] - p[1])[0];
    const ticks = [...new Set([lo, (lo + hi) / 2, hi].map(t => t.toFixed(2)))].map(Number);
    const top = v => (y(v) / H * 100).toFixed(2) + '%';
    const chart = document.createElement('div');
    chart.className = 'rhythiax-lv-chart';
    chart.innerHTML = (step && step[1] > 0 ? `<p class="rhythiax-ps-lead">Biggest step: <strong>${SKILL[step[0]][0].toLowerCase()}</strong>, ${signed(step[1])} since ${monthName(first(step[0]).month, { month: 'long' })}.</p>` : '')
      + `<div class="rhythiax-lv-y">${ticks.map(t => `<span style="top:${top(t)}">${stars(t)}</span>`).join('')}</div>`
      + `<div class="rhythiax-lv-plot"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Star rating by month">`
      + ticks.map(t => `<line x1="0" x2="${W}" y1="${y(t)}" y2="${y(t)}"/>`).join('')
      + kinds.map(k => `<path style="stroke:var(--ps-${k})" d="${line(k)}"/>`).join('') + '</svg>'
      + kinds.flatMap(k => lv.map((m, i) => m[k] == null ? '' : `<i style="--sk:var(--ps-${k});left:${(x(i) / W * 100).toFixed(2)}%;top:${top(m[k])}" title="${SKILL[k][0]}, ${monthName(m.month)}: ${stars(m[k])}"></i>`)).join('') + '</div>'
      + `<div class="rhythiax-lv-x">${lv.map(m => `<span>${monthName(m.month, { month: 'short' })}</span>`).join('')}</div>`;
    const legend = document.createElement('div');
    legend.className = 'rhythiax-breakdown-grid';
    kinds.forEach(k => legend.appendChild(legendItem(SKILL[k][0], `var(--ps-${k})`, stars(last(k)))));
    box.append(chart, legend);
    return box;
  }

  // How the misses in the replays of the best plays split, against the players near the rank.
  const MISS = RhythiaX.GameTerms.MISSES;
  const MISS_SAID = { more: ['More often', 'down'], fewer: ['Less often', 'up'], even: ['No difference', ''] };
  function missPanel(m, w) {
    const { box, head } = panel('rhythiax-misses', 'misses', w.own ? 'How you miss' : 'How they miss', `${plural(m.records, 'replay')} of ${w.own ? 'your' : 'their'} best plays`);
    const how = helpLine(head, 'What the kinds mean', Object.values(MISS).map(([l, t]) => `${l}: ${t}.`).join(' '));
    const near = m.players != null, top = Math.max(...m.kinds.flatMap(k => [k.you, k.near || 0])) || 1, at = v => (v / top * 100).toFixed(1);
    const rows = document.createElement('div');
    rows.className = 'rhythiax-sk-rows';
    rows.innerHTML = m.kinds.map(k => {
      const vd = MISS_SAID[k.verdict];
      return `<div class="rhythiax-ms"><span class="rhythiax-ms-name">${MISS[k.key][0]}</span>`
        + `<span class="rhythiax-ms-bar"><i class="you" style="width:${at(k.you)}%"></i>${near ? `<i class="near" style="left:${at(k.near)}%" title="Players near ${w.them}: ${k.near}%"></i>` : ''}</span>`
        + `<span class="rhythiax-sk-vd${vd?.[1] ? ' is-' + vd[1] : ''}">${vd ? vd[0] : ''}</span>`
        + `<span class="rhythiax-sk-lv"><b>${k.you}%</b>${near ? `<small>near ${w.them} ${k.near}%</small>` : ''}</span></div>`;
    }).join('');
    box.append(how, rows);
    return box;
  }

  // Without the service's answer: one line on why, and the map types of the top once they arrive (from the history
  // service, or worked out in this browser when the player turned that on).
  function fallback(root, d, w, scores, gen) {
    const reason = d?.reason;
    const line = reason === 'off' ? ''
      : reason === 'not_ranked' || reason === 'unknown' ? `Skills show once ${w.own ? 'you reach' : w.name + ' reaches'} the top ${fmt(NEAR_TOP)} in Lock.`
        : reason === 'no_plays' || reason === 'no_scores' ? `${w.own ? 'Your' : w.whose} top 100 is read once a day. Check back tomorrow.`
          : 'Skills could not load. Try again later.';
    const { box } = panel('rhythiax-skillset', 'skills', 'Skillset', '');
    root.appendChild(box);
    if (line) box.appendChild(Object.assign(document.createElement('p'), { className: 'rhythiax-ps-note', textContent: line }));
    else RhythiaX.appendOnlineOffer(box, true, `${w.own ? 'Your' : w.whose} skills against the players ranked near ${w.them}. It needs online history.`);
    if (reason === 'not_ranked' || reason === 'unknown') box.insertAdjacentHTML('beforeend', insightLink(w.id));
    const keys = scores.map(s => s.songId || s.beatmapHash);
    RhythiaX.fetchVpsMapKinds(keys, RhythiaX.beatmapPageSignal()).then(kinds => {
      // A later draw of the same render (the fresh answer after the held one) replaced this box.
      if (gen !== renderGen || !box.isConnected || !kinds.size) return;
      const counts = {};
      let known = 0;
      keys.forEach(key => {
        const k = kinds.get(key)?.kind;
        if (!MAP_TYPES.includes(k)) return;
        counts[k] = (counts[k] || 0) + 1;
        known++;
      });
      if (!known) return;
      // Worked out in this browser the types are approximate and never Techs.
      const approx = [...kinds.values()].some(k => k?.approximate);
      const types = MAP_TYPES.filter(k => counts[k] && !(approx && k === 'tech'));
      const share = k => Math.round(counts[k] / known * 100);
      const { box: typesBox } = panel('rhythiax-types', 'types', 'Map types', `${known} of ${scores.length} known${approx ? ' · approximate' : ''}`);
      const legend = document.createElement('div');
      legend.className = 'rhythiax-breakdown-grid';
      types.forEach(k => legend.appendChild(legendItem(RhythiaX.GameTerms.typeName(k), `var(--ps-${k})`, String(counts[k]), share(k) + '%')));
      typesBox.append(shareBar(types.map(k => [k, share(k), `var(--ps-${k})`, RhythiaX.GameTerms.typeName(k)])), legend);
      root.appendChild(typesBox);
      comeIn([typesBox]);
    }, () => {});
  }

  function empty(title, text) {
    const box = document.createElement('div');
    box.className = 'rhythiax-ps-empty';
    box.innerHTML = `<strong>${title}</strong>${text ? `<span>${text}</span>` : ''}`;
    return box;
  }

  function draw(root, d, w, scores, gen) {
    root.replaceChildren();
    if (d === undefined) {
      root.appendChild(empty('Loading skills…'));
      return;
    }
    if (!d?.available || !d.skills) {
      fallback(root, d, w, scores, gen);
      comeIn([...root.children]);
      return;
    }
    root.appendChild(skillset(d, w));
    const row = document.createElement('div');
    row.className = 'rhythiax-bottom-row';
    if (d.plays) row.appendChild(playsPanel(d.plays, w));
    if (d.band) row.appendChild(sidesPanel(d, w));
    if (row.children.length === 1) row.classList.add('is-single-column');
    if (row.children.length) root.appendChild(row);
    const levels = d.levels?.length >= 2 && levelsPanel(d.levels);
    if (levels) root.appendChild(levels);
    if (d.misses) root.appendChild(missPanel(d.misses, w));
    comeIn([...root.children]);
  }

  function render(container, context = {}) {
    if (!container) return;
    lastRenderCall = { container, context };
    const gen = ++renderGen;
    const player = context.player || {};
    const scores = context.scores || [];
    const playerId = String(context.playerId || player.id || window.location.pathname.match(/\/player\/([^/]+)/)?.[1] || '');
    const own = RhythiaX.isOwnProfile();
    const name = player.username || 'This player';
    const w = { own, name, id: playerId, them: own ? 'you' : 'them', whose: name + '’s' };

    const root = document.createElement('div');
    root.className = 'rhythiax-playstyle-deck rhythiax-playstyle-view';
    container.replaceChildren(root);
    if (player.profileMode && player.profileMode !== 'normal') {
      root.appendChild(empty('Playstyle covers Lock only'));
      return root;
    }
    if (!scores.length) {
      root.appendChild(empty('No Lock scores yet', 'Playstyle needs ranked scores.'));
      return root;
    }
    const shown = held?.id === playerId ? held.d : undefined;
    draw(root, shown, w, scores, gen);
    RhythiaX.fetchVpsInsight(playerId, RhythiaX.beatmapPageSignal()).catch(() => null).then(d => {
      if (gen !== renderGen || !root.isConnected || (shown !== undefined && sameAnswer(d, shown))) return;
      held = { id: playerId, d };
      draw(root, d, w, scores, gen);
    });
    return root;
  }

  function reRender() {
    if (lastRenderCall?.container?.isConnected) render(lastRenderCall.container, lastRenderCall.context);
  }

  RhythiaX.PlaystyleView = { render, reRender };
})();
