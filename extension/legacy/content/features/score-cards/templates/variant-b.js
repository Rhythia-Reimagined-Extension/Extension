// ============================================================================
// Reimagined for Rhythia — Score card style B, "Square art" (variant_b; styles in variant-b.css)
// ============================================================================

var RhythiaX = RhythiaX || {};
RhythiaX.ScoreCardTemplates = RhythiaX.ScoreCardTemplates || {};

(function () {
  'use strict';

  function render(scoreData) {
    const domain = RhythiaX.ScoreCardDomain, parts = RhythiaX.ScoreCardParts;
    const facts = parts.facts(scoreData);
    const card = parts.card(facts, 'rhythiax-sc-eclipse');
    const { grade, rankIdx, isReign, mapper, formattedDate, dateTooltip } = facts;

    // Left group: Album Cover + Title & Meta
    const leftGroup = document.createElement('div');
    leftGroup.className = 'rhythiax-sc-eclipse-left';

    const artContainer = document.createElement('div');
    artContainer.className = 'rhythiax-sc-eclipse-art';

    const artImgWrap = document.createElement('div');
    artImgWrap.className = 'rhythiax-sc-eclipse-img-wrap';

    const artImg = document.createElement('img');
    artImg.className = 'rhythiax-sc-eclipse-img';
    artImg.alt = 'Artwork';
    artImg.src = scoreData.previewUrl || 'data:image/svg+xml;charset=utf-8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"%3E%3Crect width="64" height="64" fill="%231a102a"/%3E%3C/svg%3E';
    artImgWrap.appendChild(artImg);
    artContainer.appendChild(artImgWrap);

    const gradePill = document.createElement('div');
    gradePill.className = 'rhythiax-sc-eclipse-grade';
    gradePill.textContent = grade;
    artContainer.appendChild(gradePill);

    leftGroup.appendChild(artContainer);

    const info = document.createElement('div');
    info.className = 'rhythiax-sc-eclipse-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'rhythiax-sc-eclipse-title-row';

    if (isReign) {
      titleRow.innerHTML = `<span class="rhythiax-sc-eclipse-reign">Reign</span>`;
    } else if (rankIdx) {
      titleRow.innerHTML = `<span class="rhythiax-sc-eclipse-rank">${rankIdx}</span>`;
    }

    const titleLink = document.createElement('a');
    titleLink.className = 'rhythiax-sc-title';
    titleLink.href = scoreData.mapHref || (scoreData.beatmapId ? `/maps/${scoreData.beatmapId}` : '#');
    titleLink.textContent = scoreData.songTitle || 'Unknown Beatmap';
    titleRow.appendChild(titleLink);

    const modsWrap = parts.mods(scoreData);
    if (modsWrap.children.length) titleRow.appendChild(modsWrap);
    info.appendChild(titleRow);

    const metaLine = document.createElement('div');
    metaLine.className = 'rhythiax-sc-meta-line';
    const metaParts = [];
    if (mapper) metaParts.push(`<span class="rhythiax-sc-meta-mapper">mapped by <strong>${RhythiaX.escapeHtml(mapper)}</strong></span>`);
    if (formattedDate) metaParts.push(`<span class="rhythiax-sc-meta-date"${dateTooltip ? ` title="${RhythiaX.escapeHtml(dateTooltip)}"` : ''}>${RhythiaX.escapeHtml(formattedDate)}</span>`);
    metaLine.innerHTML = metaParts.join('<span class="rhythiax-sc-meta-sep">•</span>');
    info.appendChild(metaLine);

    leftGroup.appendChild(info);
    card.appendChild(leftGroup);

    // Right group: Dock + Action Button
    const rightGroup = document.createElement('div');
    rightGroup.className = 'rhythiax-sc-eclipse-right';

    const dock = parts.dock({ ...facts, rpSub: '' });
    rightGroup.appendChild(dock);

    rightGroup.appendChild(parts.actionButton());

    card.appendChild(rightGroup);
    domain.placeModsBelowMapper(card);
    return card;
  }

  RhythiaX.ScoreCardTemplates.variant_b = { render };
})();
