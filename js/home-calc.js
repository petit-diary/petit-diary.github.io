// Gacha banner cost calculator on the home screen.

let homeCalcOpen = false;
let homeCalcBannerId = "";
let homeCalcTokens = 0;
let homeCalcWhistles = 0;

const BANNER_FULL_COST = {
  p300004: 745,
  p300006: 745,
  p300005: 852,
  p300001: 1420,
  p300002: 1420,
  p300003: 592
};

function getBannerCalcMetrics(b) {
  const { total, done } = getBannerProgress(b.id, b.kind);
  const remRatio = total ? Math.max(0, (total - done) / total) : 0;
  const cap = Number(b.fullCost) || BANNER_FULL_COST[b.id] || 0;
  const estNeedTotal = Math.round(cap * remRatio);
  const needAfterTokens = Math.max(0, estNeedTotal - homeCalcTokens);
  const perPull = b.mode === "produce" ? 3.5 : 10;
  const estPullsRaw = done >= total ? 0 : (b.mode === "produce" ? Math.ceil(needAfterTokens / perPull) : Math.ceil(Math.max(0, (total - done)) * 4));
  const pullsAfterWhistles = Math.max(0, estPullsRaw - homeCalcWhistles);
  return { total, done, cap, estNeedTotal, needAfterTokens, estPullsRaw, pullsAfterWhistles };
}

function updateHomeCalcStats() {
  const banners = (window.EVENTS_DATA && window.EVENTS_DATA.banners) || [];
  const b = banners.find(x => x.id === homeCalcBannerId) || banners[0];
  if (!b) return;
  const m = getBannerCalcMetrics(b);
  const elNeed = document.getElementById("calcNeedVal");
  const elPulls = document.getElementById("calcPullsVal");
  if (elNeed) elNeed.textContent = fmtSp(m.needAfterTokens);
  if (elPulls) elPulls.textContent = m.done >= m.total ? "0 ✓" : `~${m.pullsAfterWhistles}`;
}


function renderHomeCalcAreaHtml() {
  const data = window.EVENTS_DATA;
  const nowMs = Date.now();
  const banners = ((data && data.banners) || []).filter(b => !b.end || Date.parse(b.end) > nowMs);
  if (!banners.length) return `<div id="homeCalcArea"></div>`;
  const isEn = language === "en";
  if (!homeCalcBannerId || !banners.some(x => x.id === homeCalcBannerId)) homeCalcBannerId = banners[0].id;
  const b = banners.find(x => x.id === homeCalcBannerId) || banners[0];
  const bName = pickText(b.ru, b.en);
  const toggleHtml = `
    <button type="button" class="quick-strip-btn home-calc-toggle${homeCalcOpen ? " open" : ""}" id="homeCalcToggle" aria-expanded="${homeCalcOpen}">
      <span class="quick-strip-left">
        <span class="quick-strip-title">${esc(t("Banner calculator"))}</span>
        <span class="quick-strip-badge">${esc(bName)}</span>
      </span>
      <span class="quick-strip-chev" aria-hidden="true">▾</span>
    </button>
  `;
  if (!homeCalcOpen) {
    return `<div id="homeCalcArea"><div class="home-calc-wrap">${toggleHtml}</div></div>`;
  }
  const m = getBannerCalcMetrics(b);
  const tokName = pickText(b.tokRu || "Жетоны", b.tokEn || "Tokens");
  const currName = pickText(b.currRu || "Рожки", b.currEn || "Whistles");
  const calcNote = m.done >= m.total
    ? t("You already own every item in this banner!")
    : (b.mode === "produce"
      ? (isEn
        ? `Produce spends "${currName}" and yields "${tokName}" (full set: ${fmtSp(m.cap)}). Every 10 pulls guarantee at least one drop of 20+ (avg ~35 per 10).`
        : `В «Чудо-крафте» тратится «${currName}» и выпадает «${tokName}» (полный комплект — ${fmtSp(m.cap)}). За каждые 10 попыток хотя бы раз гарантированно выпадает ≥ 20 ед. (в среднем ~35 за 10).`)
      : (isEn
        ? `Starsea Call spends "${currName}"; duplicates turn into "${tokName}" for direct exchange (full set: ${fmtSp(m.cap)}). Every 10 calls guarantee at least one Stellar+ piece.`
        : `В «Призыве» тратится «${currName}», а дубликаты превращаются в «${tokName}» для выкупа (полный комплект — ${fmtSp(m.cap)}). За каждые 10 призывов гарантирована минимум 1 вещь особого качества или выше.`));
  return `
    <div id="homeCalcArea">
      <div class="home-calc-wrap">
        ${toggleHtml}
        <section class="card home-hub-sec home-calc-panel" id="homeToolsSec">
          <div class="tools-controls">
            <select id="homeCalcBannerSel" class="select" aria-label="Banner">
              ${banners.map(x => `<option value="${esc(x.id)}"${x.id === b.id ? " selected" : ""}>${esc(pickText(x.ru, x.en))} (${esc(pickText(x.modeRu, x.modeEn))})</option>`).join("")}
            </select>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-secondary)">
              <span>${isEn ? "Have" : "Есть"} «${esc(tokName)}»:</span>
              <input id="homeCalcTokensInp" class="input" type="number" min="0" value="${homeCalcTokens}" style="width:92px">
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-secondary)">
              <span>${isEn ? "Have" : "Есть"} «${esc(currName)}»:</span>
              <input id="homeCalcWhistlesInp" class="input" type="number" min="0" value="${homeCalcWhistles}" style="width:92px">
            </label>
          </div>
          <div class="calc-summary">
            <div class="calc-stat"><span>${esc(t("Owned from banner"))}</span><b>${m.done} / ${m.total}</b></div>
            <div class="calc-stat"><span>${isEn ? "Needed" : "Осталось"} (${esc(tokName)})</span><b id="calcNeedVal">${fmtSp(m.needAfterTokens)}</b><small>${isEn ? "Full set" : "Полный комплект"}: ${fmtSp(m.cap)}</small></div>
            <div class="calc-stat"><span>${isEn ? "Est. needed" : "Ещё нужно"} (${esc(currName)})</span><b id="calcPullsVal">${m.done >= m.total ? "0 ✓" : `~${m.pullsAfterWhistles}`}</b></div>
          </div>
          <p class="calc-note">${esc(calcNote)}</p>
        </section>
      </div>
    </div>
  `;
}
