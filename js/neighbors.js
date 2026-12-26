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
const NB_HOME_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>`;

function toggleResidentNeighbor(id) {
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
  const lovedId = getDefaultFavNeighborId();
  const starSet = new Set(state.favNeighbors || []);
  const resCnt = data.neighbors.filter(n => !!res[n.id]).length;
  return `
    <div class="nb-quick-picker" id="nbQuickPicker">
      <div class="nb-qp-head">
        <span>${esc(t("nbQuickPickTitle"))}</span>
        <b>${resCnt} / ${data.neighbors.length}</b>
      </div>
      <div class="nb-qp-row">
        ${data.neighbors.map(n => {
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
  if (!data) return `<div class="card"><div class="empty">${esc(t("nothingFound"))}</div></div>`;
  const isEn = language === "en";
  const q = neighborQuery.trim().toLowerCase();
  const res = state.residents || {};
  const lovedId = getDefaultFavNeighborId();
  const starArr = state.favNeighbors || [];
  const starSet = new Set(starArr);

  const filtered = data.neighbors.filter(n => {
    if (neighborFilter === "residents" && !res[n.id]) return false;
    if (neighborFilter === "favorites" && !starSet.has(n.id)) return false;
    if (!q) return true;
    if (n.ru.toLowerCase().includes(q) || n.en.toLowerCase().includes(q)) return true;
    if (n.loved.some(g => g.ru.toLowerCase().includes(q) || g.en.toLowerCase().includes(q))) return true;
    if (n.likedRu.some(x => x.toLowerCase().includes(q)) || n.likedEn.some(x => x.toLowerCase().includes(q))) return true;
    return false;
  });

  if (!filtered.length) return `<div class="card"><div class="empty" style="border:0;padding:20px 0">${esc(t("nothingFound"))}</div></div>`;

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
    return 0;
  });

  return `<div class="neighbor-grid">${filtered.map(n => {
    const isLoved = n.id === lovedId;
    const isStar = starSet.has(n.id);
    const isRes = !!res[n.id];
    const name = isEn ? n.en : n.ru;
    const altName = isEn ? n.ru : n.en;
    const [bm, bd] = (n.bday || "").split("-");
    const bdayFmt = (bm && bd) ? (isEn ? `${bm}/${bd}` : `${bd}.${bm}`) : "";
    const lv = state.neighbors?.[n.id] || 0;
    const specialHelps = (n.helps || []).filter(h => h.own && h.lv > 0 && h.titleRu);
    const specialHtml = specialHelps.length
      ? `<div class="nb-special-pills">${specialHelps.map(h => `<span class="tag${lv >= h.lv ? " tag-accent" : " tag-rare"}">${esc(t("levelShort"))} ${h.lv} · ${esc(isEn ? h.titleEn : h.titleRu)}</span>`).join("")}</div>`
      : "";
    const lovedThumbs = n.loved.map(g => {
      const gName = isEn ? g.en : g.ru;
      return g.img ? `<img class="nb-loved-thumb" src="${esc(resolveImg(g.img))}" alt="${esc(gName)}" title="${esc(gName)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
    }).join("");

    return `
      <article class="neighbor-card is-clickable${isLoved ? " is-fav" : ""}${isStar ? " is-star" : ""}${isRes ? " is-res" : ""}" data-nb-card="${esc(n.id)}" data-open-nb="${esc(n.id)}" role="button" tabindex="0">
        <div class="neighbor-head">
          <img class="neighbor-avatar" src="${esc(n.img)}" alt="${esc(name)}" loading="lazy">
          <div class="neighbor-title">
            <h3 class="neighbor-name">${esc(name)}</h3>
            <div class="neighbor-meta">${esc(altName)}${bdayFmt ? ` · ${isEn ? "Birthday" : "ДР"}: ${bdayFmt}` : ""}</div>
          </div>
          <button type="button" class="nb-res-btn${isRes ? " active" : ""}" data-res-nb="${esc(n.id)}" onclick="event.stopPropagation()" title="${esc(t("nbToggleRes"))}" aria-label="${esc(t("nbToggleRes"))}" aria-pressed="${isRes}">${NB_HOME_SVG}</button>
          <button type="button" class="nb-star-btn${isStar ? " active" : ""}" data-star-nb="${esc(n.id)}" onclick="event.stopPropagation()" title="${esc(t("nbToggleFav"))}" aria-label="${esc(t("nbToggleFav"))}" aria-pressed="${isStar}">★</button>
          <button type="button" class="nb-fav-btn${isLoved ? " active" : ""}" data-loved-nb="${esc(n.id)}" onclick="event.stopPropagation()" title="${esc(t("nbToggleLoved"))}" aria-label="${esc(t("nbToggleLoved"))}" aria-pressed="${isLoved}">♥</button>
          <div class="trust-ctrl" onclick="event.stopPropagation()" aria-label="${esc(t("trustLevel"))}">
            <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="-1" aria-label="-">−</button>
            <span class="trust-val${lv >= 8 ? " max" : ""}" data-trust-val="${esc(n.id)}">${lv}/8</span>
            <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="1" aria-label="+">+</button>
          </div>
        </div>
        ${specialHtml}
        <div class="nb-loved-thumbs">${lovedThumbs}</div>
        <div class="nb-card-foot">
          <span>${esc(isEn ? (n.jobEn || n.galaxyEn || "") : (n.jobRu || n.galaxyRu || ""))}</span>
          <span>${esc(t("nbOpenProfile"))}</span>
        </div>
      </article>
    `;
  }).join("")}</div>`;
}

function renderNeighborDetailView(nbId) {
  const data = window.NEIGHBORS_DATA;
  const idx = data ? data.neighbors.findIndex(x => x.id === nbId) : -1;
  if (idx < 0) { activeNeighborId = ""; return renderNeighborsView(); }
  const n = data.neighbors[idx];
  const prevNb = data.neighbors[(idx - 1 + data.neighbors.length) % data.neighbors.length];
  const nextNb = data.neighbors[(idx + 1) % data.neighbors.length];
  const isEn = language === "en";
  const name = isEn ? n.en : n.ru;
  const altName = isEn ? n.ru : n.en;
  const [bm, bd] = (n.bday || "").split("-");
  const bdayFmt = (bm && bd) ? (isEn ? `${bm}/${bd}` : `${bd}.${bm}`) : "";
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
        ${r.own ? `<span class="tag tag-rare" style="margin-right:6px">${esc(t("nbSpecial"))}</span>` : ""}
        <b>${esc(isEn ? r.titleEn : r.titleRu)}</b>${(isEn ? r.descEn : r.descRu) ? ` — ${esc(isEn ? r.descEn : r.descRu)}` : ""}
      </div>
    `).join("");
    const quest = isEn ? b.questEn : b.questRu;
    return `
      <div class="nb-lv-card${unlocked ? " unlocked" : ""}${hasOwn ? " special" : ""}" data-nb-lv-row="${b.lv}">
        <div>
          <div class="nb-lv-num">${esc(t("levelShort"))} ${b.lv}</div>
          <div class="nb-lv-rank">${esc(isEn ? b.rankEn : b.rankRu)}</div>
        </div>
        <div class="nb-lv-rewards">
          ${rws}
          ${quest ? `<div class="nb-rw-quest">${esc(t("nbBeforeLv", { n: b.lv + 1 }))}: ${esc(quest)}</div>` : ""}
        </div>
      </div>
    `;
  }).join("");

  const trData = n.travel || {};
  const skillsHtml = (trData.skills || []).map(sk => `<span class="nb-tag-good">${sk.pro ? "★ " : ""}${esc(isEn ? sk.en : sk.ru)}</span>`).join("");
  const weakHtml = (isEn ? (trData.weakEn || []) : (trData.weakRu || [])).map(x => `<span class="nb-tag-bad">${esc(x)}</span>`).join("");
  const meetTxt = isEn ? (trData.meetEn || "") : (trData.meetRu || "");

  const cleanHelps = (n.helps || []).filter(h => h.lv > 0 && (h.titleRu || h.titleEn));
  const helpsHtml = cleanHelps.map(h => `
    <div class="nb-help-row${lv >= h.lv ? " unlocked" : ""}" data-nb-help-lv="${h.lv}">
      <span class="tag${lv >= h.lv ? " tag-accent" : ""}" style="flex-shrink:0">${esc(t("levelShort"))} ${h.lv}</span>
      <span><b>${esc(isEn ? h.titleEn : h.titleRu)}</b>${!h.own ? ` <small class="tag">${esc(t("nbUniversal"))}</small>` : ""} — ${esc(isEn ? h.descEn : h.descRu)}</span>
    </div>
  `).join("");

  document.getElementById("content").innerHTML = `
    <div class="nb-detail-nav">
      <button type="button" class="btn" id="nbBackBtn">${esc(t("nbBack"))}</button>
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
            ${bdayFmt ? `<span class="nb-fact-pill"><small>${esc(t("nbBday"))}:</small> <b>${bdayFmt}</b></span>` : ""}
            ${galaxy ? `<span class="nb-fact-pill"><small>${esc(t("nbGalaxy"))}:</small> <b>${esc(galaxy)}</b></span>` : ""}
            ${job ? `<span class="nb-fact-pill"><small>${esc(t("nbJob"))}:</small> <b>${esc(job)}</b></span>` : ""}
          </div>
        </div>
        <button type="button" class="nb-res-btn${state.residents?.[n.id] ? " active" : ""}" data-res-nb="${esc(n.id)}" title="${esc(t("nbToggleRes"))}" aria-label="${esc(t("nbToggleRes"))}" aria-pressed="${!!state.residents?.[n.id]}">${NB_HOME_SVG}</button>
        <button type="button" class="nb-star-btn${(state.favNeighbors || []).includes(n.id) ? " active" : ""}" data-star-nb="${esc(n.id)}" title="${esc(t("nbToggleFav"))}" aria-label="${esc(t("nbToggleFav"))}" aria-pressed="${(state.favNeighbors || []).includes(n.id)}">★</button>
        <button type="button" class="nb-fav-btn${getDefaultFavNeighborId() === n.id ? " active" : ""}" data-loved-nb="${esc(n.id)}" title="${esc(t("nbToggleLoved"))}" aria-label="${esc(t("nbToggleLoved"))}" aria-pressed="${getDefaultFavNeighborId() === n.id}">♥</button>
        <div class="trust-ctrl" aria-label="${esc(t("trustLevel"))}">
          <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="-1" aria-label="-">−</button>
          <span class="trust-val${lv >= 8 ? " max" : ""}" data-trust-val="${esc(n.id)}">${lv}/8</span>
          <button type="button" class="trust-btn" data-trust-id="${esc(n.id)}" data-trust-delta="1" aria-label="+">+</button>
        </div>
      </div>
      <div class="cat-view-progress" style="margin:14px 0 0" aria-hidden="true"><i id="nbDetailBar" style="transform:scaleX(${ratio})"></i></div>
      ${quote ? `<blockquote class="nb-quote">${esc(quote)}</blockquote>` : ""}
    </div>

    <div class="card" style="margin-top:14px">
      <h3 style="margin:0 0 12px;font-size:15px;font-weight:500">${esc(t("lovedLabel"))} &amp; ${esc(t("likedLabel"))}</h3>
      <div style="margin-bottom:12px"><div class="nb-sec-lbl">${esc(t("lovedLabel"))}</div><div class="nb-gifts">${lovedHtml}</div></div>
      ${likedHtml ? `<div style="margin-bottom:12px"><div class="nb-sec-lbl">${esc(t("likedLabel"))}</div><div class="nb-gifts">${likedHtml}</div></div>` : ""}
      ${(disItemsHtml || disTagsHtml) ? `<div><div class="nb-sec-lbl">${esc(t("dislikedLabel"))}</div><div class="nb-gifts">${disItemsHtml}${disTagsHtml}</div></div>` : ""}
    </div>

    ${(helpsHtml || skillsHtml || weakHtml || meetTxt) ? `
    <div class="card" style="margin-top:14px">
      ${helpsHtml ? `<h3 style="margin:0 0 10px;font-size:15px;font-weight:500">${esc(t("helpsLabel"))}</h3><div class="nb-helps" style="border-top:0;padding-top:0;margin-bottom:14px">${helpsHtml}</div>` : ""}
      ${(skillsHtml || weakHtml || meetTxt) ? `
        <h3 style="margin:0 0 10px;font-size:15px;font-weight:500">${esc(t("nbTravelTitle"))}</h3>
        ${skillsHtml ? `<div style="margin-bottom:8px"><div class="nb-sec-lbl">${esc(t("nbStrongAt"))}</div><div class="nb-gifts">${skillsHtml}</div></div>` : ""}
        ${weakHtml ? `<div style="margin-bottom:8px"><div class="nb-sec-lbl">${esc(t("nbWeakAt"))}</div><div class="nb-gifts">${weakHtml}</div></div>` : ""}
        ${meetTxt ? `<div class="nb-facts-row" style="margin-top:6px"><span class="nb-fact-pill">${esc(meetTxt)}</span></div>` : ""}
      ` : ""}
    </div>` : ""}

    ${bondHtml ? `
    <div class="card" style="margin-top:14px">
      <h3 style="margin:0 0 12px;font-size:15px;font-weight:500">${esc(t("nbBondTitle"))}</h3>
      <div class="nb-ladder-list">${bondHtml}</div>
    </div>` : ""}
  `;

  document.getElementById("nbBackBtn").onclick = () => {
    if (_appHistoryDepth > 0) { history.back(); return; }
    activeNeighborId = "";
    renderNeighborsView();
  };
  document.getElementById("nbPrevBtn").onclick = () => {
    tabHistory.push({ tab: "neighbors", neighborId: activeNeighborId });
    if (tabHistory.length > 25) tabHistory.shift();
    activeNeighborId = prevNb.id;
    pushAppHistory("neighbors", activeNeighborId);
    renderNeighborDetailView(prevNb.id);
    updatePhoneNavButtons();
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  document.getElementById("nbNextBtn").onclick = () => {
    tabHistory.push({ tab: "neighbors", neighborId: activeNeighborId });
    if (tabHistory.length > 25) tabHistory.shift();
    activeNeighborId = nextNb.id;
    pushAppHistory("neighbors", activeNeighborId);
    renderNeighborDetailView(nextNb.id);
    updatePhoneNavButtons();
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  bindNeighborEvents();
}

function bindNeighborEvents() {
  document.querySelectorAll("[data-open-nb]").forEach(card => {
    card.onclick = () => {
      tabHistory.push({ tab: "neighbors", neighborId: activeNeighborId });
      if (tabHistory.length > 25) tabHistory.shift();
      activeNeighborId = card.dataset.openNb;
      pushAppHistory("neighbors", activeNeighborId);
      renderNeighborDetailView(activeNeighborId);
      updatePhoneNavButtons();
      window.scrollTo({ top: 0, behavior: "instant" });
    };
    card.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") {
        if (e.target.tagName === "BUTTON") return;
        e.preventDefault();
        tabHistory.push({ tab: "neighbors", neighborId: activeNeighborId });
        if (tabHistory.length > 25) tabHistory.shift();
        activeNeighborId = card.dataset.openNb;
        pushAppHistory("neighbors", activeNeighborId);
        renderNeighborDetailView(activeNeighborId);
        updatePhoneNavButtons();
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    };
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
      saveCardPrefs({ favNeighbor: btn.dataset.lovedNb });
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

function renderNeighborsView() {
  const data = window.NEIGHBORS_DATA;
  if (!data) {
    document.getElementById("content").innerHTML = `<div class="card"><div class="empty">${esc(t("nothingFound"))}</div></div>`;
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
  const nearest = getNearestBirthday();
  const bdayBanner = nearest ? `
    <div class="bday-banner">
      <img src="${esc(nearest.person.img)}" alt="">
      <span>${esc(nearest.days === 0 ? t("todayBirthday") : t("nextBirthday"))}: <b>${esc(isEn ? nearest.person.en : nearest.person.ru)}</b></span>
      <small>${isEn ? `${nearest.m}/${nearest.d}` : `${nearest.d}.${nearest.m}`}${nearest.days > 0 ? ` · ${nearest.days}d` : ""}</small>
    </div>
  ` : "";

  const npcsHtml = data.npcs.map(np => `
    <div class="npc-card">
      <img src="${esc(np.img)}" alt="" loading="lazy">
      <div>
        <div class="npc-name">${esc(isEn ? np.en : np.ru)}</div>
        <div class="npc-role">${esc(isEn ? np.roleEn : np.roleRu)}</div>
        ${np.bday ? `<div class="npc-bday">${isEn ? np.bday.replace("-", "/") : np.bday.split("-").reverse().join(".")}</div>` : ""}
      </div>
    </div>
  `).join("");

  document.getElementById("content").innerHTML = `
    <div class="card">
      <div class="section-head">
        <div class="cat-header">
          <div class="cat-icon-box">${renderCatIcon("neighbors")}</div>
          <div>
            <h2>${esc(t("neighborsTitle"))}</h2>
            <p>${esc(t("neighborsSub"))}</p>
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
          <input id="neighborSearch" class="input" type="search" value="${esc(neighborQuery)}" placeholder="${esc(t("neighborsSearch"))}">
        </div>
        <div class="home-pills" role="tablist" aria-label="Neighbor filter">
          <button type="button" class="home-pill${neighborFilter === "all" ? " active" : ""}" data-nb-filter="all">${esc(t("nbFilterAll"))}<span class="cnt">${data.neighbors.length}</span></button>
          <button type="button" class="home-pill${neighborFilter === "residents" ? " active" : ""}" data-nb-filter="residents">${esc(t("nbFilterRes"))}<span class="cnt" id="nbCntRes">${data.neighbors.filter(n => !!state.residents?.[n.id]).length}</span></button>
          <button type="button" class="home-pill${neighborFilter === "favorites" ? " active" : ""}" data-nb-filter="favorites">${esc(t("nbFilterFav"))}<span class="cnt" id="nbCntFav">${(state.favNeighbors || []).length}</span></button>
        </div>
      </div>
      ${bdayBanner}
      ${renderNeighborsQuickPickerHtml()}
    </div>

    <section class="card nb-gf-card" id="nbGiftFinderCard">${renderNeighborsGiftFinderHtml()}</section>

    <div id="neighborsList">${renderNeighborsListHtml()}</div>

    <div class="card" style="margin-top:16px">
      <h3 style="margin:0 0 12px;font-size:15px;font-weight:500">${esc(t("npcsTitle"))}</h3>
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
  bindNeighborEvents();
}
