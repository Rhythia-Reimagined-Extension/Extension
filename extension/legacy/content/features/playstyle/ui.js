// =============================================
// Reimagined for Rhythia — Playstyle and Summary: shared pieces
// Rhythia's bordered panel with its section heading, and the slide-in on first show, for Playstyle (view.js) and the
// Summary under Progress (summary.js).
// =============================================

var RhythiaX = RhythiaX || {};

(function () {
  // Section icons, Rhythia's lucide set.
  const SECTION_ICONS = {
    summary: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>',
    skills: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    plays: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>',
    sides: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg>',
    types: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4"/><path d="M3 6h12"/><path d="M3 18h8"/></svg>',
    misses: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M22 12h-4"/><path d="M6 12H2"/><path d="M12 6V2"/><path d="M12 22v-4"/></svg>',
  };

  // A bordered panel with Rhythia's section heading (icon, title, and a note on the right).
  function panel(cls, icon, title, note) {
    const box = document.createElement('section');
    box.className = cls + ' rhythiax-ps-panel';
    const head = document.createElement('div');
    head.className = 'rhythiax-ps-head';
    const h = document.createElement('h3');
    h.className = 'rhythiax-ps-title';
    h.innerHTML = SECTION_ICONS[icon] || '';
    h.append(title);
    head.appendChild(h);
    const hint = document.createElement('span');
    hint.className = 'rhythiax-ps-hint';
    hint.textContent = note || '';
    head.appendChild(hint);
    box.appendChild(head);
    return { box, head, hint };
  }

  // One value of a stat row: a label, the value and what it means under it. tone colours the value through CSS (a
  // momentum status, or win / loss for a trend), so each theme picks readable shades; none keeps the text colour.
  function metricCard(label, value, sub, tone) {
    const card = document.createElement('div');
    card.className = 'rhythiax-m4-card';
    if (tone) card.dataset.tone = tone;

    const lbl = document.createElement('span');
    lbl.className = 'rhythiax-m4-label';
    lbl.textContent = label;

    const val = document.createElement('span');
    val.className = 'rhythiax-m4-value';
    val.textContent = value;

    const sb = document.createElement('span');
    sb.className = 'rhythiax-m4-sub';
    sb.textContent = sub;

    card.append(lbl, val, sb);
    return { card, val, sb };
  }

  // Elements that slide in one after another the first time they show.
  function comeIn(nodes) {
    nodes.forEach((node, i) => {
      node.style.setProperty('--i', String(Math.min(i, 12)));
      node.classList.add('is-in');
    });
  }

  RhythiaX.PlaystyleUi = { panel, metricCard, comeIn };
})();
