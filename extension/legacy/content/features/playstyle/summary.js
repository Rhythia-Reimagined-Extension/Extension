// =============================================
// Reimagined for Rhythia — Momentum and Summary (Classic's Progress tab)
// Under the history chart: four values in the stat row of Rhythia's Statistics card (main speed, momentum, accuracy
// trend, full combos) and the Summary panel with the momentum status, its FAQ, the words and the mods on the top
// plays. Drawn at once from Rhythia's ranks, then again once the history of up to 30 days loads (loader.js).
// =============================================

var RhythiaX = RhythiaX || {};

(function () {
  const domain = RhythiaX.PlaystyleDomain;
  const scout = RhythiaX.PlaystyleScout;
  const loader = RhythiaX.PlaystyleLoader;
  const { panel, comeIn, metricCard } = RhythiaX.PlaystyleUi;

  // Status icons.
  const ICONS = {
    trendingUp: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
    trendingDown: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`,
    shield: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    pause: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
    activity: `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`,
  };
  function getStatusSvg(iconType) {
    if (iconType === 'shield') return ICONS.shield;
    if (iconType === 'trendingUp') return ICONS.trendingUp;
    if (iconType === 'trendingDown') return ICONS.trendingDown;
    if (iconType === 'pause') return ICONS.pause;
    return ICONS.activity;
  }

  const trendTone = delta => (delta > 0 ? 'win' : delta < 0 ? 'loss' : '');
  const setTone = (card, tone) => { if (tone) card.dataset.tone = tone; else delete card.dataset.tone; };

  let lastRenderCall = null;

  // Statistics variant B tells what happened from ranked plays and history (scout.buildStory).
  // The latest news first; the rest behind More, open again on the next profile of this tab.
  let storyOpen = false;
  function storyHtml(story, status) {
    const tone = status === 'loss' ? 'negative' : status === 'win' ? 'positive' : '';
    const [first, ...rest] = story.paragraphs.map((text, i) => '<p>' + (i === 0 && story.lead
      ? '<span class="rhythiax-story-lead ' + tone + '">' + story.lead.replace(/[&<>"']/g, '') + '.</span> ' : '') + text + '</p>');
    return first + (rest.length ? '<div class="rhythiax-story-rest"' + (storyOpen ? '' : ' hidden') + '>' + rest.join('') + '</div>'
      + '<button type="button" class="rhythiax-story-more" aria-expanded="' + storyOpen + '">' + (storyOpen ? 'Less' : 'More') + '</button>' : '');
  }

  // The four values in plain words: a number, and what it means under it.
  function values({ scores, speedSummary, momentum, accTrend, fcStats }) {
    const total = scores.length;
    const move = momentum.comparisonDays
      ? (momentum.rankDelta > 0 ? '▲ ' : momentum.rankDelta < 0 ? '▼ ' : '±') + Math.abs(momentum.rankDelta || 0) + ' ranks in ' + momentum.comparisonDays + ' days'
      : 'Needs 14 days of history';
    const acc = accTrend.hasHistory ? (accTrend.delta > 0 ? '+' : accTrend.delta < 0 ? '−' : '±') + Math.abs(accTrend.delta).toFixed(2) + '%' : '—';
    return {
      speed: total ? speedSummary.share + '% of top plays' : 'No top plays yet',
      momentum: move,
      accuracy: [acc, accTrend.hasHistory ? 'Average accuracy vs ' + accTrend.days + ' days ago' : 'No accuracy history yet'],
      fc: [String(fcStats.count), total ? 'of ' + fcStats.total + ' top plays · ' + fcStats.ratio + '%' : 'No top plays yet'],
    };
  }

  function render(container, context = {}) {
    if (!container) return;
    lastRenderCall = { container, context };

    const scores = context.scores || [];
    const player = context.player || {};
    const variant = RhythiaX.getStatsVariant();
    const variantB = variant === 'variant_b';
    const playerId = context.playerId || player.id || RhythiaX.PageRouteContext.playerId();
    const historyContext = RhythiaX.profileHistoryContext;
    const scoreSets = playerId && String(historyContext?.playerId) === String(playerId) ? historyContext.scoreSets : null;
    const topScores = scoreSets?.topScores || scores;

    // Compute base metrics
    const fcStats = domain.getFcStats(scores);
    const speedSummary = scout.evaluateSpeedSummary(scores);
    const mostPlayedMods = domain.getMostPlayedMods(scores, 4);

    // Initial baseline momentum & trend (will be refined once history loads)
    const initialRank = player.globalRank || player.position || RhythiaX.extractPlayerData().globalRank;
    const officialHistory = loader.normalizeOfficialHistory(player.rankHistory || player.userProfile?.rank_history);
    const momentumActivity = { scores: topScores, playCount: player.playCount };
    let momentum = scout.evaluateMomentum(initialRank, officialHistory, Date.now(), player.rp, momentumActivity);
    const accTrend = scout.evaluateAccuracyTrend(scores, []);

    const root = document.createElement('div');
    root.className = 'rhythiax-playstyle-deck rhythiax-summary-deck';
    root.dataset.rhythiaxStatsVariant = variant;
    const animated = [];

    // ── 1. Four values, as the stat row of Rhythia's Statistics card ──
    const m4Grid = document.createElement('div');
    m4Grid.className = 'rhythiax-m4-grid';
    const vb = values({ scores, speedSummary, momentum, accTrend, fcStats });
    const cardSpeed = metricCard('Main speed', speedSummary.value, vb.speed);
    const cardMomentum = metricCard('Momentum', momentum.label, vb.momentum, momentum.status);
    const cardAcc = metricCard('Accuracy trend', vb.accuracy[0], vb.accuracy[1], trendTone(accTrend.delta));
    const cardFc = metricCard('Full combos', vb.fc[0], vb.fc[1]);
    m4Grid.append(cardSpeed.card, cardMomentum.card, cardAcc.card, cardFc.card);
    root.appendChild(m4Grid);
    animated.push(m4Grid);

    // ── 2. Summary: status, FAQ, the words and the mods on the top plays ──
    const summary = panel('rhythiax-summary-card', 'summary', 'Summary', '');
    const summaryCard = summary.box;
    const statusBadge = document.createElement('span');
    statusBadge.className = `rhythiax-status-badge ${momentum.status}`;
    statusBadge.innerHTML = `<span class="rhythiax-badge-icon">${getStatusSvg(momentum.iconType)}</span><span>${momentum.badge}</span>`;
    summary.head.querySelector('.rhythiax-ps-title').after(statusBadge);

    const faqBtn = document.createElement('button');
    faqBtn.type = 'button';
    faqBtn.className = 'rhythiax-faq-btn';
    faqBtn.textContent = 'How statuses work';
    faqBtn.setAttribute('aria-expanded', 'false');
    summary.hint.replaceWith(faqBtn);

    const momentumNote = document.createElement('p');
    momentumNote.className = 'rhythiax-momentum-note';
    momentumNote.textContent = momentum.context;
    momentumNote.hidden = !momentum.context;
    summaryCard.appendChild(momentumNote);

    // How statuses work.
    const faqPopover = document.createElement('div');
    faqPopover.className = 'rhythiax-faq-popover';
    faqPopover.style.display = 'none';
    faqPopover.innerHTML = `
      <div class="rhythiax-faq-header">
        <span class="rhythiax-faq-heading">Statuses</span>
        <button type="button" class="rhythiax-faq-close" aria-label="Close FAQ">&times;</button>
      </div>
      <div class="rhythiax-faq-grid">
        <div class="rhythiax-faq-item">
          <span class="rhythiax-faq-tag win">${ICONS.trendingUp} Climbing</span>
          <p>Rank went up over 14 days. A fast climb is at least 5% of the earlier rank and at least 3 places.</p>
        </div>
        <div class="rhythiax-faq-item">
          <span class="rhythiax-faq-tag loss">${ICONS.trendingDown} Dropping</span>
          <p>Rank went down over 14 days, even if RP grew. A sharp drop uses the same 5% and 3-place limits.</p>
        </div>
        <div class="rhythiax-faq-item">
          <span class="rhythiax-faq-tag steady">${ICONS.activity} Holding Steady</span>
          <p>Rank unchanged. Little progress is noted only when the player is active and RP barely grows.</p>
        </div>
        <div class="rhythiax-faq-item">
          <span class="rhythiax-faq-tag elite">${ICONS.shield} Defending Top 30</span>
          <p>Same rank inside the top 30. Low RP gain alone does not count as little progress here.</p>
        </div>
      </div>
      <p class="rhythiax-faq-note">RP over 14 days: under 0.5% gain is low, under 0.1% either way is flat. Sudden moves: 2% of rank in 3 days, at least 3 places. With less history, the real period is shown.</p>
    `;
    const showFaq = open => {
      faqPopover.style.display = open ? 'block' : 'none';
      faqBtn.classList.toggle('active', open);
      faqBtn.setAttribute('aria-expanded', String(open));
    };
    faqBtn.addEventListener('click', () => showFaq(faqPopover.style.display === 'none'));
    faqPopover.querySelector('.rhythiax-faq-close').addEventListener('click', () => showFaq(false));
    summaryCard.appendChild(faqPopover);

    const summaryText = document.createElement('div');
    summaryText.className = 'rhythiax-summary-text';
    const recentScores = scoreSets?.recentScores || [];
    const writeSummary = (points, refined) => {
      if (variantB) {
        summaryText.classList.add('rhythiax-summary-story');
        momentumNote.hidden = true;
        summaryText.innerHTML = storyHtml(scout.buildStory({ history: points, recent: recentScores, top: topScores,
          rank: player.globalRank || player.position, rp: player.rp, own: RhythiaX.isOwnProfile() }), refined.status); // the status is already the badge above
        return;
      }
      summaryText.innerHTML = scout.generateScoutingSummary({ player, scores: topScores, momentum: refined });
    };
    writeSummary(officialHistory, momentum);
    summaryText.addEventListener('click', event => {
      const more = event.target.closest('.rhythiax-story-more');
      if (!more) return;
      storyOpen = !storyOpen;
      more.setAttribute('aria-expanded', String(storyOpen));
      more.textContent = storyOpen ? 'Less' : 'More';
      more.previousElementSibling.hidden = !storyOpen;
    });
    summaryCard.appendChild(summaryText);

    // The mods on the top plays, as Rhythia's chips.
    const modsBar = document.createElement('div');
    modsBar.className = 'rhythiax-mods-bar';
    const modsLabel = document.createElement('span');
    modsLabel.className = 'rhythiax-mods-label';
    modsLabel.textContent = 'Mods in top plays';
    modsBar.appendChild(modsLabel);
    if (mostPlayedMods.length > 0) {
      mostPlayedMods.forEach(m => {
        const chip = document.createElement('span');
        chip.className = 'rhythiax-mod-chip';
        const strong = document.createElement('strong');
        strong.textContent = m.label;
        if (m.isSpeed) chip.style.setProperty('--chip-color', domain.SPEED_COLORS[m.speedKey]);
        const count = document.createElement('span');
        count.textContent = m.count + (m.count === 1 ? ' map' : ' maps');
        chip.append(strong, count);
        modsBar.appendChild(chip);
      });
    } else {
      const none = document.createElement('span');
      none.className = 'rhythiax-mods-none';
      none.textContent = 'None';
      modsBar.appendChild(none);
    }
    summaryCard.appendChild(modsBar);

    if (RhythiaX.isModuleOptionEnabled('advancedStats', 'scoutingSummary')) {
      root.appendChild(summaryCard);
      animated.push(summaryCard);
    }

    container.replaceChildren(root);
    comeIn(animated);

    // ── 3. History, once it loads: momentum and the accuracy trend over up to 30 days ──
    if (playerId) {
      const historyRevision = loader.getRevision();
      const applyHistoryPoints = points => {
        if (!root.isConnected || container.firstElementChild !== root) return;
        const resolvedPoints = points?.length ? points : officialHistory;

        const resolvedRank = player.globalRank || player.position || RhythiaX.extractPlayerData().globalRank || resolvedPoints[0]?.rank;

        const refinedMomentum = scout.evaluateMomentum(resolvedRank, resolvedPoints, Date.now(), player.rp, momentumActivity);
        const refinedAcc = scout.evaluateAccuracyTrend(scores, resolvedPoints);
        const rb = values({ scores, speedSummary, momentum: refinedMomentum, accTrend: refinedAcc, fcStats });
        cardMomentum.val.textContent = refinedMomentum.label;
        cardMomentum.sb.textContent = rb.momentum;
        setTone(cardMomentum.card, refinedMomentum.status);

        cardAcc.val.textContent = rb.accuracy[0];
        cardAcc.sb.textContent = rb.accuracy[1];
        setTone(cardAcc.card, trendTone(refinedAcc.delta));

        statusBadge.className = `rhythiax-status-badge ${refinedMomentum.status}`;
        statusBadge.innerHTML = `<span class="rhythiax-badge-icon">${getStatusSvg(refinedMomentum.iconType)}</span><span>${refinedMomentum.badge}</span>`;
        momentumNote.textContent = refinedMomentum.context;
        momentumNote.hidden = !refinedMomentum.context;

        writeSummary(resolvedPoints, refinedMomentum);
      };
      root._rhythiaxResetHistory = () => applyHistoryPoints([]);
      loader.resolvePlayerHistory(playerId, player).then(points => {
        if (historyRevision !== loader.getRevision()) return;
        applyHistoryPoints(points);
      }).catch(err => RhythiaX.log('Background momentum history refinement caught:', err.message));
    }

    return root;
  }

  function reRender() {
    if (lastRenderCall?.container && lastRenderCall.container.isConnected) {
      render(lastRenderCall.container, lastRenderCall.context);
    }
  }

  RhythiaX.PlaystyleSummary = {
    render,
    reRender,
  };
})();
