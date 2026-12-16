// ============================================================================
// Reimagined for Rhythia — Score card style A, "Big grade" (variant_a; styles in variant-a.css)
// ============================================================================

var RhythiaX = RhythiaX || {};
RhythiaX.ScoreCardTemplates = RhythiaX.ScoreCardTemplates || {};

(function () {
  'use strict';

  function render(scoreData) {
    const domain = RhythiaX.ScoreCardDomain, parts = RhythiaX.ScoreCardParts;
    const facts = parts.facts(scoreData);
    const card = parts.card(facts, 'rhythiax-sc-flagship');
    const { grade, rankIdx, isReign, mapper, formattedDate, dateTooltip } = facts;
    if (scoreData.previewUrl) {
      // A quoted string, so a quote or bracket in the address cannot end the url().
      card.style.setProperty('--card-art-url', `url(${JSON.stringify(String(scoreData.previewUrl))})`);
    }

    // 1. Seamless Background Stage (Zero Line / Zero Seam)
    const artStage = document.createElement('div');
    artStage.className = 'rhythiax-sc-art-stage';
    artStage.innerHTML = `
      <div class="rhythiax-sc-art-blur"></div>
      <div class="rhythiax-sc-art-sharp"></div>
    `;
    card.appendChild(artStage);

    // 2. Monolith Column: Corner Tag + Big Centered Grade (44px)
    const monolith = document.createElement('div');
    monolith.className = 'rhythiax-sc-monolith';

    if (isReign) {
      monolith.innerHTML = `
        <span class="rhythiax-sc-corner-reign">
          <svg viewBox="0 0 24 24" width="12" height="12"><path d="M2 19h20v2H2v-2zm1-8.5 4.5 4 4.5-8 4.5 8 4.5-4 1.5 5.5H3l1-5.5z"/></svg>
          Reign
        </span>
        <div class="rhythiax-sc-grade-hero">${grade}</div>
      `;
    } else {
      monolith.innerHTML = `
        ${rankIdx ? `<span class="rhythiax-sc-corner-tag">${rankIdx}</span>` : ''}
        <div class="rhythiax-sc-grade-hero">${grade}</div>
      `;
    }
    card.appendChild(monolith);

    // 3. Body Content
    const body = document.createElement('div');
    body.className = 'rhythiax-sc-body';

    // Top Row: Title, Mapper, Date, Speed, Action Menu
    const topRow = document.createElement('div');
    topRow.className = 'rhythiax-sc-top-row';

    const titleBox = document.createElement('div');
    titleBox.className = 'rhythiax-sc-title-box';

    const titleLink = document.createElement('a');
    titleLink.className = 'rhythiax-sc-title';
    titleLink.href = scoreData.mapHref || (scoreData.beatmapId ? `/maps/${scoreData.beatmapId}` : '#');
    titleLink.textContent = scoreData.songTitle || 'Unknown Beatmap';
    titleBox.appendChild(titleLink);

    const metaLine = document.createElement('div');
    metaLine.className = 'rhythiax-sc-meta-line';

    const metaParts = [];
    if (mapper) {
      metaParts.push(`<span class="rhythiax-sc-meta-mapper">mapped by <strong>${RhythiaX.escapeHtml(mapper)}</strong></span>`);
    }
    if (formattedDate) {
      metaParts.push(`<span class="rhythiax-sc-meta-date"${dateTooltip ? ` title="${RhythiaX.escapeHtml(dateTooltip)}"` : ''}>${RhythiaX.escapeHtml(formattedDate)}</span>`);
    }
    metaLine.innerHTML = metaParts.join('<span class="rhythiax-sc-meta-sep">•</span>');
    titleBox.appendChild(metaLine);
    topRow.appendChild(titleBox);

    const topControls = document.createElement('div');
    topControls.className = 'rhythiax-sc-top-controls';

    const modsWrap = parts.mods(scoreData);
    if (modsWrap.children.length) topControls.appendChild(modsWrap);

    topControls.appendChild(parts.actionButton());

    topRow.appendChild(topControls);
    body.appendChild(topRow);

    // Bottom Row: Stats Dock
    const dock = parts.dock(facts);

    body.appendChild(dock);
    card.appendChild(body);

    domain.placeModsBelowMapper(card);
    return card;
  }

  RhythiaX.ScoreCardTemplates.variant_a = { render };
})();
