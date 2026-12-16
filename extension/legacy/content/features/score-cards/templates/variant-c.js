// ============================================================================
// Reimagined for Rhythia — Score card style C, "Compact" (variant_c; styles in variant-c.css)
// ============================================================================

var RhythiaX = RhythiaX || {};
RhythiaX.ScoreCardTemplates = RhythiaX.ScoreCardTemplates || {};

(function () {
  'use strict';

  function render(scoreData) {
    const domain = RhythiaX.ScoreCardDomain, parts = RhythiaX.ScoreCardParts;
    const facts = parts.facts(scoreData);
    const card = parts.card(facts, 'rhythiax-sc-ribbon');
    const { grade, rankIdx, isReign, isFc, mapper, formattedDate, dateTooltip, accVal, hitsVal, rpLabel, rpVal, misses } = facts;

    // Left group: Rank & Grade box
    const leftGroup = document.createElement('div');
    leftGroup.className = 'rhythiax-sc-ribbon-left';

    if (isReign) {
      leftGroup.innerHTML = `<span class="rhythiax-sc-ribbon-reign">REIGN</span>`;
    } else if (rankIdx) {
      leftGroup.innerHTML = `<span class="rhythiax-sc-ribbon-rank">${rankIdx}</span>`;
    }

    const gradeBox = document.createElement('div');
    gradeBox.className = 'rhythiax-sc-ribbon-grade';
    gradeBox.textContent = grade;
    leftGroup.appendChild(gradeBox);
    card.appendChild(leftGroup);

    // Middle: Title & Meta
    const mainGroup = document.createElement('div');
    mainGroup.className = 'rhythiax-sc-ribbon-main';

    const titleRow = document.createElement('div');
    titleRow.className = 'rhythiax-sc-ribbon-title-row';

    const titleLink = document.createElement('a');
    titleLink.className = 'rhythiax-sc-title';
    titleLink.href = scoreData.mapHref || (scoreData.beatmapId ? `/maps/${scoreData.beatmapId}` : '#');
    titleLink.textContent = scoreData.songTitle || 'Unknown Beatmap';
    titleRow.appendChild(titleLink);

    const modsWrap = parts.mods(scoreData);
    if (modsWrap.children.length) titleRow.appendChild(modsWrap);
    mainGroup.appendChild(titleRow);

    const metaLine = document.createElement('div');
    metaLine.className = 'rhythiax-sc-meta-line';
    const metaParts = [];
    if (mapper) metaParts.push(`<span class="rhythiax-sc-meta-mapper">mapped by <strong>${RhythiaX.escapeHtml(mapper)}</strong></span>`);
    if (formattedDate) metaParts.push(`<span class="rhythiax-sc-meta-date"${dateTooltip ? ` title="${RhythiaX.escapeHtml(dateTooltip)}"` : ''}>${RhythiaX.escapeHtml(formattedDate)}</span>`);
    metaLine.innerHTML = metaParts.join('<span class="rhythiax-sc-meta-sep">•</span>');
    mainGroup.appendChild(metaLine);

    card.appendChild(mainGroup);

    // Right: Fixed, neatly aligned stats
    const statsGroup = document.createElement('div');
    statsGroup.className = 'rhythiax-sc-ribbon-stats';

    const missesMarkup = isFc ? `<span class="rhythiax-sc-ribbon-stat-val rhythiax-sc-fc">Full Combo</span>` : `<span class="rhythiax-sc-ribbon-stat-val rhythiax-sc-miss">${misses}</span>`;


    statsGroup.innerHTML = `
      <div class="rhythiax-sc-ribbon-stat-col stat-acc">
        <span class="rhythiax-sc-ribbon-stat-lbl">Accuracy</span>
        <span class="rhythiax-sc-ribbon-stat-val rhythiax-sc-acc">${accVal}</span>
      </div>
      <div class="rhythiax-sc-ribbon-stat-col stat-hits">
        <span class="rhythiax-sc-ribbon-stat-lbl">Hits</span>
        <span class="rhythiax-sc-ribbon-stat-val">${hitsVal}</span>
      </div>
      <div class="rhythiax-sc-ribbon-stat-col stat-misses">
        <span class="rhythiax-sc-ribbon-stat-lbl">Misses</span>
        ${missesMarkup}
      </div>
      <div class="rhythiax-sc-ribbon-stat-col stat-rp">
        <span class="rhythiax-sc-ribbon-stat-lbl">${rpLabel}</span>
        <span class="rhythiax-sc-ribbon-stat-val rhythiax-sc-wrp">${rpVal}</span>
      </div>
    `;

    statsGroup.appendChild(parts.actionButton());

    card.appendChild(statsGroup);
    domain.placeModsBelowMapper(card);
    return card;
  }

  RhythiaX.ScoreCardTemplates.variant_c = { render };
})();
