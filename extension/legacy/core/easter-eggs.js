// =============================================
// Reimagined for Rhythia - Number Easter eggs (67, 69, 420)
// =============================================

var RhythiaX = RhythiaX || {};

;(function () {
  'use strict';

  const EGG_CLASS = 'rhythiax-number-egg';
  const ACTIVE_CLASS = 'rhythiax-number-egg--active';

  // Each number plays for 2 s: first 5-20 s after a page opens, then again every 20-40 s, each on its own timer.
  // The popup's How often (options.easterEggs.frequency): Frequent is twice as often and plays twice in a row,
  // Rare half as often.
  const DURATION = 2000;
  const PACE = {
    frequent: { first: [2500, 10000], again: [10000, 20000], plays: 2 },
    normal: { first: [5000, 20000], again: [20000, 40000], plays: 1 },
    rare: { first: [10000, 40000], again: [40000, 80000], plays: 1 },
  };
  const pace = () => PACE[RhythiaX.moduleOptionSettings.easterEggs.frequency] || PACE.normal;
  const NUMBERS = ['67', '69', '420'];
  const between = ([lo, hi]) => lo + Math.random() * (hi - lo);

  let currentPath = window.location.pathname;
  let observer = null;
  let timers = {};
  let animationTimeoutIds = [];
  let isRunning = false;
  // Each egg's text node: the page's own node and the nodes that stand in for it, so the page gets that same node back.
  const wrapped = new WeakMap();

  // A number standing on its own: not part of a bigger number (1,067, 4.20, 6 7) or of a word (S67, x69).
  const IGNORED_TAGS = new Set([
    'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'SVG', 'PATH'
  ]);

  function eggType(number) {
    return number === '67' ? 'sixty-seven' : number === '69' ? 'sixty-nine' : 'four-twenty';
  }

  function createEggElement(number) {
    const egg = document.createElement('span');
    egg.className = `${EGG_CLASS} ${EGG_CLASS}--${eggType(number)}`;
    egg.dataset.rhythiaxEgg = number;
    if (number === '67') {
      egg.innerHTML = '<span class="rhythiax-number-egg__digit">6</span><span class="rhythiax-number-egg__digit">7</span>';
    } else {
      egg.textContent = number;
    }
    return egg;
  }

  function wrapNumberMatchesInTextNode(textNode) {
    try {
      if (!textNode || textNode.isConnected === false) {
        return;
      }
      const parent = textNode.parentNode;
      if (!parent || parent.isConnected === false || parent.closest?.(`.${EGG_CLASS}`) || parent.closest?.('[cmdk-root]')) {
        return;
      }
      if (IGNORED_TAGS.has(parent.nodeName)) {
        return;
      }

      const text = textNode.nodeValue;
      if (!text || !/(?<![\w,.\-]|\d\s+)(?:67|69|420)(?![\w,.]|\s+\d)/.test(text)) {
        return;
      }

      const regex = /(?<![\w,.\-]|\d\s+)(67|69|420)(?![\w,.]|\s+\d)/g;
      let match;
      let lastIndex = 0;
      const fragment = document.createDocumentFragment();
      const record = { text: textNode, parts: [] };
      const add = node => { record.parts.push(node); fragment.appendChild(node); };

      while ((match = regex.exec(text)) !== null) {
        const matchStart = match.index;
        const number = match[1];

        const beforeSlice = text.substring(lastIndex, matchStart);
        if (beforeSlice) {
          add(document.createTextNode(beforeSlice));
        }

        const egg = createEggElement(number);
        wrapped.set(egg, record);
        add(egg);

        lastIndex = matchStart + number.length;
      }

      if (!record.parts.length) return;

      if (lastIndex < text.length) {
        add(document.createTextNode(text.substring(lastIndex)));
      }

      if (textNode.parentNode === parent && textNode.isConnected && parent.isConnected) {
        parent.replaceChild(fragment, textNode);
      }
    } catch (_) {}
  }

  function scanNode(root) {
    if (!isRunning || !root || !root.nodeType) return;
    try {
      if (root.nodeType === 3 /* Node.TEXT_NODE */) {
        wrapNumberMatchesInTextNode(root);
        return;
      }

      if (root.nodeType === 1 /* Node.ELEMENT_NODE */) {
        if (IGNORED_TAGS.has(root.nodeName)) return;
        if (root.classList?.contains?.(EGG_CLASS) || root.closest?.(`.${EGG_CLASS}`)) return;

        const SHOW_TEXT = NodeFilter.SHOW_TEXT;
        const FILTER_REJECT = NodeFilter.FILTER_REJECT;
        const FILTER_ACCEPT = NodeFilter.FILTER_ACCEPT;
        const FILTER_SKIP = NodeFilter.FILTER_SKIP;

        const walker = document.createTreeWalker(
          root,
          SHOW_TEXT,
          {
            acceptNode(node) {
              try {
                const p = node?.parentNode;
                if (!p || IGNORED_TAGS.has(p.nodeName) || p.closest?.(`.${EGG_CLASS}`)) {
                  return FILTER_REJECT;
                }
                if (/(?<![\w,.\-]|\d\s+)(?:67|69|420)(?![\w,.]|\s+\d)/.test(node?.nodeValue || '')) {
                  return FILTER_ACCEPT;
                }
                return FILTER_SKIP;
              } catch (_) {
                return FILTER_REJECT;
              }
            }
          }
        );

        const nodesToWrap = [];
        let current;
        while ((current = walker.nextNode())) {
          nodesToWrap.push(current);
        }
        for (const node of nodesToWrap) {
          if (node && node.isConnected) {
            wrapNumberMatchesInTextNode(node);
          }
        }
      }
    } catch (_) {}
  }

  function triggerEggAnimation(number) {
    if (!isRunning) return;
    try {
      const eggs = document.querySelectorAll(`.${EGG_CLASS}[data-rhythiax-egg="${number}"]`);
      if (!eggs.length) return;

      const plays = pace().plays, duration = DURATION * plays;
      // Restart the animation in the next frame for all eggs at once, without forcing a layout per egg.
      eggs.forEach(egg => egg.classList.remove(ACTIVE_CLASS));
      requestAnimationFrame(() => requestAnimationFrame(() => eggs.forEach(egg => {
        if (!egg || !egg.isConnected || !isRunning) return;
        egg.style.setProperty('--rhythiax-egg-plays', String(plays));
        egg.classList.add(ACTIVE_CLASS);
        const tid = window.setTimeout(() => {
          try {
            if (egg && egg.isConnected) {
              egg.classList.remove(ACTIVE_CLASS);
            }
          } catch (_) {}
          const idx = animationTimeoutIds.indexOf(tid);
          if (idx !== -1) animationTimeoutIds.splice(idx, 1);
        }, duration);
        animationTimeoutIds.push(tid);
      })));
    } catch (_) {}
  }

  // The next play of one number, after a random gap; a new page starts every number over.
  function schedule(number, which) {
    window.clearTimeout(timers[number]);
    if (!isRunning) return;
    timers[number] = window.setTimeout(() => {
      triggerEggAnimation(number);
      schedule(number, 'again');
    }, between(pace()[which]));
  }

  function scheduleInitialPulse() {
    NUMBERS.forEach(number => schedule(number, 'first'));
  }

  function handleRouteChange() {
    const newPath = window.location.pathname;
    if (newPath !== currentPath) {
      currentPath = newPath;
      scheduleInitialPulse();
    }
  }

  // Added and changed nodes are scanned once per frame, not once per mutation.
  let pendingNodes = new Set();
  let scanFrame = 0;
  function queueScan(node) {
    pendingNodes.add(node);
    if (!scanFrame) scanFrame = requestAnimationFrame(flushScan);
  }
  function flushScan() {
    scanFrame = 0;
    const nodes = pendingNodes;
    pendingNodes = new Set();
    if (!isRunning || RhythiaX.exodusShowing()) return;
    for (const node of nodes) {
      // A node inside another queued node is covered by that one's scan.
      let covered = false;
      for (let p = node.parentNode; p && !covered; p = p.parentNode) covered = nodes.has(p);
      if (!covered && node.isConnected) scanNode(node);
    }
  }

  function startAnimationLoops() {
    scheduleInitialPulse();
  }

  // The page's own text node goes back in place of the nodes that stood in for it.
  function removeEggs() {
    document.querySelectorAll(`.${EGG_CLASS}`).forEach(egg => {
      const record = wrapped.get(egg);
      const parent = egg.parentNode;
      if (!record || !parent) return;
      const parts = record.parts.filter(node => node.parentNode === parent);
      parent.insertBefore(record.text, parts[0]);
      parts.forEach(node => node.remove());
      record.parts.forEach(node => wrapped.delete(node));
    });
  }

  function clearAllTimers() {
    Object.values(timers).forEach(id => window.clearTimeout(id));
    timers = {};
    animationTimeoutIds.forEach(id => window.clearTimeout(id));
    animationTimeoutIds = [];
  }

  function start() {
    if (isRunning) return;
    if (!RhythiaX.isModuleEnabled('easterEggs')) return;
    // Not while Exodus shows the page: the eggs start again when it is handed back (below).
    if (RhythiaX.ClassicIdle.isSuspended()) return;

    isRunning = true;
    currentPath = window.location.pathname;

    if (document.body || document.documentElement) {
      scanNode(document.body || document.documentElement);
    }

    observer = new MutationObserver(mutations => {
      if (!isRunning) return;
      // Exodus draws its own page; Rhythia's, unseen underneath, needs no eggs.
      if (RhythiaX.exodusShowing()) return;
      try {
        handleRouteChange();
        for (const mutation of mutations) {
          if (mutation.type === 'childList') {
            for (const node of mutation.addedNodes) {
              queueScan(node);
            }
          } else if (mutation.type === 'characterData') {
            queueScan(mutation.target);
          }
        }
      } catch (_) {}
    });

    const root = document.body || document.documentElement;
    if (root) {
      observer.observe(root, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    window.addEventListener('popstate', handleRouteChange);

    startAnimationLoops();
  }

  function stop() {
    isRunning = false;
    if (scanFrame) cancelAnimationFrame(scanFrame);
    scanFrame = 0;
    pendingNodes = new Set();

    if (observer) {
      observer.disconnect();
      observer = null;
    }

    window.removeEventListener('popstate', handleRouteChange);

    clearAllTimers();
    removeEggs();
  }

  RhythiaX.EasterEggs = {
    start,
    stop,
    scanNode,
    isRunning: () => isRunning,
  };

  // Exodus took the page: the observer and the timers stop and Rhythia's numbers get their own text back.
  // core/modules.js starts and stops the eggs with their switch, once the stored settings are read.
  RhythiaX.ClassicIdle.onSuspend(stop);
  RhythiaX.ClassicIdle.onResume(() => { if (RhythiaX.isModuleEnabled('easterEggs')) start(); });
})();
