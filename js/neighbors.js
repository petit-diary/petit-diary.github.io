function getNearestBirthday() {
  const data = window.NEIGHBORS_DATA;
  if (!data) return null;
  const clk = getServerClock();
  const curY = clk.date.getFullYear();
  const today = new Date(curY, clk.month - 1, clk.day);
  const all = [...data.neighbors, ...data.npcs].filter(x => x.bday);
  let best = null;
  let bestDays = 999;
  for (const person of all) {
    const [m, d] = person.bday.split("-").map(Number);
    let target = new Date(curY, m - 1, d);
    if (target < today) target = new Date(curY + 1, m - 1, d);
    const diff = Math.round((target - today) / 86400000);
    if (diff < bestDays) {
      bestDays = diff;
      best = { person, days: diff, m, d };
    }
  }
  return best;
}

function renderBirthdayBanner(attrs) {
  const nearest = getNearestBirthday();
  if (!nearest) return "";
  const isEn = language === "en";
  return `
    <div class="bday-banner"${attrs ? ` ${attrs}` : ""}>
      <img src="${esc(nearest.person.img)}" alt="">
      <span>${esc(nearest.days === 0 ? t("Birthday today!") : t("Next birthday"))}: <b>${esc(pickText(nearest.person.ru, nearest.person.en))}</b></span>
      <small>${isEn ? `${nearest.m}/${nearest.d}` : `${nearest.d}.${nearest.m}`}${nearest.days > 0 ? ` · ${nearest.days}d` : ""}</small>
    </div>
  `;
}

function formatNeighborBirthday(bday) {
  const [m, d] = (bday || "").split("-");
  if (!m || !d) return "";
  return pickText(`${d}.${m}`, `${m}/${d}`);
}

function findOmnidexItemLoc(key) {
  if (!key || !window.OMNIDEX_DATA) return null;
  for (const [catId, sets] of Object.entries(window.OMNIDEX_DATA)) {
    if (!Array.isArray(sets)) continue;
    for (const s of sets) {
      if (s.items.some(it => it[0] === key)) return { catId, setId: s.id };
    }
  }
  return null;
}

let neighborFilter = "all";
var neighborOriginFilter = "all";
const NEIGHBOR_UNRELEASED_IDS = new Set(["frostia", "nerina"]);
const NEIGHBOR_SEASON_IDS = new Set(["medowlyn", "rebella", "heyu"]);
const NB_HOME_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>`;

function getNeighborOrigin(n) {
  if (NEIGHBOR_UNRELEASED_IDS.has(n.id)) {
    return { key: "unreleased", ru: "Не вышел", en: "Unreleased", cls: "nb-orig-unreleased" };
  }
  const seasonIds = window.EVENTS_DATA?.season?.neighbors;
  if ((Array.isArray(seasonIds) && seasonIds.includes(n.id)) || NEIGHBOR_SEASON_IDS.has(n.id)) {
    return { key: "snowfall", ru: "Снежный сезон", en: "Snowfall", cls: "nb-orig-snowfall" };
  }
  const g = `${n.galaxyRu || ""} ${n.galaxyEn || ""}`.toLowerCase();
  if (g.includes("хэся") || g.includes("hexia")) {
    return { key: "hexia", ru: "Хэся", en: "Hexia", cls: "nb-orig-hexia" };
  }
  if (g.includes("тафис") || g.includes("taffeh")) {
    return { key: "taffeh", ru: "Тафис", en: "Taffeh", cls: "nb-orig-taffeh" };
  }
  return null;
}

function getLovedNeighborId() {
  const profFav = state.profile?.favNeighbor;
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  return (profFav && nbs.some(n => n.id === profFav)) ? profFav : "";
}

function toggleResidentNeighbor(id) {
  if (NEIGHBOR_UNRELEASED_IDS.has(id)) return;
  if (!state.residents) state.residents = {};
  if (state.residents[id]) delete state.residents[id];
  else state.residents[id] = true;
  save();
}

function toggleStarNeighbor(id) {
  if (!Array.isArray(state.favNeighbors)) state.favNeighbors = [];
  const idx = state.favNeighbors.indexOf(id);
  if (idx >= 0) state.favNeighbors.splice(idx, 1);
  else state.favNeighbors.push(id);
  save();
}

function renderNeighborsQuickPickerHtml() {
  const data = window.NEIGHBORS_DATA;
  if (!data) return "";
  const isEn = language === "en";
  const res = state.residents || {};
  const lovedId = getLovedNeighborId();
  const starSet = new Set(state.favNeighbors || []);
  const released = data.neighbors.filter(n => !NEIGHBOR_UNRELEASED_IDS.has(n.id));
  const resCnt = released.filter(n => !!res[n.id]).length;
  return `
    <div class="nb-quick-picker" id="nbQuickPicker">
      <div class="nb-qp-head">
        <span>${esc(t("Neighbors on your planet"))}</span>
        <b>${resCnt} / ${released.length}</b>
      </div>
      <div class="nb-qp-row">
        ${released.map(n => {
          const isRes = !!res[n.id];
          const isLoved = n.id === lovedId;
          const isStar = starSet.has(n.id);
          const nm = isEn ? n.en : n.ru;
          return `<button type="button" class="nb-qp-btn${isRes ? " is-res" : ""}${isStar ? " is-star" : ""}${isLoved ? " is-fav" : ""}" data-res-nb="${esc(n.id)}" title="${esc(nm)}" aria-label="${esc(nm)}" aria-pressed="${isRes}"><img src="${esc(n.img)}" alt="" loading="lazy"></button>`;
        }).join("")}
      </div>
    </div>
  `;
}

function renderNeighborsListHtml() {
  const data = window.NEIGHBORS_DATA;
  if (!data) return `<div class="card"><div class="empty">${esc(t("No matching entries"))}</div></div>`;
  const isEn = language === "en";
  const q = neighborQuery.trim().toLowerCase();
  const res = state.residents || {};
  const lovedId = getLovedNeighborId();
  const starArr = state.favNeighbors || [];
  const starSet = new Set(starArr);

  const filtered = data.neighbors.filter(n => {
    if (neighborFilter === "residents" && !res[n.id]) return false;
    if (neighborFilter === "favorites" && !starSet.has(n.id)) return false;
    if (neighborOriginFilter !== "all") {
      const orig = getNeighborOrigin(n);
      if (!orig || orig.key !== neighborOriginFilter) return false;
    }
    if (!q) return true;
    if (n.ru.toLowerCase().includes(q) || n.en.toLowerCase().includes(q)) return true;
    if (n.loved.some(g => g.ru.toLowerCase().includes(q) || g.en.toLowerCase().includes(q))) return true;
    if (n.likedRu.some(x => x.toLowerCase().includes(q)) || n.likedEn.some(x => x.toLowerCase().includes(q))) return true;
    return false;
  });

  if (!filtered.length) return `<div class="card"><div class="empty" style="border:0;padding:20px 0">${esc(t("No matching entries"))}</div></div>`;

  filtered.sort((a, b) => {
    if (a.id === lovedId && b.id !== lovedId) return -1;
    if (b.id === lovedId && a.id !== lovedId) return 1;
    const sa = starArr.indexOf(a.id), sb = starArr.indexOf(b.id);
    if (sa >= 0 || sb >= 0) {
      if (sa >= 0 && sb >= 0) return sa - sb;
      return sa >= 0 ? -1 : 1;
    }
    const ra = res[a.id] ? 1 : 0, rb = res[b.id] ? 1 : 0;
    if (ra !== rb) return rb - ra;
    const ua = NEIGHBOR_UNRELEASED_IDS.has(a.id) ? 1 : 0;
    const ub = NEIGHBOR_UNRELEASED_IDS.has(b.id) ? 1 : 0;
    if (ua !== ub) return ua - ub;
    return 0;
  });

  return `<div class="neighbor-grid">${filtered.map(n => {
    const isLoved = n.id === lovedId;
    const isStar = starSet.has(n.id);
    const isRes = !!res[n.id];
    const orig = getNeighborOrigin(n);
    const isUnreleased = orig && orig.key === "unreleased";
    const origPill = orig
      ? `<span class="nb-orig-pill ${orig.cls}">${esc(isEn ? orig.en : orig.ru)}</span>`
      : "";
    const name = pickText(n.ru, n.en);
    const altName = pickText(n.en, n.ru);
    const bdayFmt = formatNeighborBirthday(n.bday);
    const lv = state.neighbors?.[n.id] || 0;
    const specialHelps = (n.helps || []).filter(h => h.own && h.lv > 0 && h.titleRu);
    const specialHtml = specialHelps.length
      ? `<div class="nb-special-pills">${specialHelps.map(h => `<span class="tag${lv >= h.lv ? " tag-accent" : " tag-rare"}">${esc(t("Lv."))} ${h.lv} · ${esc(isEn ? h.titleEn : h.titleRu)}</span>`).join("")}</div>`
      : "";
    const lovedThumbs = n.loved.map(g => {
      const gName = isEn ? g.en : g.ru;
      return g.img ? `<img class="nb-loved-thumb" src="${esc(resolveImg(g.img))}" alt="${esc(gName)}" title="${esc(gName)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
    }).join("");

    return `
      <article class="neighbor-card is-clickable${isLoved ? " is-fav" : ""}${isStar ? " is-star" : ""}${isRes ? " is-res" : ""}${isUnreleased ? " is-unreleased" : ""}" data-nb-card="${esc(n.id)}" data-open-nb="${esc(n.id)}" role="button" tabindex="0">
        <div class="neighbor-head">
          <img class="neighbor-avatar" src="${esc(n.img)}" alt="${esc(name)}" loading="lazy">
          <div class="neighbor-title">
            <h3 class="neighbor-name">${esc(name)}</h3>
            <div class="neighbor-meta">${esc(altName)}${bdayFmt ? ` · ${isEn ? "Birthday" : "ДР"}: ${bdayFmt}` : ""}${origPill ? ` ${origPill}` : ""}</div>
          </div>
          ${isUnreleased ? "" : `<button type="button" class="nb-res-btn${isRes ? " active" : ""}" data-res-nb="${esc(n.id)}" onclick="event.stopPropagation()" title="${esc(t("On my planet"))}" aria-label="${esc(t("On my planet"))}" aria-pressed="${isRes}">${NB_HOME_SVG}</button>`}
          <button type="button" class="nb-star-btn${isStar ? " active" : ""}" data-star-nb="${esc(n.id)}" onclick="event.stopPropagation()" title="${esc(t("Star ★"))}" aria-label="${esc(t("Star ★"))}" aria-pressed="${isStar}">★</button>
          <button type="button" class="nb-fav-btn${isLoved ? " active" : ""}" data-loved-nb="${esc(n.id)}" onclick="event.stopPropagation()" title="${esc(t("Favorite neighbor ♥"))}" aria-label="${esc(t("Favorite neighbor ♥"))}" aria-pressed="${isLoved}">♥</button>
          <div class="trust-ctrl" onclick="event.stopPropagation()" aria-label="${esc(t("Trust"))}">
            <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="-1" aria-label="-">−</button>
            <span class="trust-val${lv >= 8 ? " max" : ""}" data-trust-val="${esc(n.id)}">${lv}/8</span>
            <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="1" aria-label="+">+</button>
          </div>
        </div>
        ${specialHtml}
        <div class="nb-loved-thumbs">${lovedThumbs}</div>
        <div class="nb-card-foot">
          <span>${esc(isEn ? (n.jobEn || n.galaxyEn || "") : (n.jobRu || n.galaxyRu || ""))}</span>
          <span>${esc(t("Details →"))}</span>
        </div>
      </article>
    `;
  }).join("")}</div>`;
}

function openNeighborDetail(nbId) {
  tabHistory.push({ tab: "neighbors", neighborId: activeNeighborId });
  if (tabHistory.length > 25) tabHistory.shift();
  activeNeighborId = nbId;
  pushAppHistory("neighbors", activeNeighborId);
  renderNeighborDetailView(activeNeighborId);
  updatePhoneNavButtons();
  window.scrollTo({ top: 0, behavior: "instant" });
}

function renderNeighborDetailView(nbId) {
  const data = window.NEIGHBORS_DATA;
  const idx = data ? data.neighbors.findIndex(x => x.id === nbId) : -1;
  if (idx < 0) { activeNeighborId = ""; return renderNeighborsView(); }
  const n = data.neighbors[idx];
  const prevNb = data.neighbors[(idx - 1 + data.neighbors.length) % data.neighbors.length];
  const nextNb = data.neighbors[(idx + 1) % data.neighbors.length];
  const isEn = language === "en";
  const name = pickText(n.ru, n.en);
  const altName = pickText(n.en, n.ru);
  const bdayFmt = formatNeighborBirthday(n.bday);
  const orig = getNeighborOrigin(n);
  const origPill = orig
    ? `<span class="nb-orig-pill ${orig.cls}">${esc(isEn ? orig.en : orig.ru)}</span>`
    : "";
  const nickname = window.KEEPSAKES_DATA?.nicknames?.[n.id] || "";
  const ksNb = window.KEEPSAKES_DATA?.neighbors?.[n.id] || null;
  const ksCurr = ksNb ? window.KEEPSAKES_DATA?.currencies?.[ksNb.archiboo] : null;
  const ksTotalTiers = ksNb ? ksNb.tiers.length : 0;
  const ksDoneTiers = ksNb ? ksNb.tiers.filter(tr => !!state.owned?.[`ks-${n.id}-${tr.t}`]).length : 0;
  const ksTotalCost = ksNb ? ksNb.tiers.reduce((sum, tr) => sum + tr.cost, 0) : 0;
  const ksLeftCost = ksNb ? ksNb.tiers.reduce((sum, tr) => sum + (state.owned?.[`ks-${n.id}-${tr.t}`] ? 0 : tr.cost), 0) : 0;
  const ksSummaryCardHtml = ksNb && ksCurr ? `
    <div class="card" style="margin-top:14px">
      <div class="ks-nb-summary">
        <div class="ks-nb-summary-info">
          <h3 style="margin:0 0 6px;font-size:15px;font-weight:600">${esc(t("Keepsakes & Archiboo"))}</h3>
          <div class="ks-arch-pill">
            <img src="${esc(ksCurr.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">
            <span>${esc(pickText(ksCurr.ru, ksCurr.en))}: <b>${ksLeftCost}</b> / ${ksTotalCost}</span>
          </div>
          <span class="ks-nb-tiers-txt">${esc(t("Tier"))} ${ksDoneTiers} / ${ksTotalTiers}</span>
        </div>
        <button type="button" class="btn btn-sm" data-open-nb-gifts="${esc(orig ? orig.key : "all")}">${esc(t("Open in Keepsakes →"))}</button>
      </div>
    </div>
  ` : "";
  const lv = state.neighbors?.[n.id] || 0;
  const ratio = lv / 8;
  const quote = isEn ? n.quoteEn : n.quoteRu;
  const galaxy = isEn ? n.galaxyEn : n.galaxyRu;
  const job = isEn ? n.jobEn : n.jobRu;

  const lovedHtml = n.loved.map(g => {
    const gName = isEn ? g.en : g.ru;
    const gLoc = findOmnidexItemLoc(g.key);
    const attrs = gLoc ? ` data-nb-open-cat="${esc(gLoc.catId)}" data-nb-open-set="${esc(gLoc.setId)}" data-nb-open-key="${esc(g.key)}"` : "";
    const img = g.img ? `<img src="${esc(resolveImg(g.img))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
    return `<span class="nb-gift${gLoc ? " is-link" : ""}"${attrs}>${img}<span>${esc(gName)}</span></span>`;
  }).join("");
  const likedHtml = (isEn ? n.likedEn : n.likedRu).map(x => `<span class="nb-tag-good">${esc(x)}</span>`).join("");
  const disItemsHtml = n.disItems.map(g => {
    const gName = isEn ? g.en : g.ru;
    const img = g.img ? `<img src="${esc(resolveImg(g.img))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
    return `<span class="nb-gift" style="border-color:var(--danger-border)">${img}<span>${esc(gName)}</span></span>`;
  }).join("");
  const disTagsHtml = (isEn ? n.disTagsEn : n.disTagsRu).map(x => `<span class="nb-tag-bad">${esc(x)}</span>`).join("");

  const bondHtml = (n.bond || []).map(b => {
    const hasOwn = b.rewards.some(r => r.own);
    const unlocked = lv >= b.lv;
    const rws = b.rewards.map(r => `
      <div class="nb-rw-item">
        ${r.own ? `<span class="tag tag-rare" style="margin-right:6px">${esc(t("Special"))}</span>` : ""}
        <b>${esc(isEn ? r.titleEn : r.titleRu)}</b>${(isEn ? r.descEn : r.descRu) ? ` — ${esc(isEn ? r.descEn : r.descRu)}` : ""}
      </div>
    `).join("");
    const quest = isEn ? b.questEn : b.questRu;
    return `
      <div class="nb-lv-card${unlocked ? " unlocked" : ""}${hasOwn ? " special" : ""}" data-nb-lv-row="${b.lv}">
        <div>
          <div class="nb-lv-num">${esc(t("Lv."))} ${b.lv}</div>
          <div class="nb-lv-rank">${esc(isEn ? b.rankEn : b.rankRu)}</div>
        </div>
        <div class="nb-lv-rewards">
          ${rws}
          ${quest ? `<div class="nb-rw-quest">${esc(t("Before Lv. {n}", { n: b.lv + 1 }))}: ${esc(quest)}</div>` : ""}
        </div>
      </div>
    `;
  }).join("");

  const trData = n.travel || {};
  const skillsHtml = (trData.skills || []).map(sk => `<span class="nb-tag-good">${sk.pro ? "★ " : ""}${esc(isEn ? sk.en : sk.ru)}</span>`).join("");
  const weakHtml = (isEn ? (trData.weakEn || []) : (trData.weakRu || [])).map(x => `<span class="nb-tag-bad">${esc(x)}</span>`).join("");
  const meetTxt = isEn ? (trData.meetEn || "") : (trData.meetRu || "");
  const nbZones = window.PPT_VOYAGE?.findZonesForNeighbor ? window.PPT_VOYAGE.findZonesForNeighbor(n.id) : [];
  const nbZonesHtml = nbZones.length
    ? `<div style="margin-top:10px">
        <div class="nb-sec-lbl">${esc(isEn ? "Starsea Voyage islets" : "Островки Астровояжа")}</div>
        <div class="modal-rel-chips">
          ${nbZones.map(z => `<button type="button" class="rel-chip voyage" data-open-voyage-zone="${esc(z.zone.id)}"><span class="vy-rc-zone">${esc(z.zone.code)}</span><span>${esc(isEn ? z.noteEn : z.noteRu)}</span></button>`).join("")}
        </div>
      </div>`
    : "";

  const cleanHelps = (n.helps || []).filter(h => h.lv > 0 && (h.titleRu || h.titleEn));
  const helpsHtml = cleanHelps.map(h => `
    <div class="nb-help-row${lv >= h.lv ? " unlocked" : ""}" data-nb-help-lv="${h.lv}">
      <span class="tag${lv >= h.lv ? " tag-accent" : ""}" style="flex-shrink:0">${esc(t("Lv."))} ${h.lv}</span>
      <span><b>${esc(isEn ? h.titleEn : h.titleRu)}</b>${!h.own ? ` <small class="tag">${esc(t("All neighbors@@nbUniversal"))}</small>` : ""} — ${esc(isEn ? h.descEn : h.descRu)}</span>
    </div>
  `).join("");

  document.getElementById("content").innerHTML = `
    <div class="nb-detail-nav">
      <button type="button" class="btn" id="nbBackBtn">${esc(t("← All neighbors"))}</button>
      <div class="actions">
        <button type="button" class="btn btn-sm" id="nbPrevBtn">← ${esc(isEn ? prevNb.en : prevNb.ru)}</button>
        <button type="button" class="btn btn-sm" id="nbNextBtn">${esc(isEn ? nextNb.en : nextNb.ru)} →</button>
      </div>
    </div>

    <div class="card">
      <div class="nb-hero">
        <img class="nb-hero-avatar" src="${esc(n.img)}" alt="${esc(name)}">
        <div class="nb-hero-info">
          <h2>${esc(name)}</h2>
          <div class="nb-hero-sub">${esc(altName)}</div>
          <div class="nb-facts-row">
            ${origPill}
            ${nickname ? `<span class="nb-fact-pill"><small>${esc(t("Nickname"))}:</small> <b>${esc(nickname)}</b></span>` : ""}
            ${bdayFmt ? `<span class="nb-fact-pill"><small>${esc(t("Birthday"))}:</small> <b>${bdayFmt}</b></span>` : ""}
            ${galaxy ? `<span class="nb-fact-pill"><small>${esc(t("Galaxy"))}:</small> <b>${esc(galaxy)}</b></span>` : ""}
            ${job ? `<span class="nb-fact-pill"><small>${esc(t("Role"))}:</small> <b>${esc(job)}</b></span>` : ""}
          </div>
        </div>
        ${NEIGHBOR_UNRELEASED_IDS.has(n.id) ? "" : `<button type="button" class="nb-res-btn${state.residents?.[n.id] ? " active" : ""}" data-res-nb="${esc(n.id)}" title="${esc(t("On my planet"))}" aria-label="${esc(t("On my planet"))}" aria-pressed="${!!state.residents?.[n.id]}">${NB_HOME_SVG}</button>`}
        <button type="button" class="nb-star-btn${(state.favNeighbors || []).includes(n.id) ? " active" : ""}" data-star-nb="${esc(n.id)}" title="${esc(t("Star ★"))}" aria-label="${esc(t("Star ★"))}" aria-pressed="${(state.favNeighbors || []).includes(n.id)}">★</button>
        <button type="button" class="nb-fav-btn${getLovedNeighborId() === n.id ? " active" : ""}" data-loved-nb="${esc(n.id)}" title="${esc(t("Favorite neighbor ♥"))}" aria-label="${esc(t("Favorite neighbor ♥"))}" aria-pressed="${getLovedNeighborId() === n.id}">♥</button>
        <div class="trust-ctrl" aria-label="${esc(t("Trust"))}">
          <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="-1" aria-label="-">−</button>
          <span class="trust-val${lv >= 8 ? " max" : ""}" data-trust-val="${esc(n.id)}">${lv}/8</span>
          <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="1" aria-label="+">+</button>
        </div>
      </div>
      <div class="cat-view-progress" style="margin:14px 0 0" aria-hidden="true"><i id="nbDetailBar" style="transform:scaleX(${ratio})"></i></div>
      ${quote ? `<blockquote class="nb-quote">${esc(quote)}</blockquote>` : ""}
    </div>

    ${ksSummaryCardHtml}

    <div class="card" style="margin-top:14px">
      <h3 style="margin:0 0 12px;font-size:15px;font-weight:500">${esc(t("Loves"))} &amp; ${esc(t("Likes (tags)"))}</h3>
      <div style="margin-bottom:12px"><div class="nb-sec-lbl">${esc(t("Loves"))}</div><div class="nb-gifts">${lovedHtml}</div></div>
      ${likedHtml ? `<div style="margin-bottom:12px"><div class="nb-sec-lbl">${esc(t("Likes (tags)"))}</div><div class="nb-gifts">${likedHtml}</div></div>` : ""}
      ${(disItemsHtml || disTagsHtml) ? `<div><div class="nb-sec-lbl">${esc(t("Dislikes"))}</div><div class="nb-gifts">${disItemsHtml}${disTagsHtml}</div></div>` : ""}
    </div>

    ${(helpsHtml || skillsHtml || weakHtml || meetTxt || nbZonesHtml) ? `
    <div class="card" style="margin-top:14px">
      ${helpsHtml ? `<h3 style="margin:0 0 10px;font-size:15px;font-weight:500">${esc(t("Planet help"))}</h3><div class="nb-helps" style="border-top:0;padding-top:0;margin-bottom:14px">${helpsHtml}</div>` : ""}
      ${(skillsHtml || weakHtml || meetTxt || nbZonesHtml) ? `
        <h3 style="margin:0 0 10px;font-size:15px;font-weight:500">${esc(t("Starsea companion skills"))}</h3>
        ${skillsHtml ? `<div style="margin-bottom:8px"><div class="nb-sec-lbl">${esc(t("Good at"))}</div><div class="nb-gifts">${skillsHtml}</div></div>` : ""}
        ${weakHtml ? `<div style="margin-bottom:8px"><div class="nb-sec-lbl">${esc(t("Cannot do"))}</div><div class="nb-gifts">${weakHtml}</div></div>` : ""}
        ${meetTxt ? `<div class="nb-facts-row" style="margin-top:6px"><span class="nb-fact-pill">${esc(meetTxt)}</span></div>` : ""}
        ${nbZonesHtml}
      ` : ""}
    </div>` : ""}

    ${bondHtml ? `
    <div class="card" style="margin-top:14px">
      <h3 style="margin:0 0 12px;font-size:15px;font-weight:500">${esc(t("Trust level rewards & buffs"))}</h3>
      <div class="nb-ladder-list">${bondHtml}</div>
    </div>` : ""}
  `;

  document.getElementById("nbBackBtn").onclick = () => {
    if (_appHistoryDepth > 0) { history.back(); return; }
    activeNeighborId = "";
    renderNeighborsView();
  };
  document.getElementById("nbPrevBtn").onclick = () => openNeighborDetail(prevNb.id);
  document.getElementById("nbNextBtn").onclick = () => openNeighborDetail(nextNb.id);
  bindNeighborEvents();
}

function bindNeighborEvents() {
  document.querySelectorAll("[data-open-nb]").forEach(card => {
    card.onclick = () => openNeighborDetail(card.dataset.openNb);
    card.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.tagName === "BUTTON") return;
        e.preventDefault();
        openNeighborDetail(card.dataset.openNb);
      }
    };
  });
  document.querySelectorAll("[data-open-voyage-zone]").forEach(btn => {
    btn.onclick = () => openVoyageZone(btn.dataset.openVoyageZone);
  });
  document.querySelectorAll("[data-trust-id]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.trustId;
      const delta = Number(btn.dataset.trustDelta);
      const cur = state.neighbors?.[id] || 0;
      const next = Math.max(0, Math.min(8, cur + delta));
      if (!state.neighbors) state.neighbors = {};
      if (next > 0) {
        state.neighbors[id] = next;
        if (cur === 0) {
          state.residents = state.residents || {};
          state.residents[id] = true;
        }
      } else delete state.neighbors[id];
      save();
      const qp = document.getElementById("nbQuickPicker");
      if (qp) { qp.outerHTML = renderNeighborsQuickPickerHtml(); bindNeighborEvents(); }
      const valEl = document.querySelector(`[data-trust-val="${id}"]`);
      if (valEl) {
        valEl.textContent = `${next}/8`;
        valEl.classList.toggle("max", next >= 8);
      }
      const dBar = document.getElementById("nbDetailBar");
      if (dBar) dBar.style.transform = `scaleX(${next / 8})`;
      document.querySelectorAll("[data-nb-lv-row]").forEach(row => {
        row.classList.toggle("unlocked", next >= Number(row.dataset.nbLvRow));
      });
      document.querySelectorAll("[data-nb-help-lv]").forEach(row => {
        const ok = next >= Number(row.dataset.nbHelpLv);
        row.classList.toggle("unlocked", ok);
        const tag = row.querySelector(".tag");
        if (tag) tag.classList.toggle("tag-accent", ok);
      });
      updateNeighborStats();
    };
  });
  document.querySelectorAll("[data-nb-open-key]").forEach(el => {
    el.onclick = () => openItemModal(el.dataset.nbOpenCat, el.dataset.nbOpenSet, el.dataset.nbOpenKey);
  });
  const refreshNeighborsUi = () => {
    const data = window.NEIGHBORS_DATA;
    if (!data) return;
    if (activeNeighborId) {
      renderNeighborDetailView(activeNeighborId);
      return;
    }
    const qp = document.getElementById("nbQuickPicker");
    if (qp) qp.outerHTML = renderNeighborsQuickPickerHtml();
    const resCnt = data.neighbors.filter(n => !!state.residents?.[n.id]).length;
    const favCnt = (state.favNeighbors || []).length;
    const fRes = document.getElementById("nbCntRes"); if (fRes) fRes.textContent = String(resCnt);
    const fFav = document.getElementById("nbCntFav"); if (fFav) fFav.textContent = String(favCnt);
    document.querySelectorAll("[data-nb-filter]").forEach(b => b.classList.toggle("active", b.dataset.nbFilter === neighborFilter));
    document.querySelectorAll("[data-nb-origin]").forEach(b => b.classList.toggle("active", b.dataset.nbOrigin === neighborOriginFilter));
    const listEl = document.getElementById("neighborsList");
    if (listEl) listEl.innerHTML = renderNeighborsListHtml();
    bindNeighborEvents();
  };
  document.querySelectorAll("[data-res-nb]").forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      toggleResidentNeighbor(btn.dataset.resNb);
      refreshNeighborsUi();
    };
  });
  document.querySelectorAll("[data-star-nb]").forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      toggleStarNeighbor(btn.dataset.starNb);
      refreshNeighborsUi();
    };
  });
  document.querySelectorAll("[data-loved-nb]").forEach(btn => {
    btn.onclick = (e) => {
      e.stopPropagation();
      const id = btn.dataset.lovedNb;
      saveCardPrefs({ favNeighbor: getLovedNeighborId() === id ? "" : id });
      refreshNeighborsUi();
    };
  });
  document.querySelectorAll("[data-nb-filter]").forEach(btn => {
    btn.onclick = () => {
      const f = btn.dataset.nbFilter;
      if (f === neighborFilter) return;
      neighborFilter = f;
      refreshNeighborsUi();
    };
  });
  document.querySelectorAll("[data-nb-origin]").forEach(btn => {
    btn.onclick = () => {
      const o = btn.dataset.nbOrigin;
      if (o === neighborOriginFilter) return;
      neighborOriginFilter = o;
      refreshNeighborsUi();
    };
  });
  document.querySelectorAll("[data-open-nb-gifts]").forEach(btn => {
    btn.onclick = () => {
      window.giftsOriginFilter = btn.dataset.openNbGifts || "all";
      switchActiveTab("gifts");
      window.scrollTo({ top: 0, behavior: "instant" });
    };
  });
}

function updateNeighborStats() {
  const data = window.NEIGHBORS_DATA;
  if (!data) return;
  const maxTotal = data.neighbors.length * 8;
  const curTotal = data.neighbors.reduce((sum, n) => sum + (state.neighbors?.[n.id] || 0), 0);
  const bar = document.getElementById("nbProgBar");
  const txt = document.getElementById("nbProgText");
  const pct = document.getElementById("nbProgPct");
  if (bar) bar.style.transform = `scaleX(${maxTotal ? curTotal / maxTotal : 0})`;
  if (txt) txt.textContent = `${curTotal} / ${maxTotal}`;
  if (pct) pct.textContent = `${maxTotal ? Math.round((curTotal / maxTotal) * 100) : 0}%`;
}

const NEIGHBORS_FAQ = [
  {
    qRu: "Как работает уровень дружбы (доверия) с соседями?",
    qEn: "How does neighbor friendship (trust) work?",
    aRu: "Общение, выполнение поручений и подарки повышают доверие каждого соседа (от 0 до 8 уровня). На новых уровнях открываются награды, рецепты и особые бонусы помощи на планете.",
    aEn: "Chatting, completing errands, and giving gifts raise each neighbor's trust level (0 to 8). Reaching higher levels unlocks rewards, recipes, and special planet help perks."
  },
  {
    qRu: "Какие подарки лучше дарить?",
    qEn: "Which gifts should I give?",
    aRu: "У каждого соседа есть любимые и нелюбимые предметы. Любимые подарки дают максимум очков дружбы — используйте блок «Подбор подарков», чтобы быстро найти подходящий предмет. Нелюбимые лучше не дарить.",
    aEn: "Each neighbor has loved and disliked items. Loved gifts grant the most friendship points — use the Gift Finder below to quickly match items you have, and avoid disliked gifts."
  },
  {
    qRu: "Сколько подарков можно дарить в день?",
    qEn: "How many gifts can I give per day?",
    aRu: "Обычно каждому соседу можно вручить ограниченное количество подарков до ежедневного сброса сервера, поэтому выгоднее сразу выбирать любимые вещи из их списка.",
    aEn: "Each neighbor accepts a limited number of gifts before the daily server reset, so it is best to prioritize items from their loved list."
  },
  {
    qRu: "Что даёт день рождения соседа?",
    qEn: "What happens on a neighbor's birthday?",
    aRu: "В день рождения соседа появляется баннер в верхней части раздела — подарок в этот день приносит повышенную награду и праздничную реакцию.",
    aEn: "A banner appears at the top of this section on a neighbor's birthday — giving a gift on that day grants bonus points and a special greeting."
  },
  {
    qRu: "Зачем отмечать соседей «На планете» и звёздочкой?",
    qEn: "Why mark neighbors as On planet or Starred?",
    aRu: "Фильтр «На планете» помогает видеть только тех, кто уже живёт у вас, а звёздочка выделяет приоритетных соседей, с которыми вы сейчас качаете дружбу.",
    aEn: "The On planet filter shows only residents currently living on your planet, and starring lets you prioritize neighbors you are actively leveling up."
  }
];

function renderNeighborsView() {
  const data = window.NEIGHBORS_DATA;
  if (!data) {
    document.getElementById("content").innerHTML = `<div class="card"><div class="empty">${esc(t("No matching entries"))}</div></div>`;
    return;
  }
  if (activeNeighborId && data.neighbors.some(x => x.id === activeNeighborId)) {
    return renderNeighborDetailView(activeNeighborId);
  }
  const isEn = language === "en";
  const maxTotal = data.neighbors.length * 8;
  const curTotal = data.neighbors.reduce((sum, n) => sum + (state.neighbors?.[n.id] || 0), 0);
  const nbRatio = maxTotal ? curTotal / maxTotal : 0;
  const nbPct = Math.round(nbRatio * 100);
  const bdayBanner = renderBirthdayBanner();
  const originCounts = { all: data.neighbors.length, hexia: 0, taffeh: 0, snowfall: 0, unreleased: 0 };
  data.neighbors.forEach(nb => {
    const o = getNeighborOrigin(nb);
    if (o && originCounts[o.key] !== undefined) originCounts[o.key]++;
  });

  const npcsHtml = data.npcs.map(np => `
    <div class="npc-card">
      <img src="${esc(np.img)}" alt="" loading="lazy">
      <div>
        <div class="npc-name">${esc(pickText(np.ru, np.en))}</div>
        <div class="npc-role">${esc(pickText(np.roleRu, np.roleEn))}</div>
        ${np.bday ? `<div class="npc-bday">${formatNeighborBirthday(np.bday)}</div>` : ""}
      </div>
    </div>
  `).join("");

  document.getElementById("content").innerHTML = `
    <div class="card">
      <div class="section-head">
        <div class="cat-header">
          <div class="cat-icon-box"${catIconBoxStyle("neighbors")}>${renderCatIcon("neighbors")}</div>
          <div>
            <div class="flower-title-row">
              <h2>${esc(t("Neighbors & gifts"))}</h2>
              <button type="button" class="flower-faq-btn" id="neighborsFaqBtn" title="${esc(language === "en" ? "Frequently Asked Questions" : "Частые вопросы")}" aria-label="${esc(language === "en" ? "Frequently Asked Questions" : "Частые вопросы")}">
                <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.2 1-1.2 1.8v.5"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/></svg>
              </button>
            </div>
            <p>${esc(t("Loved & disliked gifts, birthdays, help perks, and trust tracker"))}</p>
          </div>
        </div>
      </div>
      <div class="cat-view-prog-row">
        <b class="num" id="nbProgText">${curTotal} / ${maxTotal}</b>
        <div class="cat-view-progress" aria-hidden="true"><i id="nbProgBar" style="transform:scaleX(${nbRatio})"></i></div>
        <span class="num" id="nbProgPct">${nbPct}%</span>
      </div>
      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input id="neighborSearch" class="input" type="search" value="${esc(neighborQuery)}" placeholder="${esc(t("Search neighbor or gift"))}">
        </div>
        <div class="home-pills" role="tablist" aria-label="Neighbor filter">
          <button type="button" class="home-pill${neighborFilter === "all" ? " active" : ""}" data-nb-filter="all">${esc(t("All"))}<span class="cnt">${data.neighbors.length}</span></button>
          <button type="button" class="home-pill${neighborFilter === "residents" ? " active" : ""}" data-nb-filter="residents">${esc(t("On planet"))}<span class="cnt" id="nbCntRes">${data.neighbors.filter(n => !!state.residents?.[n.id]).length}</span></button>
          <button type="button" class="home-pill${neighborFilter === "favorites" ? " active" : ""}" data-nb-filter="favorites">${esc(t("Starred ★"))}<span class="cnt" id="nbCntFav">${(state.favNeighbors || []).length}</span></button>
        </div>
      </div>
      <div class="nb-origin-bar">
        <div class="home-pills" role="tablist" aria-label="Origin filter">
          <button type="button" class="home-pill${neighborOriginFilter === "all" ? " active" : ""}" data-nb-origin="all">${esc(t("All"))}<span class="cnt">${originCounts.all}</span></button>
          <button type="button" class="home-pill${neighborOriginFilter === "hexia" ? " active" : ""}" data-nb-origin="hexia">${esc(t("Hexia"))}<span class="cnt">${originCounts.hexia}</span></button>
          <button type="button" class="home-pill${neighborOriginFilter === "taffeh" ? " active" : ""}" data-nb-origin="taffeh">${esc(t("Taffeh"))}<span class="cnt">${originCounts.taffeh}</span></button>
          <button type="button" class="home-pill${neighborOriginFilter === "snowfall" ? " active" : ""}" data-nb-origin="snowfall">${esc(t("Snowfall"))}<span class="cnt">${originCounts.snowfall}</span></button>
          <button type="button" class="home-pill${neighborOriginFilter === "unreleased" ? " active" : ""}" data-nb-origin="unreleased">${esc(t("Unreleased"))}<span class="cnt">${originCounts.unreleased}</span></button>
        </div>
      </div>
      ${bdayBanner}
      ${renderNeighborsQuickPickerHtml()}
    </div>

    <section class="card nb-gf-card" id="nbGiftFinderCard">${renderNeighborsGiftFinderHtml()}</section>

    <div id="neighborsList">${renderNeighborsListHtml()}</div>

    <div class="card" style="margin-top:16px">
      <h3 style="margin:0 0 12px;font-size:15px;font-weight:500">${esc(t("Town NPCs (no gifts)"))}</h3>
      <div class="npc-grid">${npcsHtml}</div>
    </div>
  `;

  const updateNbGiftResults = () => {
    const res = document.getElementById("nbGfResults");
    if (!res) return;
    res.innerHTML = renderNeighborsGiftResultsHtml();
    bindGiftFinderClicks(res);
  };
  const debouncedNbGfSearch = debounce(updateNbGiftResults, 100);
  const nbGfInp = document.getElementById("nbGfQueryInp");
  if (nbGfInp) {
    nbGfInp.oninput = e => {
      homeGfQuery = e.target.value;
      if (!homeGfQuery) updateNbGiftResults();
      else debouncedNbGfSearch();
    };
  }
  const nbGfSel = document.getElementById("nbGfNeighborSel");
  if (nbGfSel) {
    nbGfSel.onchange = e => {
      homeGfNeighbor = e.target.value;
      updateNbGiftResults();
    };
  }
  const nbGfRes = document.getElementById("nbGfResults");
  if (nbGfRes) bindGiftFinderClicks(nbGfRes);

  const updateNeighborsList = () => {
    const listEl = document.getElementById("neighborsList");
    if (!listEl) return;
    listEl.innerHTML = renderNeighborsListHtml();
    bindNeighborEvents();
  };
  const debouncedNbSearch = debounce(updateNeighborsList, 100);
  document.getElementById("neighborSearch").oninput = e => {
    neighborQuery = e.target.value;
    if (!neighborQuery) updateNeighborsList();
    else debouncedNbSearch();
  };
  const nbFaqBtn = document.getElementById("neighborsFaqBtn");
  if (nbFaqBtn && typeof window.openSectionFaqModal === "function") {
    nbFaqBtn.onclick = () => window.openSectionFaqModal(
      language === "en" ? "Neighbors & Gifts FAQ" : "Частые вопросы о соседях",
      NEIGHBORS_FAQ
    );
  }
  bindNeighborEvents();
}

/* ----------------------------------------------------------
   Dedicated Keepsake Gifts & Archiboo Page
---------------------------------------------------------- */
var giftsOriginFilter = "all";
let giftsQuery = "";
let giftsStatus = "all";
let _neighborGiftGroupsCache = null;

function getNeighborGiftGroups() {
  if (_neighborGiftGroupsCache) return _neighborGiftGroupsCache;
  const nd = window.NEIGHBORS_DATA;
  const ks = window.KEEPSAKES_DATA;
  if (!nd || !nd.neighbors || !ks || !ks.neighbors) return [];

  const groups = [];
  for (const n of nd.neighbors) {
    const entry = ks.neighbors[n.id];
    if (!entry || !Array.isArray(entry.tiers) || !entry.tiers.length) continue;
    groups.push({
      neighbor: n,
      origin: getNeighborOrigin(n),
      archiboo: entry.archiboo,
      tiers: entry.tiers,
      totalCost: entry.tiers.reduce((sum, tr) => sum + tr.cost, 0)
    });
  }
  const orderRank = { snowfall: 0, hexia: 1, taffeh: 2, unreleased: 3 };
  groups.sort((a, b) => (orderRank[a.origin?.key] ?? 9) - (orderRank[b.origin?.key] ?? 9));
  _neighborGiftGroupsCache = groups;
  return groups;
}

function getNeighborGiftStats() {
  const groups = getNeighborGiftGroups();
  const wonder = window.KEEPSAKES_DATA?.wonderSnowfall || [];
  let done = 0, total = 0;
  let snowLeft = 0, snowTotal = 0, whiteLeft = 0, whiteTotal = 0;
  for (const g of groups) {
    for (const tr of g.tiers) {
      const ok = !!(state.owned && state.owned[`ks-${g.neighbor.id}-${tr.t}`]);
      total++;
      if (ok) done++;
      if (g.archiboo === "snowspring") {
        snowTotal += tr.cost;
        if (!ok) snowLeft += tr.cost;
      } else {
        whiteTotal += tr.cost;
        if (!ok) whiteLeft += tr.cost;
      }
    }
  }
  for (const w of wonder) {
    total++;
    if (state.owned && state.owned[`ks-wonder-${w.id}`]) done++;
  }
  return { done, total, snowLeft, snowTotal, whiteLeft, whiteTotal };
}

function renderKsRewardHtml(rw, label, isEn) {
  if (!rw) return "";
  const title = isEn ? rw.en : rw.ru;
  const clickable = rw.key && rw.cat;
  const inner = `
    <span class="ks-rw-ico">
      ${rw.img ? `<img src="${esc(resolveImg(rw.img))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}
    </span>
    <span class="ks-rw-text">
      ${label ? `<span class="ks-rw-lbl">${esc(label)}</span>` : ""}
      <span class="ks-rw-name">${esc(title)}</span>
    </span>
  `;
  if (clickable) {
    return `<button type="button" class="ks-rw is-link" data-ks-open-cat="${esc(rw.cat)}" data-ks-open-key="${esc(rw.key)}" title="${esc(title)}">${inner}</button>`;
  }
  return `<div class="ks-rw">${inner}</div>`;
}

function renderGiftsListHtml() {
  const groups = getNeighborGiftGroups();
  const ks = window.KEEPSAKES_DATA;
  const currencies = ks?.currencies || {};
  const isEn = language === "en";
  const q = giftsQuery.trim().toLowerCase();
  const cards = [];

  if (giftsOriginFilter === "all" || giftsOriginFilter === "snowfall") {
    const wonder = ks?.wonderSnowfall || [];
    const visWonder = wonder.filter(w => {
      const done = !!(state.owned && state.owned[`ks-wonder-${w.id}`]);
      if (giftsStatus === "todo" && done) return false;
      if (giftsStatus === "done" && !done) return false;
      if (!q) return true;
      return w.ru.toLowerCase().includes(q) || w.en.toLowerCase().includes(q) || "wonder".includes(q) || "чудес".includes(q);
    });
    if (visWonder.length) {
      const wDone = wonder.filter(w => !!(state.owned && state.owned[`ks-wonder-${w.id}`])).length;
      const wLeft = wonder.reduce((s, w) => s + (state.owned?.[`ks-wonder-${w.id}`] ? 0 : w.cost), 0);
      const mira = currencies.mirabell || {};
      cards.push(`
        <article class="set-card" data-gifts-wonder="1">
          <div class="set-head">
            <div class="gifts-nb-head">
              <img class="gifts-nb-ava is-curr" src="${esc(mira.img || "")}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">
              <div>
                <div class="set-title-row" style="gap:8px">
                  <span class="gifts-nb-link" style="cursor:default">${esc(t("Wonder Keepsakes"))}</span>
                  <span class="nb-orig-pill nb-orig-snowfall">${esc(t("Snowfall"))}</span>
                </div>
                <div class="set-meta">
                  <span class="ks-arch-inline"><img src="${esc(mira.img || "")}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">${esc(t("Archiboo left"))}: <b>${wLeft}</b> / ${wonder.length} ${esc(pickText(mira.ru, mira.en))}</span>
                </div>
              </div>
            </div>
            <div class="set-actions">
              <span class="species-count num${wDone === wonder.length ? " complete" : ""}">${wDone} / ${wonder.length}</span>
            </div>
          </div>
          <div class="ks-grid">
            ${visWonder.map(w => {
              const key = `ks-wonder-${w.id}`;
              const done = !!(state.owned && state.owned[key]);
              return `
                <div class="ks-tier${done ? " done" : ""}" data-ks-card="${esc(key)}" role="button" tabindex="0">
                  <div class="ks-tier-head">
                    <span class="ks-tier-badge">${esc(t("Chapter"))} ${w.ch}</span>
                    <span class="ks-cost-pill"><img src="${esc(mira.img || "")}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">×${w.cost}</span>
                    <label class="check-hit ks-check"><input type="checkbox" data-ks-key="${esc(key)}" ${done ? "checked" : ""}></label>
                  </div>
                  <div class="ks-tier-body">
                    ${renderKsRewardHtml(w, "", isEn)}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        </article>
      `);
    }
  }

  for (const g of groups) {
    if (giftsOriginFilter !== "all" && g.origin?.key !== giftsOriginFilter) continue;
    const n = g.neighbor;
    const curr = currencies[g.archiboo] || {};
    const nbMatches = !q || n.ru.toLowerCase().includes(q) || n.en.toLowerCase().includes(q);
    const visTiers = g.tiers.filter(tr => {
      const done = !!(state.owned && state.owned[`ks-${n.id}-${tr.t}`]);
      if (giftsStatus === "todo" && done) return false;
      if (giftsStatus === "done" && !done) return false;
      if (nbMatches) return true;
      const hay = [tr.free?.ru, tr.free?.en, tr.pass?.ru, tr.pass?.en].filter(Boolean).join(" ").toLowerCase();
      return hay.includes(q);
    });
    if (!visTiers.length) continue;

    const nbDone = g.tiers.filter(tr => !!(state.owned && state.owned[`ks-${n.id}-${tr.t}`])).length;
    const nbTotal = g.tiers.length;
    const nbLeftCost = g.tiers.reduce((s, tr) => s + (state.owned?.[`ks-${n.id}-${tr.t}`] ? 0 : tr.cost), 0);
    const ratio = nbTotal ? nbDone / nbTotal : 0;
    const origPill = g.origin
      ? `<span class="nb-orig-pill ${g.origin.cls}">${esc(isEn ? g.origin.en : g.origin.ru)}</span>`
      : "";
    const nbName = pickText(n.ru, n.en);
    const nick = ks?.nicknames?.[n.id] || "";

    cards.push(`
      <article class="set-card" id="gifts-nb-${esc(n.id)}" data-gifts-nb="${esc(n.id)}">
        <div class="set-head">
          <div class="gifts-nb-head">
            <img class="gifts-nb-ava" src="${esc(n.img)}" alt="${esc(nbName)}" loading="lazy">
            <div>
              <div class="set-title-row" style="gap:8px">
                <button type="button" class="gifts-nb-link" data-gifts-open-nb="${esc(n.id)}">${esc(nbName)}</button>
                ${origPill}
              </div>
              <div class="set-meta">
                <span>${esc(isEn ? n.ru : n.en)}${nick ? ` · «${esc(nick)}»` : ""}</span>
                <span class="ks-arch-inline"><img src="${esc(curr.img || "")}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">${esc(t("Archiboo left"))}: <b>${nbLeftCost}</b> / ${g.totalCost}</span>
              </div>
            </div>
          </div>
          <div class="set-actions">
            <div class="mini-bar"><i style="transform:scaleX(${ratio})"></i></div>
            <span class="species-count num${nbDone === nbTotal ? " complete" : ""}">${nbDone} / ${nbTotal}</span>
            <button type="button" class="btn btn-sm" data-gifts-toggle-nb="${esc(n.id)}">${esc(nbDone === nbTotal ? t("Clear") : t("Mark all"))}</button>
          </div>
        </div>
        <div class="ks-grid">
          ${visTiers.map(tr => {
            const key = `ks-${n.id}-${tr.t}`;
            const done = !!(state.owned && state.owned[key]);
            const hasBoth = tr.free && tr.pass;
            return `
              <div class="ks-tier${done ? " done" : ""}${tr.passOnly ? " is-pass-only" : ""}" data-ks-card="${esc(key)}" role="button" tabindex="0">
                <div class="ks-tier-head">
                  <span class="ks-tier-badge">${esc(t("Tier"))} ${tr.t}</span>
                  <span class="ks-cost-pill">
                    <img src="${esc(curr.img || "")}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">
                    ×${tr.cost}
                    ${tr.again ? `<small>(${esc(t("Repurchase"))} ×${tr.again})</small>` : ""}
                  </span>
                  <label class="check-hit ks-check"><input type="checkbox" data-ks-key="${esc(key)}" ${done ? "checked" : ""}></label>
                </div>
                <div class="ks-tier-body${hasBoth ? " has-both" : ""}">
                  ${tr.free ? renderKsRewardHtml(tr.free, hasBoth ? t("Free") : "", isEn) : ""}
                  ${tr.pass ? renderKsRewardHtml(tr.pass, t("Pass"), isEn) : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      </article>
    `);
  }

  return cards.join("") || `<div class="card"><div class="empty" style="border:0;padding:20px 0">${esc(t("No matching entries"))}</div></div>`;
}

function updateGiftsProgressUi() {
  const st = getNeighborGiftStats();
  const ratio = st.total ? st.done / st.total : 0;
  const txt = document.getElementById("giftsProgText");
  const bar = document.getElementById("giftsProgBar");
  const pct = document.getElementById("giftsProgPct");
  if (txt) txt.textContent = `${st.done} / ${st.total}`;
  if (bar) bar.style.transform = `scaleX(${ratio})`;
  if (pct) pct.textContent = `${Math.round(ratio * 100)}%`;
  const sl = document.getElementById("ksSnowLeft"); if (sl) sl.textContent = String(st.snowLeft);
  const wl = document.getElementById("ksWhiteLeft"); if (wl) wl.textContent = String(st.whiteLeft);
  renderStats();
  renderTabs();
}

function bindGiftsEvents() {
  const listEl = document.getElementById("giftsList");
  if (!listEl) return;

  const rerender = () => {
    updateGiftsProgressUi();
    listEl.innerHTML = renderGiftsListHtml();
    bindGiftsEvents();
  };

  listEl.querySelectorAll("[data-ks-key]").forEach(inp => {
    inp.onclick = e => e.stopPropagation();
    inp.onchange = () => {
      const key = inp.dataset.ksKey;
      if (inp.checked) state.owned[key] = true;
      else delete state.owned[key];
      save();
      rerender();
    };
  });

  listEl.querySelectorAll("[data-ks-card]").forEach(card => {
    card.onclick = e => {
      if (e.target.closest("label, input, button")) return;
      const key = card.dataset.ksCard;
      const next = !state.owned[key];
      if (next) state.owned[key] = true;
      else delete state.owned[key];
      save();
      rerender();
    };
    card.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        card.click();
      }
    };
  });

  listEl.querySelectorAll("[data-ks-open-key]").forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const cat = btn.dataset.ksOpenCat;
      const key = btn.dataset.ksOpenKey;
      const loc = findOmnidexItemLoc(key);
      openItemModal(loc ? loc.catId : cat, loc ? loc.setId : "", key);
    };
  });

  listEl.querySelectorAll("[data-gifts-toggle-nb]").forEach(btn => {
    btn.onclick = () => {
      const g = getNeighborGiftGroups().find(x => x.neighbor.id === btn.dataset.giftsToggleNb);
      if (!g) return;
      const allDone = g.tiers.every(tr => !!(state.owned && state.owned[`ks-${g.neighbor.id}-${tr.t}`]));
      g.tiers.forEach(tr => {
        const k = `ks-${g.neighbor.id}-${tr.t}`;
        if (allDone) delete state.owned[k];
        else state.owned[k] = true;
      });
      save();
      rerender();
    };
  });

  listEl.querySelectorAll("[data-gifts-open-nb]").forEach(btn => {
    btn.onclick = () => {
      activeNeighborId = btn.dataset.giftsOpenNb;
      switchActiveTab("neighbors");
    };
  });
}

function renderGiftsView() {
  const groups = getNeighborGiftGroups();
  const st = getNeighborGiftStats();
  const currencies = window.KEEPSAKES_DATA?.currencies || {};
  const snowCurr = currencies.snowspring || {};
  const whiteCurr = currencies.white || {};
  const ratio = st.total ? st.done / st.total : 0;
  const origCounts = { all: groups.length, snowfall: 0, hexia: 0, taffeh: 0 };
  for (const g of groups) {
    if (g.origin && origCounts[g.origin.key] !== undefined) origCounts[g.origin.key]++;
  }

  document.getElementById("content").innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div class="section-head">
        <div class="cat-header">
          <div class="cat-icon-box"${catIconBoxStyle("gifts")}>${renderCatIcon("gifts")}</div>
          <div>
            <h2>${esc(t("Keepsakes"))}</h2>
            <p>${esc(t("Furniture and souvenirs gifted by neighbors"))}</p>
          </div>
        </div>
      </div>
      <div class="cat-view-prog-row">
        <b class="num" id="giftsProgText">${st.done} / ${st.total}</b>
        <div class="cat-view-progress" aria-hidden="true"><i id="giftsProgBar" style="transform:scaleX(${ratio})"></i></div>
        <span class="num" id="giftsProgPct">${st.total ? Math.round(ratio * 100) : 0}%</span>
      </div>
      <div class="ks-summary-row">
        <div class="ks-arch-pill">
          <img src="${esc(snowCurr.img || "")}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">
          <span>${esc(pickText(snowCurr.ru, snowCurr.en))}: <b id="ksSnowLeft">${st.snowLeft}</b> / ${st.snowTotal}</span>
        </div>
        <div class="ks-arch-pill">
          <img src="${esc(whiteCurr.img || "")}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">
          <span>${esc(pickText(whiteCurr.ru, whiteCurr.en))}: <b id="ksWhiteLeft">${st.whiteLeft}</b> / ${st.whiteTotal}</span>
        </div>
      </div>
      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input id="giftsSearch" class="input" type="search" value="${esc(giftsQuery)}" placeholder="${esc(t("Search gift or neighbor"))}">
        </div>
        <div class="home-pills" role="tablist" aria-label="Status filter">
          <button type="button" class="home-pill${giftsStatus === "all" ? " active" : ""}" data-gifts-status="all">${esc(t("All"))}</button>
          <button type="button" class="home-pill${giftsStatus === "todo" ? " active" : ""}" data-gifts-status="todo">${esc(t("Remaining"))}</button>
          <button type="button" class="home-pill${giftsStatus === "done" ? " active" : ""}" data-gifts-status="done">${esc(t("Collected"))}</button>
        </div>
      </div>
      <div class="nb-origin-bar">
        <div class="home-pills" role="tablist" aria-label="Origin filter">
          <button type="button" class="home-pill${giftsOriginFilter === "all" ? " active" : ""}" data-gifts-origin="all">${esc(t("All"))}<span class="cnt">${origCounts.all}</span></button>
          <button type="button" class="home-pill${giftsOriginFilter === "snowfall" ? " active" : ""}" data-gifts-origin="snowfall">${esc(t("Snowfall"))}<span class="cnt">${origCounts.snowfall}</span></button>
          <button type="button" class="home-pill${giftsOriginFilter === "hexia" ? " active" : ""}" data-gifts-origin="hexia">${esc(t("Hexia"))}<span class="cnt">${origCounts.hexia}</span></button>
          <button type="button" class="home-pill${giftsOriginFilter === "taffeh" ? " active" : ""}" data-gifts-origin="taffeh">${esc(t("Taffeh"))}<span class="cnt">${origCounts.taffeh}</span></button>
        </div>
      </div>
    </div>

    <div id="giftsList">${renderGiftsListHtml()}</div>
  `;

  const refreshGiftsList = () => {
    const el = document.getElementById("giftsList");
    if (!el) return;
    el.innerHTML = renderGiftsListHtml();
    bindGiftsEvents();
  };
  const debouncedSearch = debounce(refreshGiftsList, 100);
  document.getElementById("giftsSearch").oninput = e => {
    giftsQuery = e.target.value;
    if (!giftsQuery) refreshGiftsList();
    else debouncedSearch();
  };
  document.querySelectorAll("[data-gifts-status]").forEach(btn => {
    btn.onclick = () => {
      giftsStatus = btn.dataset.giftsStatus;
      document.querySelectorAll("[data-gifts-status]").forEach(b => b.classList.toggle("active", b.dataset.giftsStatus === giftsStatus));
      refreshGiftsList();
    };
  });
  document.querySelectorAll("[data-gifts-origin]").forEach(btn => {
    btn.onclick = () => {
      giftsOriginFilter = btn.dataset.giftsOrigin;
      document.querySelectorAll("[data-gifts-origin]").forEach(b => b.classList.toggle("active", b.dataset.giftsOrigin === giftsOriginFilter));
      refreshGiftsList();
    };
  });
  bindGiftsEvents();
}
