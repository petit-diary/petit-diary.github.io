// Gacha banner cost calculator on the home screen.

let homeCalcOpen = false;
let homeCalcBannerId = "";
const HOME_CALC_STORAGE_KEY = "ppt_calc_balances";
function loadHomeCalcBalances() {
  try {
    const raw = JSON.parse(localStorage.getItem(HOME_CALC_STORAGE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        tokens: (raw.tokens && typeof raw.tokens === "object") ? raw.tokens : {},
        whistles: (raw.whistles && typeof raw.whistles === "object") ? raw.whistles : {}
      };
    }
  } catch {}
  return { tokens: {}, whistles: {} };
}
let homeCalcBalances = loadHomeCalcBalances();
function saveHomeCalcBalances() {
  try { localStorage.setItem(HOME_CALC_STORAGE_KEY, JSON.stringify(homeCalcBalances)); } catch {}
}
function getCalcTokenKey(b) { return (b && (b.tokEn || b.tokRu || b.id)) || "tokens"; }
function getCalcWhistleKey(b) { return (b && (b.currEn || b.currRu || b.mode)) || "whistles"; }
function getCalcActiveBanner() {
  const banners = (window.EVENTS_DATA && window.EVENTS_DATA.banners) || [];
  return banners.find(x => x.id === homeCalcBannerId) || banners[0] || null;
}
function getCalcTokens(b) { return Math.max(0, Number(homeCalcBalances.tokens[getCalcTokenKey(b)]) || 0); }
function getCalcWhistles(b) { return Math.max(0, Number(homeCalcBalances.whistles[getCalcWhistleKey(b)]) || 0); }
function setCalcTokens(b, val) {
  if (!b) return;
  homeCalcBalances.tokens[getCalcTokenKey(b)] = Math.max(0, Number(val) || 0);
  saveHomeCalcBalances();
}
function setCalcWhistles(b, val) {
  if (!b) return;
  homeCalcBalances.whistles[getCalcWhistleKey(b)] = Math.max(0, Number(val) || 0);
  saveHomeCalcBalances();
}

const BANNER_FULL_COST = {
  p300004: 745,
  p300006: 745,
  p300005: 852,
  p300001: 1420,
  p300002: 1420,
  p300003: 592
};

// Exact exchange prices per item (Curio Cloth / Yarn) from petitplanetdex.com
const BANNER_ITEM_COST = {
  // p300001 - Galactic Dreamseeker (sum: 1420)
  o3841: 220, o3847: 60, o3850: 170, o3853: 60, o3855: 150,
  o3857: 60, o3861: 220, o3862: 60, o3864: 150, o3881: 170,
  o4042: 20, o4045: 20, o4047: 20, o4049: 5, o4075: 20,
  o4092: 5, o4207: 5, o4209: 5,
  // p300002 - Astral Dreamseeker (sum: 1420)
  o3837: 150, o3843: 220, o3866: 220, o3869: 60, o3870: 60,
  o3873: 170, o3875: 60, o3877: 150, o3879: 60, o3882: 170,
  o4044: 20, o4051: 5, o4053: 20, o4102: 20, o4104: 20,
  o4105: 5, o5055: 5, o5057: 5,
  // p300004 - Cloud Waltz (sum: 745)
  o3412: 70, o3417: 200, o3422: 45, o3427: 70,
  o3433: 70, o3437: 45, o3445: 200, o3450: 45,
  // p300006 - Unfallen Rain (sum: 745)
  o3272: 200, o3277: 45, o3282: 70, o3285: 45,
  o3287: 70, o3293: 200, o3298: 45, o3303: 70
};

function getBannerCalcMetrics(b) {
  const { items, total, done } = getBannerProgress(b.id, b.kind);
  const remRatio = total ? Math.max(0, (total - done) / total) : 0;
  const hasExactPrices = total > 0 && items.every(it => BANNER_ITEM_COST[it[0]] !== undefined);
  const cap = Number(b.fullCost) || BANNER_FULL_COST[b.id] || (hasExactPrices ? items.reduce((s, it) => s + BANNER_ITEM_COST[it[0]], 0) : 0);
  const estNeedTotal = hasExactPrices
    ? items.reduce((s, it) => s + (state.owned[`col-${it[0]}`] ? 0 : BANNER_ITEM_COST[it[0]]), 0)
    : Math.round(cap * remRatio);
  const needAfterTokens = Math.max(0, estNeedTotal - getCalcTokens(b));
  const perPull = b.mode === "produce" ? 3.5 : 10;
  const estPullsRaw = (done >= total || needAfterTokens <= 0) ? 0 : Math.ceil(needAfterTokens / perPull);
  const pullsAfterWhistles = Math.max(0, estPullsRaw - getCalcWhistles(b));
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
  if (elPulls) elPulls.textContent = (m.done >= m.total || m.pullsAfterWhistles === 0) ? "0 ✓" : `~${m.pullsAfterWhistles}`;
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
              <input id="homeCalcTokensInp" class="input" type="number" min="0" value="${getCalcTokens(b)}" style="width:92px">
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-secondary)">
              <span>${isEn ? "Have" : "Есть"} «${esc(currName)}»:</span>
              <input id="homeCalcWhistlesInp" class="input" type="number" min="0" value="${getCalcWhistles(b)}" style="width:92px">
            </label>
          </div>
          <div class="calc-summary">
            <div class="calc-stat"><span>${esc(t("Owned from banner"))}</span><b>${m.done} / ${m.total}</b></div>
            <div class="calc-stat"><span>${isEn ? "Needed" : "Осталось"} (${esc(tokName)})</span><b id="calcNeedVal">${fmtSp(m.needAfterTokens)}</b><small>${isEn ? "Full set" : "Полный комплект"}: ${fmtSp(m.cap)}</small></div>
            <div class="calc-stat"><span>${isEn ? "Est. needed" : "Ещё нужно"} (${esc(currName)})</span><b id="calcPullsVal">${(m.done >= m.total || m.pullsAfterWhistles === 0) ? "0 ✓" : `~${m.pullsAfterWhistles}`}</b></div>
          </div>
          <p class="calc-note">${esc(calcNote)}</p>
        </section>
      </div>
    </div>
  `;
}
