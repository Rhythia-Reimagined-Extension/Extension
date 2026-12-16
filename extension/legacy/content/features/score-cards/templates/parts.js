// ============================================================================
// Reimagined for Rhythia — parts every score card style shares (variant-a/b/c.js, variant-rows.js)
// ============================================================================

var RhythiaX = RhythiaX || {};

RhythiaX.ScoreCardParts = (function () {
  'use strict';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  // The score's mods, speed included, as pills in one group; follows "Mods as" (icons or labels), empty with both off.
  function mods(scoreData) {
    const domain = RhythiaX.ScoreCardDomain;
    const showIcons = RhythiaX.isScoreCardModIconsEnabled();
    const showText = RhythiaX.isScoreCardModTextEnabled();
    const wrap = el('div', 'rhythiax-sc-mods-wrap');
    if (!showIcons && !showText) return wrap;
    domain.getScoreMods(scoreData).forEach(mod => {
      const hasIcon = Boolean(showIcons && mod.iconUrl);
      const pill = el('span', `rhythiax-sc-mod-pill ${mod.isSpeed ? 'rhythiax-sc-mod-speed' : 'rhythiax-sc-mod-badge'}${hasIcon ? ' has-icon' : ''}${!showText ? ' icon-only' : ''}`);
      pill.title = mod.isSpeed ? `Speed: ${mod.label}` : mod.label;
      if (hasIcon) {
        const icon = el('img', 'rhythiax-sc-mod-icon');
        icon.src = mod.iconUrl;
        icon.alt = mod.label;
        icon.onerror = () => domain.handleModIconError(icon, mod.label);
        pill.appendChild(icon);
      }
      // A mod without a picture (score-cards/domain.js getModIconUrl) shows its name.
      if (showText || !hasIcon) pill.appendChild(el('span', 'rhythiax-sc-mod-name', mod.label));
      wrap.appendChild(pill);
    });
    return wrap;
  }

  // What styles A, B and C show of a score, worked out once; each lays it out in its own markup.
  function facts(scoreData) {
    const domain = RhythiaX.ScoreCardDomain;
    const grade = domain.getGrade(scoreData);
    const isReign = Boolean(scoreData.isReign || scoreData.reign);
    const formattedDate = domain.formatScoreDate(scoreData.date);
    const hitsInfo = domain.formatHits(scoreData);
    const rp = RhythiaX.formatNumber;
    return {
      grade,
      gradeColor: domain.getGradeColor(grade),
      gradeGlow: domain.getGradeGlow(grade),
      rankIdx: scoreData.rankIndex != null ? `#${scoreData.rankIndex}` : '',
      isReign,
      isFc: scoreData.fullCombo || (parseInt(scoreData.misses, 10) === 0),
      mapper: domain.extractMapper(scoreData),
      formattedDate,
      dateTooltip: domain.getScoreDateTooltip(scoreData.date, formattedDate),
      accVal: domain.formatAccuracy(scoreData.accuracy),
      hitsVal: hitsInfo.total && hitsInfo.total !== '--' ? `${hitsInfo.hits} <span class="rhythiax-sc-dock-sub">/ ${hitsInfo.total}</span>` : hitsInfo.hits,
      misses: rp(scoreData.misses || 0),
      rpLabel: isReign ? 'Rating' : 'Weighted RP',
      rpVal: isReign ? `${rp(scoreData.rpEarned || scoreData.weightedRp || 0)} RP`
        : scoreData.weightedRp != null ? `${rp(scoreData.weightedRp)} WRP` : `${rp(scoreData.rpEarned || 0)} RP`,
      rpSub: !isReign && scoreData.weightPercent != null ? ` <span class="rhythiax-sc-dock-sub">(${scoreData.weightPercent}%)</span>` : '',
    };
  }

  // The stats row of styles A and B (B leaves out the weight): accuracy, hits, misses, RP.
  function dock(f) {
    const node = el('div', 'rhythiax-sc-dock');
    const missesMarkup = f.isFc ? `<span class="rhythiax-sc-dock-val rhythiax-sc-fc">Full Combo</span>` : `<span class="rhythiax-sc-dock-val rhythiax-sc-miss">${f.misses}</span>`;
    node.innerHTML = `
      <div class="rhythiax-sc-dock-col">
        <span class="rhythiax-sc-dock-lbl">Accuracy</span>
        <span class="rhythiax-sc-dock-val rhythiax-sc-acc">${f.accVal}</span>
      </div>
      <div class="rhythiax-sc-dock-sep"></div>
      <div class="rhythiax-sc-dock-col">
        <span class="rhythiax-sc-dock-lbl">Hits</span>
        <span class="rhythiax-sc-dock-val">${f.hitsVal}</span>
      </div>
      <div class="rhythiax-sc-dock-sep"></div>
      <div class="rhythiax-sc-dock-col">
        <span class="rhythiax-sc-dock-lbl">Misses</span>
        ${missesMarkup}
      </div>
      <div class="rhythiax-sc-dock-sep"></div>
      <div class="rhythiax-sc-dock-col">
        <span class="rhythiax-sc-dock-lbl">${f.rpLabel}</span>
        <span class="rhythiax-sc-dock-val rhythiax-sc-wrp">${f.rpVal}${f.rpSub}</span>
      </div>
    `;
    return node;
  }

  // The element styles A, B and C start from, in the colour of the score's grade.
  function card(f, className) {
    const node = el('div', `rhythiax-sc-card rhythiax-score-card rhythiax-redesigned ${className}`);
    node.style.setProperty('--grade-color', f.gradeColor);
    node.style.setProperty('--grade-glow', f.gradeGlow);
    return node;
  }

  // The button that opens the score's menu (actions.js).
  function actionButton() {
    const btn = el('button', 'rhythiax-sc-action-btn rhythiax-card-btn rhythiax-card-btn-native-actions rhythiax-card-btn-actions');
    btn.type = 'button';
    btn.title = 'Score options';
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="12" cy="5" r="1.75"></circle><circle cx="12" cy="12" r="1.75"></circle><circle cx="12" cy="19" r="1.75"></circle></svg>';
    return btn;
  }

  return { el, mods, facts, card, dock, actionButton };
})();
