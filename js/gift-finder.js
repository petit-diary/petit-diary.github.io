// Catalog-wide gift finder used by the Neighbors screen.

let homeGfNeighbor = "";
let homeGfQuery = "";

function bindGiftFinderClicks(container) {
  container.querySelectorAll("[data-gf-cat][data-gf-key]").forEach(btn => {
    btn.onclick = () => openItemModal(btn.dataset.gfCat, "", btn.dataset.gfKey);
  });
  container.querySelectorAll("[data-gf-nb]").forEach(btn => {
    btn.onclick = () => { activeNeighborId = btn.dataset.gfNb; switchActiveTab("neighbors"); };
  });
}

let _itemCatIndexCache = null;
function getItemCatIndex() {
  if (_itemCatIndexCache) return _itemCatIndexCache;
  const map = new Map();
  if (window.OMNIDEX_DATA) {
    for (const [catId, sets] of Object.entries(window.OMNIDEX_DATA)) {
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        for (const it of s.items) {
          if (!map.has(it[0])) map.set(it[0], { catId, setId: s.id, item: it });
        }
      }
    }
  }
  _itemCatIndexCache = map;
  return map;
}

let _allGiftCatalogCache = null;
const GIFT_CAT_ORDER = ["cooking", "furniture", "clothing", "creatures", "plants", "other"];
function getGiftCatLabel(catId) {
  const c = categories.find(x => x.id === catId);
  return c ? tr(c.name) : catId;
}
function getAllGiftCatalog() {
  if (_allGiftCatalogCache) return _allGiftCatalogCache;
  const list = [];
  const seen = new Set();
  if (window.OMNIDEX_DATA) {
    for (const catId of GIFT_CAT_ORDER) {
      const sets = window.OMNIDEX_DATA[catId];
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        for (const it of s.items) {
          if (seen.has(it[0])) continue;
          seen.add(it[0]);
          const ru = it[1] || "";
          const en = it[2] || ru;
          list.push({
            catId,
            setObj: s,
            key: it[0],
            ru,
            en,
            img: it[3] || "",
            ruLow: ru.toLowerCase(),
            enLow: en.toLowerCase()
          });
        }
      }
    }
  }
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  for (const n of nbs) {
    for (const lv of ["loved", "liked"]) {
      for (const g of (n[lv] || [])) {
        const key = g.key || `nb-${(g.en || g.ru || "").toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const ru = g.ru || g.en || "";
        const en = g.en || ru;
        list.push({
          catId: g.cat || "other",
          setObj: null,
          key: g.key || "",
          ru,
          en,
          img: g.img || "",
          ruLow: ru.toLowerCase(),
          enLow: en.toLowerCase()
        });
      }
    }
  }
  _allGiftCatalogCache = list;
  return list;
}

function renderNeighborsGiftResultsHtml() {
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  const isEn = language === "en";
  const q = homeGfQuery.trim().toLowerCase();
  const selNb = homeGfNeighbor ? nbs.find(n => n.id === homeGfNeighbor) : null;

  if (!q && !selNb) {
    return `<p class="nb-gf-hint">${esc(isEn ? "Type any item (dish, furniture, clothing, fish…) to see who loves or likes it." : "Введите любой предмет (блюдо, мебель, одежда, рыба…), чтобы узнать, кто его любит или кому он нравится.")}</p>`;
  }

  if (!q && selNb) {
    const idxMap = getItemCatIndex();
    const tagStripHtml = `<div class="gf-tag-strip" style="margin-top:10px">
      ${((isEn ? selNb.likedEn : selNb.likedRu) || []).length ? `<span class="gf-tag-lbl">${esc(t("gfLikesTags"))}</span>${((isEn ? selNb.likedEn : selNb.likedRu) || []).map(tg => `<span class="gf-tag-pill">${esc(tg)}</span>`).join("")}` : ""}
      ${((isEn ? selNb.disTagsEn : selNb.disTagsRu) || []).length ? `<span class="gf-tag-lbl" style="margin-left:6px">${esc(t("gfDislikesTags"))}</span>${((isEn ? selNb.disTagsEn : selNb.disTagsRu) || []).map(tg => `<span class="gf-tag-pill bad">${esc(tg)}</span>`).join("")}` : ""}
    </div>`;
    const rows = [];
    for (const lv of ["loved", "liked"]) {
      for (const g of (selNb[lv] || [])) {
        rows.push({ lv, g, found: g.key ? idxMap.get(g.key) : null });
      }
    }
    const cardsHtml = rows.length
      ? `<div class="gf-grid">${rows.map(r => {
          const gName = isEn ? r.g.en : r.g.ru;
          const owned = r.g.key && !!state.owned[`col-${r.g.key}`];
          const attrs = r.found ? `data-gf-cat="${esc(r.found.catId)}" data-gf-key="${esc(r.g.key)}"` : `data-gf-nb="${esc(selNb.id)}"`;
          return `<button type="button" class="gf-card" ${attrs}>
            <img class="gf-ico" src="${esc(resolveImg(r.g.img || ""))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
            <div class="gf-body">
              <div class="gf-name">${esc(gName)}${owned ? " ✓" : ""}</div>
              <div class="gf-sub">
                <span class="${r.lv === "loved" ? "gf-heart" : ""}">${esc(r.lv === "loved" ? "♥ " + t("gfLoved") : "★ " + t("gfLiked"))}</span>
              </div>
            </div>
          </button>`;
        }).join("")}</div>`
      : `<p class="nb-gf-hint">${esc(t("gfEmpty"))}</p>`;
    return tagStripHtml + cardsHtml;
  }

  // Search full catalog by item name
  const catalog = getAllGiftCatalog();
  const scored = [];
  for (let i = 0; i < catalog.length; i++) {
    const it = catalog[i];
    const rPos = it.ruLow.indexOf(q);
    const ePos = it.enLow.indexOf(q);
    if (rPos < 0 && ePos < 0) continue;
    let rank = 2;
    if (it.ruLow === q || it.enLow === q) rank = 0;
    else if (rPos === 0 || ePos === 0) rank = 1;
    scored.push({ it, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || (isEn ? a.it.en : a.it.ru).localeCompare(isEn ? b.it.en : b.it.ru, isEn ? "en" : "ru"));
  const hits = scored.slice(0, 16);
  if (!hits.length) {
    return `<p class="nb-gf-hint">${esc(isEn ? "No matching items found in catalog." : "Предмет не найден в каталоге.")}</p>`;
  }

  const renderNbChip = (r) => {
    const cls = r.lv === "loved" ? "loved" : (r.lv === "disliked" ? "disliked" : "liked");
    const reason = r.tag ? `<span class="rel-reason">· ${esc(r.tag)}</span>` : "";
    return `<button type="button" class="rel-chip ${cls}" data-gf-nb="${esc(r.n.id)}"><img src="${esc(r.n.img)}" alt="" loading="lazy"><span>${esc(isEn ? r.n.en : r.n.ru)}</span>${reason}</button>`;
  };

  return `<div class="gf-item-list">${hits.map(({ it }) => {
    let matches = getNeighborGiftMatches(it.catId, it.key, it.ru, it.en, it.setObj);
    if (selNb) matches = matches.filter(m => m.n.id === selNb.id);
    const loved = matches.filter(m => m.lv === "loved");
    const liked = matches.filter(m => m.lv === "liked");
    const bad = matches.filter(m => m.lv === "disliked");
    const itemName = isEn ? it.en : it.ru;
    const owned = it.key && !!state.owned[`col-${it.key}`];
    const hasPositive = loved.length > 0 || liked.length > 0;
    const nobodyTxt = selNb
      ? (isEn ? "Not liked by this neighbor" : "Этому соседу не нравится")
      : (isEn ? "Nobody likes this item" : "Никому не нравится");
    const openAttrs = it.key ? `data-gf-cat="${esc(it.catId)}" data-gf-key="${esc(it.key)}"` : "";
    return `
      <div class="gf-item-card">
        <button type="button" class="gf-item-top" ${openAttrs}>
          <img class="gf-ico" src="${esc(resolveImg(it.img || ""))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
          <div class="gf-body">
            <div class="gf-name">${esc(itemName)}${owned ? " ✓" : ""}</div>
            <div class="gf-item-cat">${esc(getGiftCatLabel(it.catId))}</div>
          </div>
        </button>
        <div class="gf-item-reacts">
          ${loved.length ? `<div class="gf-react-row"><span class="gf-react-lbl is-love">♥ ${esc(t("relLovedTitle"))}:</span>${loved.map(renderNbChip).join("")}</div>` : ""}
          ${liked.length ? `<div class="gf-react-row"><span class="gf-react-lbl is-like">★ ${esc(t("relLikedTitle"))}:</span>${liked.map(renderNbChip).join("")}</div>` : ""}
          ${!hasPositive ? `<span class="gf-nobody-pill">${esc(nobodyTxt)}</span>` : ""}
          ${bad.length ? `<div class="gf-react-row"><span class="gf-react-lbl is-bad">✕ ${esc(t("relDislikedTitle"))}:</span>${bad.map(renderNbChip).join("")}</div>` : ""}
        </div>
      </div>
    `;
  }).join("")}</div>`;
}

function renderNeighborsGiftFinderHtml() {
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  const isEn = language === "en";
  return `
    <div class="nb-gf-head">
      <h3>${esc(isEn ? "Gift Finder" : "Поиск подарков")}</h3>
    </div>
    <div class="tools-controls">
      <div class="search-box" style="flex:1;min-width:200px">
        ${ICONS.search}
        <input id="nbGfQueryInp" class="input" type="search" value="${esc(homeGfQuery)}" placeholder="${esc(isEn ? "Search any item (dish, furniture, clothing, fish…)" : "Поиск любого предмета (блюдо, мебель, одежда, рыба…)")}">
      </div>
      <select id="nbGfNeighborSel" class="select" aria-label="Neighbor">
        <option value="">${esc(t("gfAllNeighbors"))}</option>
        ${nbs.map(n => `<option value="${esc(n.id)}"${homeGfNeighbor === n.id ? " selected" : ""}>${esc(isEn ? n.en : n.ru)}</option>`).join("")}
      </select>
    </div>
    <div id="nbGfResults">${renderNeighborsGiftResultsHtml()}</div>
  `;
}
