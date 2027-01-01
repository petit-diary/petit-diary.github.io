// Home promo codes block and quick promo strip.

let homeCodesExpanded = false;
let homeCodesOpen = false;

function isRecentPromoCode(code, nowMs) {
  const addedMs = code && code.added ? Date.parse(code.added) : NaN;
  if (!Number.isFinite(addedMs)) return false;
  const ageMs = nowMs - addedMs;
  return ageMs >= -86400000 && ageMs < 7 * 86400000;
}

function getHomePromoStats(nowMs) {
  const codes = (window.EVENTS_DATA && window.EVENTS_DATA.codes) || [];
  const used = state.usedCodes || {};
  const activeList = codes.filter(c => !c.end || Date.parse(c.end) > nowMs);
  const unredeemedCount = activeList.filter(c => !used[c.code]).length;
  return { activeList, totalActive: activeList.length, unredeemedCount };
}

function rerenderHomePromoAreas() {
  const now = Date.now();
  const top = document.getElementById("homeTopArea");
  if (top) top.innerHTML = renderHomeIntroAndPromoHtml(now);
  const ban = document.getElementById("homePromoBannerArea");
  if (ban) ban.innerHTML = renderHomePromoBannerHtml(now);
  bindHomeHubEvents();
  if (typeof renderPhoneNotifs === "function") renderPhoneNotifs();
}

function renderHomeIntroAndPromoHtml(nowMs) {
  const { totalActive, unredeemedCount } = getHomePromoStats(nowMs);
  const allCollected = totalActive > 0 && unredeemedCount === 0;
  const miniPillHtml = allCollected
    ? `<button type="button" class="promo-mini-pill${homeCodesOpen ? " open" : ""}" id="homePromoMiniBtn" aria-expanded="${homeCodesOpen}">
         <span>${esc(t("Redemption codes"))} · ${totalActive}/${totalActive} ✓</span>
         <span class="quick-strip-chev" aria-hidden="true">▾</span>
       </button>`
    : "";
  return `
    <div class="card home-intro-card">
      <p id="pageSub" class="home-lead">${esc(t("Personal journal for Petit Planet collections, flowers, neighbors & Starsea"))}</p>
      ${miniPillHtml}
    </div>
    ${allCollected && homeCodesOpen ? `<div id="homeQuickPanel">${renderHomeCodesHtml(nowMs)}</div>` : ""}
  `;
}

function renderHomePromoBannerHtml(nowMs) {
  const { unredeemedCount } = getHomePromoStats(nowMs);
  if (unredeemedCount <= 0) return "";
  return `
    <button type="button" class="quick-strip-btn promo-banner-btn${homeCodesOpen ? " open" : ""}" id="quickCodesToggle" aria-expanded="${homeCodesOpen}">
      <span class="quick-strip-left">
        <span class="quick-strip-title">${esc(t("Redemption codes"))}</span>
        <span class="quick-strip-badge">${esc(t("{n} active").replace("{n}", String(unredeemedCount)))}</span>
      </span>
      <span class="quick-strip-chev" aria-hidden="true">▾</span>
    </button>
    ${homeCodesOpen ? `<div id="homeQuickPanel">${renderHomeCodesHtml(nowMs)}</div>` : ""}
  `;
}

function renderHomeCodesHtml(nowMs) {
  const codes = (window.EVENTS_DATA && window.EVENTS_DATA.codes) || [];
  if (!codes.length) return "";
  const used = state.usedCodes || {};
  const activeList = codes.filter(c => !c.end || Date.parse(c.end) > nowMs);
  if (!activeList.length) return "";
  const sorted = [...activeList].sort((a, b) => {
    const ua = !!used[a.code], ub = !!used[b.code];
    if (ua !== ub) return ua ? 1 : -1;
    const na = isRecentPromoCode(a, nowMs), nb = isRecentPromoCode(b, nowMs);
    if (na !== nb) return na ? -1 : 1;
    if (na && nb) {
      const da = Date.parse(a.added), db = Date.parse(b.added);
      if (da !== db) return db - da;
    }
    const ea = a.end ? Date.parse(a.end) : Infinity;
    const eb = b.end ? Date.parse(b.end) : Infinity;
    return ea - eb;
  });
  const unredeemedCount = activeList.filter(c => !used[c.code]).length;
  const shown = homeCodesExpanded ? sorted : sorted.slice(0, 4);
  const langSlug = pickText("ru-ru", "en-us");

  return `
    <section class="card home-hub-sec" id="homeCodesSec">
      ${renderHomeSectionHead(t("Redemption codes"), t("{n} active").replace("{n}", String(unredeemedCount)), `
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm" id="codesToggleAllBtn">
            ${esc(unredeemedCount > 0 ? t("Mark all") : t("Clear"))}
          </button>
          ${sorted.length > 4 ? `
            <button type="button" class="btn btn-sm" id="codesExpandBtn">
              ${esc(homeCodesExpanded ? t("Collapse") : t("Show all ({n})").replace("{n}", String(sorted.length)))}
            </button>
          ` : ""}
        </div>
      `)}
      <div class="codes-grid">
        ${shown.map(c => {
          const isUsed = !!used[c.code];
          const isNew = isRecentPromoCode(c, nowMs);
          const expSoon = c.end && (Date.parse(c.end) - nowMs < 7 * 86400000);
          const expTxt = c.end ? t("Until {d}").replace("{d}", fmtShortDate(c.end)) : t("No expiry");
          return `
            <div class="code-card${isUsed ? " used" : ""}">
              <div class="code-top">
                <span class="code-str">${esc(c.code)}</span>
                <span class="code-badges">
                  ${isNew ? `<span class="code-badge new">${esc(pickText("Новое", "New"))}</span>` : ""}
                  <span class="code-badge${expSoon ? " exp" : ""}">${esc(expTxt)}</span>
                </span>
              </div>
              <div class="code-rw">${esc(pickText(c.rwRu, c.rwEn))}</div>
              <div class="code-actions">
                <button type="button" class="code-copy-btn" data-copy-code="${esc(c.code)}">${esc(t("Copy"))}</button>
                <button type="button" class="code-used-btn${isUsed ? " active" : ""}" data-used-code="${esc(c.code)}">${isUsed ? "✓ " : ""}${esc(t("Used"))}</button>
                <a class="code-redeem-link" href="https://planet.hoyoverse.com/${langSlug}/redeem?code=${encodeURIComponent(c.code)}" target="_blank" rel="noopener noreferrer">${esc(t("Redeem ↗"))}</a>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}
