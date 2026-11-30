// =============================================
// Reimagined for Rhythia — Rhythia's player inside Exodus
// =============================================
// The map preview and the score replay stay Rhythia's: its page keeps running under Exodus,
// unseen, and only the player is shown, laid over a slot in the Exodus page (exodus/boot.css).
// A page asks for it through the shell (core/shell.js, ctx.dock); one slot is docked at a time.

var RhythiaX = RhythiaX || {};

RhythiaX.ExodusDock = (function () {
  'use strict';

  const html = document.documentElement;
  const DOCK = 'rhythiax-exodus-dock';
  let dockSlot = null, dockEl = null, dockFrame = 0, dockTimer = 0, dockAt = '';
  const queueDock = () => { if (!dockFrame) dockFrame = requestAnimationFrame(() => { dockFrame = 0; placeDock(); }); };
  const dockMo = new MutationObserver(queueDock);
  const dockRo = new ResizeObserver(queueDock);
  const findPlayer = () => document.querySelector('#root [aria-label="Playback position"]')?.closest('.rounded-xl') || null;
  // While Rhythia's player loads it shows one line of text in its place, whose words name the step (the map preview
  // has three, the replay four). Rhythia downloads the file whole, so the steps are all the progress there is: the
  // slot shows them as a bar, the first step being Rhythia's page itself, and the player is docked only once ready.
  const STEPS = [[/^Loading map/, 1, 4, 'Downloading the map'], [/^Preparing media/, 2, 4, 'Loading the music and background'], [/^Preparing autoplay/, 3, 4, 'Getting the notes ready'],
    [/^Loading replay/, 1, 5, 'Downloading the replay'], [/^Loading beatmap/, 2, 5, 'Downloading the map'], [/^Loading audio/, 3, 5, 'Loading the music'], [/^Loading background/, 4, 5, 'Loading the background']];
  // Rhythia's line: a step, or (alone in the player's box) why it did not load.
  function loadingLine() {
    for (const el of document.querySelectorAll('#root .rounded-xl > .aspect-video:first-child')) {
      const t = el.textContent.trim(), step = STEPS.find(([re]) => re.test(t));
      if (step) return { step };
      if (t && !el.nextElementSibling) return { text: t };
    }
    return null;
  }
  function showLoading(line) {
    const box = dockSlot.querySelector('.v-load');
    if (!box) return;
    const st = line?.step, text = st ? st[3] : line?.text || box.dataset.first, key = st ? String(st[1]) + st[2] : text;
    if (box.dataset.at === key) return;
    box.dataset.at = key;
    box.querySelector('b').textContent = text;
    box.querySelector('.cap').textContent = st ? `Step ${st[1] + 1} of ${st[2]}` : '';
    box.classList.toggle('err', Boolean(line?.text));
    box.style.setProperty('--p', st ? (st[1] / st[2]).toFixed(3) : 0);
  }
  function setDockEl(el) {
    if (el === dockEl) return;
    if (dockEl) { dockRo.unobserve(dockEl); dockEl.removeAttribute('data-rhythiax-dock'); }
    document.querySelectorAll('[data-rhythiax-dock-chain]').forEach(n => n.removeAttribute('data-rhythiax-dock-chain'));
    dockEl = el;
    if (!el) return;
    el.setAttribute('data-rhythiax-dock', '');
    for (let p = el.parentElement; p && p.id !== 'root'; p = p.parentElement) p.setAttribute('data-rhythiax-dock-chain', '');
    dockRo.observe(el);
  }
  function placeDock() {
    if (!dockSlot?.isConnected) return;
    const line = loadingLine();
    setDockEl(line ? null : findPlayer());
    if (!dockEl) showLoading(line);
    dockSlot.classList.toggle('docked', Boolean(dockEl));
    if (!dockEl) { if (dockSlot.style.height) dockSlot.style.height = ''; return; }
    const r = dockSlot.getBoundingClientRect(), at = `${r.left + scrollX}|${r.top + scrollY}|${r.width}`;
    if (at !== dockAt) {
      dockAt = at;
      html.style.setProperty('--rx-dock-x', `${r.left + scrollX}px`);
      html.style.setProperty('--rx-dock-y', `${r.top + scrollY}px`);
      html.style.setProperty('--rx-dock-w', `${r.width}px`);
    }
    const h = dockEl.offsetHeight;
    if (h && Math.abs(dockSlot.offsetHeight - h) > 1) dockSlot.style.height = `${h}px`;
  }
  // slot: the page's place for the player; appEl: the shell's <main id="app">, whose size moves the slot too.
  // Returns what the page keeps: release() when it leaves, refresh() after it redrew around the slot.
  function dock(slot, appEl) {
    undock();
    dockSlot = slot;
    html.classList.add(DOCK);
    dockMo.observe(document.getElementById('root') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    dockRo.observe(slot);
    dockRo.observe(appEl);
    addEventListener('resize', queueDock);
    // Layout can also shift without any size change Exodus can observe; a cheap check covers that.
    dockTimer = setInterval(queueDock, 400);
    placeDock();
    return { release: undock, refresh: queueDock };
  }
  function undock() {
    if (!dockSlot) return;
    dockMo.disconnect();
    dockRo.disconnect();
    removeEventListener('resize', queueDock);
    clearInterval(dockTimer);
    // Leaving for a profile, Exodus moves the address without Rhythia's router (core/shell.js navigate), so
    // Rhythia's page and its player stay underneath and would play on. Its own Pause button stops it.
    dockEl?.querySelector('button[aria-label="Pause"]')?.click();
    setDockEl(null);
    dockSlot = null;
    html.classList.remove(DOCK);
    dockAt = '';
    for (const k of ['x', 'y', 'w']) html.style.removeProperty(`--rx-dock-${k}`);
  }

  return { dock, undock };
})();
