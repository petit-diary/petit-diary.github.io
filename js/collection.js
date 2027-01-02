let colViewMode = localStorage.getItem("ppt_view_mode") === "rows" ? "rows" : "cards";

function renderItemGridHtml(catId) {
  const list = state.custom[catId] || [];
  const q = itemQuery.trim().toLowerCase();
  const filtered = list.map((x, idx) => ({ x, idx })).filter(({ x }) => {
    if (itemSub && (x.sub || "") !== itemSub) return false;
    if (q && !x.name.toLowerCase().includes(q) && !(x.sub || "").toLowerCase().includes(q) && !tr(x.sub || "").toLowerCase().includes(q)) return false;
    return true;
  });

  if (!list.length) return `<div class="empty">${esc(t("No entries yet — add your first item above"))}</div>`;
  if (!filtered.length) return `<div class="empty">${esc(t("No matching entries"))}</div>`;

  return filtered.map(({ x, idx }) => `
    <div class="item-row ${x.done ? "done" : ""}" data-item-row="${idx}">
      <label class="item-main" for="custom-chk-${esc(catId)}-${idx}">
        <div>
          <div class="item-title">${esc(x.name)}</div>
          <div class="item-sub"><span class="tag">${esc(x.sub ? tr(x.sub) : t("Uncategorized"))}</span></div>
        </div>
      </label>
      <label class="check-hit">
        <input id="custom-chk-${esc(catId)}-${idx}" type="checkbox" data-custom-cat="${catId}" data-custom-idx="${idx}" ${x.done ? "checked" : ""}>
      </label>
      <button type="button" class="btn btn-icon" data-del-cat="${catId}" data-del-idx="${idx}" title="${esc(t("Delete"))}" aria-label="${esc(t("Delete"))}">
        ${ICONS.trash}
      </button>
    </div>
  `).join("");
}

function updateCustomCatProg(catId) {
  const list = state.custom[catId] || [];
  const done = list.filter(x => x.done).length;
  const ratio = list.length ? done / list.length : 0;
  const addedEl = document.getElementById("catAddedCount");
  const doneEl = document.getElementById("catDoneCount");
  const barEl = document.getElementById("catProgBar");
  const pctEl = document.getElementById("catProgPct");
  if (addedEl) addedEl.textContent = list.length;
  if (doneEl) doneEl.textContent = done;
  if (barEl) barEl.style.transform = `scaleX(${ratio})`;
  if (pctEl) pctEl.textContent = `${Math.round(ratio * 100)}%`;
}

function bindCategoryItems(catId) {
  document.querySelectorAll("[data-custom-cat]").forEach(el => {
    el.onchange = () => {
      const idx = Number(el.dataset.customIdx);
      const list = state.custom[catId] || [];
      if (!list[idx]) return;
      list[idx].done = el.checked;
      save();
      el.closest("[data-item-row]")?.classList.toggle("done", el.checked);
      updateCustomCatProg(catId);
    };
  });
  document.querySelectorAll("[data-del-cat]").forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.delIdx);
      const list = state.custom[catId] || [];
      list.splice(idx, 1);
      save();
      updateCustomCatProg(catId);
      document.getElementById("items").innerHTML = renderItemGridHtml(catId);
      bindCategoryItems(catId);
    };
  });
}

function getOmnidexCatStats(sets) {
  let doneSets = 0;
  for (const s of sets) {
    const items = s.items;
    if (!items.length) continue;
    let allDone = true;
    for (let i = 0; i < items.length; i++) {
      if (!state.owned[`col-${items[i][0]}`]) { allDone = false; break; }
    }
    if (allDone) doneSets++;
  }
  const uniqueItems = getAllUniqueItems(sets);
  let doneItems = 0;
  for (let i = 0; i < uniqueItems.length; i++) {
    if (state.owned[`col-${uniqueItems[i][0]}`]) doneItems++;
  }
  const totalItems = uniqueItems.length;
  const pct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;
  return { doneSets, totalSets: sets.length, doneItems, totalItems, pct };
}

const PAW_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="7" cy="9.5" r="2.2"/><circle cx="10.8" cy="6.2" r="2.2"/><circle cx="15.1" cy="6.6" r="2.2"/><circle cx="18.2" cy="10.2" r="2.1"/><path d="M12.2 11.4c-3.1 0-5.4 2.4-5.4 5 0 2.1 1.6 3.5 3.6 3.5.9 0 1.4-.3 1.8-.3s.9.3 1.8.3c2 0 3.6-1.4 3.6-3.5 0-2.6-2.3-5-5.4-5Z"/></svg>';
const LUCA_BOTTLE_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="9.2" y="2.2" width="5.6" height="3.2" rx="1" fill="#eab308"/><path d="M8.5 5.4h7l.8 2.2c1.9 1.2 3 3.2 3 5.5v4.3A3.6 3.6 0 0 1 15.7 21H8.3a3.6 3.6 0 0 1-3.6-3.6v-4.3c0-2.3 1.1-4.3 3-5.5l.8-2.2Z" fill="#0ea5e9"/><path d="M6.4 13.6c1.5-1.1 3.6-1.1 5.6 0s4.1 1.1 5.6 0v3.8a1.9 1.9 0 0 1-1.9 1.9H8.3a1.9 1.9 0 0 1-1.9-1.9v-3.8Z" fill="#38bdf8"/><circle cx="9.6" cy="11.2" r="1.1" fill="#e0f2fe"/><circle cx="14.2" cy="15.4" r="1.2" fill="#e0f2fe" opacity="0.85"/></svg>';

function getAchStagesArr(key) {
  const det = window.ITEM_DETAILS && window.ITEM_DETAILS[key];
  return (det && det.t === "a" && Array.isArray(det.st)) ? det.st : [];
}
function getAchMaxStage(key) {
  const arr = getAchStagesArr(key);
  return arr.length || 1;
}
function getAchStage(key) {
  const max = getAchMaxStage(key);
  const raw = state.achStages && state.achStages[key];
  if (typeof raw === "number" && raw > 0) return Math.min(max, Math.max(0, Math.round(raw)));
  if (state.owned && state.owned[`col-${key}`]) return max;
  return 0;
}
function setAchStage(key, lv) {
  const max = getAchMaxStage(key);
  const next = Math.min(max, Math.max(0, Math.round(lv || 0)));
  if (!state.achStages) state.achStages = {};
  if (next > 0) state.achStages[key] = next;
  else delete state.achStages[key];
  state.owned[`col-${key}`] = next >= max;
  return next;
}
function getAchItemTotals(key, lvOpt) {
  const st = getAchStagesArr(key);
  const max = st.length || 1;
  const lv = typeof lvOpt === "number" ? lvOpt : getAchStage(key);
  let doneLuca = 0, maxLuca = 0, doneFp = 0, maxFp = 0;
  for (let i = 0; i < st.length; i++) {
    const fp = Number(st[i][1]) || 0;
    const lc = Number(st[i][2]) || 0;
    maxFp += fp; maxLuca += lc;
    if (i < lv) { doneFp += fp; doneLuca += lc; }
  }
  return { lv, max, doneLuca, maxLuca, doneFp, maxFp };
}
function getAchCatStats(sets) {
  let doneStages = 0, totalStages = 0;
  let doneLuca = 0, totalLuca = 0;
  let doneFp = 0, totalFp = 0;
  let doneItems = 0, totalItems = 0;
  let doneSets = 0;
  for (const s of sets) {
    let secDone = true;
    for (const it of s.items) {
      totalItems++;
      const tot = getAchItemTotals(it[0]);
      doneStages += tot.lv;
      totalStages += tot.max;
      doneLuca += tot.doneLuca;
      totalLuca += tot.maxLuca;
      doneFp += tot.doneFp;
      totalFp += tot.maxFp;
      if (tot.lv >= tot.max) doneItems++;
      else secDone = false;
    }
    if (s.items.length && secDone) doneSets++;
  }
  const pct = totalStages ? Math.round((doneStages / totalStages) * 100) : 0;
  return { doneStages, totalStages, doneLuca, totalLuca, doneFp, totalFp, doneItems, totalItems, doneSets, totalSets: sets.length, pct };
}
function fmtSp(n) {
  const s = String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return language === "en" ? s.replace(/ /g, ",") : s;
}

function updateOmnidexKpis(sets) {
  if (active === "achievements") {
    const ast = getAchCatStats(sets);
    const stEl = document.getElementById("colAchStagesKpi");
    const lcEl = document.getElementById("colAchLucaKpi");
    const itEl = document.getElementById("colItemsKpi");
    const pEl = document.getElementById("colPctKpi");
    const barEl = document.getElementById("colProgBar");
    if (stEl) stEl.textContent = `${ast.doneStages} / ${ast.totalStages}`;
    if (lcEl) lcEl.innerHTML = `${LUCA_BOTTLE_SVG}<span>${ast.doneLuca} / ${ast.totalLuca}</span>`;
    if (itEl) itEl.textContent = `${ast.doneItems} / ${ast.totalItems}`;
    if (pEl) pEl.textContent = `${ast.pct}%`;
    if (barEl) barEl.style.transform = `scaleX(${ast.totalStages ? ast.doneStages / ast.totalStages : 0})`;
    return;
  }
  const st = getOmnidexCatStats(sets);
  const sEl = document.getElementById("colSetsKpi");
  const iEl = document.getElementById("colItemsKpi");
  const pEl = document.getElementById("colPctKpi");
  const barEl = document.getElementById("colProgBar");
  if (sEl) sEl.textContent = `${st.doneSets} / ${st.totalSets} ${t("sets")}`;
  if (iEl) iEl.textContent = `${st.doneItems} / ${st.totalItems}`;
  if (pEl) pEl.textContent = `${st.pct}%`;
  if (barEl) barEl.style.transform = `scaleX(${st.totalItems ? st.doneItems / st.totalItems : 0})`;
}

const _origGrpCache = new WeakMap();
function getItemOrigGrpMap(sets) {
  if (_origGrpCache.has(sets)) return _origGrpCache.get(sets);
  const m = new Map();
  for (const s of sets) {
    const g = s.grp || "sets";
    for (const it of s.items) {
      if (!m.has(it[0])) m.set(it[0], g);
    }
  }
  _origGrpCache.set(sets, m);
  return m;
}

const _uniqueItemsCache = new WeakMap();
function getAllUniqueItems(sets) {
  if (_uniqueItemsCache.has(sets)) return _uniqueItemsCache.get(sets);
  const seen = new Set();
  const out = [];
  for (const s of sets) {
    for (const it of s.items) {
      if (seen.has(it[0])) continue;
      seen.add(it[0]);
      out.push(it);
    }
  }
  _uniqueItemsCache.set(sets, out);
  return out;
}

function getItemPrice(catId, key) {
  if (catId === "creatures" && window.ITEM_DETAILS) return (window.ITEM_DETAILS[key] && window.ITEM_DETAILS[key].pr) || 0;
  if ((catId === "furniture" || catId === "clothing") && window.ITEM_META) return (window.ITEM_META[key] && window.ITEM_META[key].pr) || 0;
  return 0;
}

function sortItemsArray(arr, mode, catId) {
  const loc = language === "en" ? "en" : "ru";
  const recs = window.COOKING_RECIPES || {};
  const nameOf = it => (language === "en" ? it[2] : it[1]) || "";
  arr.sort((a, b) => {
    if (mode === "za") return nameOf(b).localeCompare(nameOf(a), loc);
    if (mode === "todoFirst") {
      const da = !!state.owned[`col-${a[0]}`];
      const db = !!state.owned[`col-${b[0]}`];
      if (da !== db) return da ? 1 : -1;
    } else if (mode === "doneFirst") {
      const da = !!state.owned[`col-${a[0]}`];
      const db = !!state.owned[`col-${b[0]}`];
      if (da !== db) return da ? -1 : 1;
    } else if (mode === "priceDesc") {
      const pa = getItemPrice(catId, a[0]);
      const pb = getItemPrice(catId, b[0]);
      if (pa !== pb) return pb - pa;
    } else if (mode === "priceAsc") {
      const pa = getItemPrice(catId, a[0]) || 999999999;
      const pb = getItemPrice(catId, b[0]) || 999999999;
      if (pa !== pb) return pa - pb;
    } else if (mode === "pwrDesc" && catId === "cooking") {
      const pa = (recs[a[0]] && recs[a[0]].pwr) || 0;
      const pb = (recs[b[0]] && recs[b[0]].pwr) || 0;
      if (pa !== pb) return pb - pa;
    } else if (mode === "lucaDesc" && catId === "achievements") {
      const la = getAchItemTotals(a[0]).maxLuca;
      const lb = getAchItemTotals(b[0]).maxLuca;
      if (la !== lb) return lb - la;
    } else if (mode === "clAsc" && catId === "cooking") {
      const ca = (recs[a[0]] && recs[a[0]].cl) || 99;
      const cb = (recs[b[0]] && recs[b[0]].cl) || 99;
      if (ca !== cb) return ca - cb;
    }
    return nameOf(a).localeCompare(nameOf(b), loc);
  });
  return arr;
}

function getEffectiveSets(catId, sets) {
  let sort = getColSort(catId);
  if (sort === "default") {
    if (catId === "clothing" && clothGroup === "gacha") sort = "byBanner";
    else if (catId === "furniture" && furnGroup === "gacha") sort = "byBanner";
    else return sets;
  }

  const isEn = language === "en";
  const loc = isEn ? "en" : "ru";
  const allItems = getAllUniqueItems(sets);
  const metaMap = window.ITEM_META || {};
  const banners = window.GACHA_BANNERS || {};
  const makeGroup = (id, ru, en, items, extra = {}) => ({
    id, ru, en, rwRu: "", rwEn: "", ...extra, items
  });

  // Keep sets intact but reorder sets & items for todoFirst / doneFirst
  if (sort === "todoFirst" || sort === "doneFirst") {
    const out = sets.map(s => ({
      ...s,
      items: sortItemsArray([...s.items], sort, catId)
    }));
    out.sort((a, b) => {
      const da = a.items.filter(it => !!state.owned[`col-${it[0]}`]).length;
      const db = b.items.filter(it => !!state.owned[`col-${it[0]}`]).length;
      const ra = a.items.length ? da / a.items.length : 0;
      const rb = b.items.length ? db / b.items.length : 0;
      if (sort === "todoFirst") {
        const aFull = a.items.length > 0 && da === a.items.length;
        const bFull = b.items.length > 0 && db === b.items.length;
        if (aFull !== bFull) return aFull ? 1 : -1;
        if (ra !== rb) return ra - rb;
      } else {
        if (ra !== rb) return rb - ra;
      }
      return (isEn ? a.en : a.ru).localeCompare(isEn ? b.en : b.ru, loc);
    });
    return out;
  }

  // Flat sorted single group
  if (sort === "az" || sort === "za" || sort === "priceDesc" || sort === "priceAsc" || sort === "pwrDesc" || sort === "clAsc" || sort === "lucaDesc") {
    const sortTitles = {
      az: "Alphabetical A→Z",
      za: "Alphabetical Z→A",
      priceDesc: "Price: high → low",
      priceAsc: "Price: low → high",
      pwrDesc: "Stamina ↓",
      lucaDesc: "Most Luca bottles",
      clAsc: "Cooking lv. ↑"
    };
    const title = t(sortTitles[sort] || sortTitles.clAsc);
    return [makeGroup(`flat-${catId}-${sort}`, title, title, sortItemsArray([...allItems], sort, catId))];
  }

  // Gacha banners grouping (clothing & furniture)
  if (sort === "byBanner" && (catId === "clothing" || catId === "furniture")) {
    const kind = catId === "clothing" ? "o" : "f";
    const poolIds = Object.keys(banners).filter(k => banners[k].kind === kind);
    const buckets = new Map(poolIds.map(k => [k, []]));
    const other = [];
    for (const it of allItems) {
      const m = metaMap[it[0]];
      if (m && m.bn && buckets.has(m.bn)) buckets.get(m.bn).push(it);
      else other.push(it);
    }
    const out = [];
    for (const poolId of poolIds) {
      const arr = buckets.get(poolId);
      if (!arr.length) continue;
      const b = banners[poolId];
      out.push(makeGroup(
        `banner-${poolId}`, b.ru, b.en, sortItemsArray(arr, "az", catId),
        { rwRu: b.modeRu || "", rwEn: b.modeEn || "", isBanner: true }
      ));
    }
    if (other.length) {
      out.push(makeGroup(`banner-${catId}-other`, t("Non-banner items"), t("Non-banner items"), sortItemsArray(other, "az", catId)));
    }
    return out;
  }

  // Clothing slot grouping
  if (catId === "clothing" && sort === "bySlot") {
    const byClothOrder = (a, b) => {
      const ca = (metaMap[a[0]] && metaMap[a[0]].co) || 99999;
      const cb = (metaMap[b[0]] && metaMap[b[0]].co) || 99999;
      return ca - cb;
    };
    const buckets = new Map(CLOTH_SLOTS.map(sl => [sl.id, []]));
    const other = [];
    for (const it of allItems) {
      const m = metaMap[it[0]];
      if (m && m.sl && buckets.has(m.sl)) buckets.get(m.sl).push(it);
      else other.push(it);
    }
    const out = [];
    for (const sl of CLOTH_SLOTS) {
      const arr = buckets.get(sl.id);
      if (!arr.length) continue;
      arr.sort(byClothOrder);
      out.push(makeGroup(`cloth-slot-${sl.id}`, sl.ru, sl.en, arr));
    }
    if (other.length) {
      other.sort(byClothOrder);
      out.push(makeGroup("cloth-slot-other", t("Other"), t("Other"), other));
    }
    return out;
  }

  // Clothing style grouping
  if (catId === "clothing" && sort === "byStyle") {
    const buckets = new Map();
    const noStyle = [];
    for (const it of allItems) {
      const m = metaMap[it[0]];
      if (m && m.stRu) {
        if (!buckets.has(m.stRu)) buckets.set(m.stRu, { ru: m.stRu, en: m.stEn || m.stRu, items: [] });
        buckets.get(m.stRu).items.push(it);
      } else {
        noStyle.push(it);
      }
    }
    const out = [...buckets.values()]
      .sort((a, b) => (isEn ? a.en : a.ru).localeCompare(isEn ? b.en : b.ru, loc))
      .map(b => makeGroup(
        `cloth-style-${b.en.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        b.ru, b.en, sortItemsArray(b.items, "az", catId)
      ));
    if (noStyle.length) {
      out.push(makeGroup("cloth-style-none", t("No style"), t("No style"), sortItemsArray(noStyle, "az", catId)));
    }
    return out;
  }

  // Furniture type grouping
  if (catId === "furniture" && sort === "byType") {
    const buckets = new Map(FURN_GROUPS.map(fg => [fg.id, []]));
    for (const it of allItems) {
      const m = metaMap[it[0]];
      const fgId = (m && m.fg && buckets.has(m.fg)) ? m.fg : "other";
      buckets.get(fgId).push(it);
    }
    const out = [];
    for (const fg of FURN_GROUPS) {
      const arr = buckets.get(fg.id);
      if (!arr.length) continue;
      out.push(makeGroup(`furn-type-${fg.id}`, fg.ru, fg.en, arr));
    }
    return out;
  }

  // Cooking level grouping
  if (catId === "cooking" && window.COOKING_RECIPES && (sort === "lvAsc" || sort === "lvDesc")) {
    const recs = window.COOKING_RECIPES;
    const buckets = new Map(COOK_LEVELS.map(lv => [lv.ru, []]));
    for (const it of allItems) {
      const lvRu = recs[it[0]] && recs[it[0]].lvRu ? recs[it[0]].lvRu : "";
      if (!buckets.has(lvRu)) buckets.set(lvRu, []);
      buckets.get(lvRu).push(it);
    }
    const ordered = sort === "lvDesc" ? [...COOK_LEVELS].reverse() : COOK_LEVELS;
    const out = [];
    for (const lv of ordered) {
      const arr = buckets.get(lv.ru) || [];
      if (!arr.length) continue;
      arr.sort((a, b) => {
        const ca = (recs[a[0]] && recs[a[0]].cl) || 0;
        const cb = (recs[b[0]] && recs[b[0]].cl) || 0;
        if (ca !== cb) return ca - cb;
        return (isEn ? a[2] : a[1]).localeCompare(isEn ? b[2] : b[1], loc);
      });
      out.push(makeGroup(`cook-lv-${lv.en.toLowerCase()}`, lv.ru, lv.en, arr));
    }
    return out;
  }

  // Creatures region grouping
  if (catId === "creatures" && sort === "byRegion" && window.ITEM_DETAILS) {
    const buckets = new Map();
    for (const it of allItems) {
      const det = window.ITEM_DETAILS[it[0]];
      const rRu = (det && det.t === "c" && det.ru[0]) || t("Other");
      const rEn = (det && det.t === "c" && det.en[0]) || rRu;
      if (!buckets.has(rRu)) buckets.set(rRu, { ru: rRu, en: rEn, items: [] });
      buckets.get(rRu).items.push(it);
    }
    return [...buckets.values()]
      .sort((a, b) => (isEn ? a.en : a.ru).localeCompare(isEn ? b.en : b.ru, loc))
      .map((b, idx) => makeGroup(`crea-reg-${idx}`, b.ru, b.en, sortItemsArray(b.items, "az", catId)));
  }

  // Plants kind grouping
  if (catId === "plants" && sort === "byKind") {
    const crops = [];
    const flowers = [];
    const flora = [];
    for (const it of allItems) {
      const kind = getPlantItemKind(it[0]);
      if (kind === "flora") flora.push(it);
      else if (kind === "flower") flowers.push(it);
      else crops.push(it);
    }
    const out = [];
    if (crops.length) out.push(makeGroup("plant-kind-crop", t("Crops"), t("Crops"), sortItemsArray(crops, "az", catId)));
    if (flowers.length) out.push(makeGroup("plant-kind-flower", t("Flowers"), t("Flowers"), sortItemsArray(flowers, "az", catId)));
    if (flora.length) out.push(makeGroup("plant-kind-flora", t("Trees, bushes & mushrooms"), t("Trees, bushes & mushrooms"), sortItemsArray(flora, "az", catId)));
    return out;
  }

  return sets;
}

function getPlantItemKind(key, det) {
  if (key && String(key).startsWith("mat-")) return "flora";
  const d = det !== undefined ? det : (window.ITEM_DETAILS && window.ITEM_DETAILS[key]);
  return (d && d.t === "fl") ? "flower" : "crop";
}

function resolveImg(path) {
  if (!path) return "";
  return (path.startsWith("http") || path.startsWith("assets/")) ? path : (window.OMNIDEX_BASE || "https://mumu-petitplanet.com") + path;
}

let _omnidexNameMap = null;
function findOmnidexItemByName(enName, ruName) {
  if (!_omnidexNameMap) {
    const map = new Map();
    const od = window.OMNIDEX_DATA || {};
    for (const cId of ["plants", "creatures", "other", "cooking"]) {
      const sets = od[cId];
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        if (!Array.isArray(s.items)) continue;
        for (const it of s.items) {
          const hit = { catId: cId, setId: s.id, key: it[0] };
          const enLow = (it[2] || "").trim().toLowerCase();
          const ruLow = (it[1] || "").trim().toLowerCase();
          if (enLow && !map.has("e:" + enLow)) map.set("e:" + enLow, hit);
          if (ruLow && !map.has("r:" + ruLow)) map.set("r:" + ruLow, hit);
        }
      }
    }
    _omnidexNameMap = map;
  }
  const enKey = (enName || "").trim().toLowerCase();
  if (enKey && _omnidexNameMap.has("e:" + enKey)) return _omnidexNameMap.get("e:" + enKey);
  const ruKey = (ruName || "").trim().toLowerCase();
  if (ruKey && _omnidexNameMap.has("r:" + ruKey)) return _omnidexNameMap.get("r:" + ruKey);
  return null;
}

function renderIngChip(ig, isEn, interactive) {
  const igName = isEn ? ig[1] : ig[0];
  const igQual = isEn ? ig[3] : ig[2];
  const iconSpec = ig[4] || "";
  const qualCls = (ig[3] === "Stellar" || ig[2] === "Особое")
    ? " is-stellar"
    : ((ig[3] === "Rare" || ig[2] === "Редкий") ? " is-rare" : "");
  let igVisual = "";
  if (iconSpec.startsWith("svg:")) {
    const [symsStr, dotColor] = iconSpec.slice(4).split("|");
    const syms = symsStr.split("+").filter(sym => /^ng-[a-z]+$/.test(sym));
    if (syms.length) {
      igVisual = `<span class="ing-ico-wrap${qualCls}" aria-hidden="true">${syms.map(sym => `<span class="ing-svg"><svg viewBox="0 0 24 24" focusable="false"><use href="#${sym}"></use></svg></span>`).join("")}${dotColor ? `<i class="ing-dot" style="--dot:${esc(dotColor)}"></i>` : ""}</span>`;
    }
  } else if (iconSpec) {
    igVisual = `<img src="${esc(resolveImg(iconSpec))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`;
  }
  const inner = `${igVisual}<span>${esc(igName)}</span>${igQual ? `<span class="ing-qual">${esc(igQual)}</span>` : ""}`;
  if (interactive) {
    const target = findOmnidexItemByName(ig[1], ig[0]);
    if (target) {
      return `<button type="button" class="ing-chip is-link" data-ing-cat="${esc(target.catId)}" data-ing-set="${esc(target.setId)}" data-ing-key="${esc(target.key)}">${inner}</button>`;
    }
  }
  return `<span class="ing-chip">${inner}</span>`;
}

const CREA_WATER_SETS = new Set(["s94026", "s94027", "s94007", "s94004", "s94009", "s94003", "s94001", "s94005", "s94006", "s94010", "s94011"]);
const CREA_LAND_SETS = new Set(["s94028", "s94022", "s94024", "s94023", "s94020", "s94018", "s94019", "s94021", "s94025"]);
const CREA_SHORE_SETS = new Set(["s94029", "s94016", "s94014", "s94012", "s94013", "s94015", "s94017"]);
const CREA_WATER_HABITATS = new Set(["Горное озеро", "Под водопадом", "Прибрежье", "Равнинное озеро", "Река"]);
const CREA_SHORE_HABITATS = new Set(["Приливная зона"]);
const CREA_LAND_HABITATS = new Set(["В воздухе", "Жеода", "На стволах и ветвях", "Рядом с кустами", "Рядом с посевами", "Рядом с цветами", "Скала", "Трава"]);
let _creaKindByKey = null;

function getCreaKindByKey(key) {
  if (!key) return "";
  if (!_creaKindByKey) {
    _creaKindByKey = new Map();
    const sets = (window.OMNIDEX_DATA && window.OMNIDEX_DATA.creatures) || [];
    for (const s of sets) {
      const kind = CREA_WATER_SETS.has(s.id) ? "water" : (CREA_LAND_SETS.has(s.id) ? "land" : (CREA_SHORE_SETS.has(s.id) ? "shore" : ""));
      if (!kind || !Array.isArray(s.items)) continue;
      for (const it of s.items) {
        if (it && it[0]) _creaKindByKey.set(it[0], kind);
      }
    }
  }
  return _creaKindByKey.get(key) || "";
}

function getCreatureKind(det, key) {
  const bySet = getCreaKindByKey(key);
  if (bySet) return bySet;
  const hab = (det && det.ru && det.ru[1]) || "";
  if (CREA_WATER_HABITATS.has(hab)) return "water";
  if (CREA_SHORE_HABITATS.has(hab)) return "shore";
  if (CREA_LAND_HABITATS.has(hab)) return "land";
  return "";
}

function getServerClock() {
  const srv = SERVERS[serverId] || SERVERS.eu;
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const sDate = new Date(utcMs + srv.offset * 3600000);
  const hour = sDate.getHours();
  const minute = sDate.getMinutes();
  const second = sDate.getSeconds();
  const month = sDate.getMonth() + 1;
  const day = sDate.getDate();
  const isDay = dayStartHour === dayEndHour
    ? true
    : (dayStartHour < dayEndHour
      ? (hour >= dayStartHour && hour < dayEndHour)
      : (hour >= dayStartHour || hour < dayEndHour));
  const season = (month === 12 || month <= 2) ? "winter" : ((month <= 5) ? "spring" : ((month <= 8) ? "summer" : "spring"));
  const seasonRu = season === "winter" ? "зима" : (season === "summer" ? "лето" : "весна");
  const nextReset = new Date(sDate);
  nextReset.setHours(6, 0, 0, 0);
  if (sDate.getTime() >= nextReset.getTime()) nextReset.setDate(nextReset.getDate() + 1);
  const msToReset = Math.max(0, nextReset.getTime() - sDate.getTime());
  return { hour, minute, second, month, day, isDay, season, seasonRu, msToReset, date: sDate };
}

function fmtCountdown(ms) {
  const totalSec = Math.floor(ms / 1000);
  const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function tickServerTimer() {
  if (document.hidden) return;
  const clk = getServerClock();
  const timerEl = document.getElementById("resetTimerVal");
  if (timerEl) {
    const nextTimer = fmtCountdown(clk.msToReset);
    if (timerEl.textContent !== nextTimer) timerEl.textContent = nextTimer;
  }
  const badgeEl = document.getElementById("serverPhaseBadge");
  if (badgeEl) {
    const hm = `${String(clk.hour).padStart(2, "0")}:${String(clk.minute).padStart(2, "0")}`;
    const phaseTxt = clk.isDay ? t("Day") : t("Night");
    const nextBadge = `${phaseTxt} · ${hm}`;
    if (badgeEl.textContent !== nextBadge) badgeEl.textContent = nextBadge;
  }
  const phoneClock = document.getElementById("phoneClock");
  if (phoneClock) {
    const now = new Date();
    const nextClock = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (phoneClock.textContent !== nextClock) phoneClock.textContent = nextClock;
  }
  const accClock = document.getElementById("accSrvClock");
  if (accClock) {
    const srvShort = serverId === "asia" ? t("Asia") : (serverId === "na" ? t("America") : t("Europe"));
    const hm = `${String(clk.hour).padStart(2, "0")}:${String(clk.minute).padStart(2, "0")}`;
    const nextAcc = `${srvShort} · ${hm} · ${t("Reset in")} ${fmtCountdown(clk.msToReset)}`;
    if (accClock.textContent !== nextAcc) accClock.textContent = nextAcc;
  }
  updateHomeCountdowns(false);
}

let colRenderToken = 0;
let colActiveCtx = null;

function collectOmnidexBlocks(catId, sets) {
  const q = itemQuery.trim().toLowerCase();
  const isCooking = catId === "cooking" && !!window.COOKING_RECIPES;
  const isCreatures = catId === "creatures" && !!window.ITEM_DETAILS;
  const isClothing = catId === "clothing";
  const isFurniture = catId === "furniture";
  const isPlants = catId === "plants";
  const isAch = catId === "achievements";
  const isEn = language === "en";
  const colSort = getColSort(catId);
  const showPriceBadge = colSort === "priceDesc" || colSort === "priceAsc";
  const hideBannerTag = colSort === "byBanner" || (isClothing && clothGroup === "gacha") || (isFurniture && furnGroup === "gacha");
  const recs = isCooking ? window.COOKING_RECIPES : null;
  const clk = isCreatures ? getServerClock() : null;
  const metaMap = window.ITEM_META || {};
  const banners = window.GACHA_BANNERS || {};
  const origGrpMap = (isClothing || isFurniture) ? getItemOrigGrpMap(sets) : null;
  const seasonGiftSetIds = (isFurniture && furnGroup === "seasonGifts" && Array.isArray(window.EVENTS_DATA?.season?.giftSets))
    ? window.EVENTS_DATA.season.giftSets
    : null;
  const viewSets = getEffectiveSets(catId, sets);
  const blocks = [];

  for (const s of viewSets) {
    if (seasonGiftSetIds && !seasonGiftSetIds.includes(s.id)) continue;
    if (isAch && achPath && s.pathRu && s.pathRu !== achPath) continue;
    const setMatches = !q ||
      s.ru.toLowerCase().includes(q) ||
      s.en.toLowerCase().includes(q) ||
      (s.pathRu && s.pathRu.toLowerCase().includes(q)) ||
      (s.pathEn && s.pathEn.toLowerCase().includes(q)) ||
      (s.rwRu && s.rwRu.toLowerCase().includes(q)) ||
      (s.rwEn && s.rwEn.toLowerCase().includes(q));

    const visibleItems = s.items.filter(it => {
      const [key, ruName, enName] = it;
      if (isAch) {
        const tot = getAchItemTotals(key);
        const det = window.ITEM_DETAILS && window.ITEM_DETAILS[key];
        if (colStatus === "todo" && tot.lv > 0) return false;
        if (colStatus === "partial" && !(tot.lv > 0 && tot.lv < tot.max)) return false;
        if (colStatus === "done" && tot.lv < tot.max) return false;
        if (colStatus === "hidden" && !(det && det.hid)) return false;
        if (setMatches) return true;
        if (ruName.toLowerCase().includes(q) || enName.toLowerCase().includes(q)) return true;
        if (det && ((det.ru[0] && det.ru[0].toLowerCase().includes(q)) || (det.en[0] && det.en[0].toLowerCase().includes(q)))) return true;
        return false;
      }
      const done = !!state.owned[`col-${key}`];
      if (colStatus === "todo" && done) return false;
      if (colStatus === "done" && !done) return false;
      if (colStatus === "wish" && !(state.wish && state.wish[`col-${key}`])) return false;
      if (colStatus === "notDonated" && isCreatures && (state.donated && state.donated[`col-${key}`])) return false;
      if (colStatus === "noDiy" && isFurniture && ((metaMap[key]?.diy || window.ITEM_DETAILS?.[key]?.diy) ? !!(state.diyLearned && state.diyLearned[`col-${key}`]) : true)) return false;
      const rec = recs ? recs[key] : null;
      const meta = (isClothing || isFurniture) ? metaMap[key] : null;

      if (isClothing) {
        if (clothGroup === "event" && (!meta || meta.cx !== "event")) return false;
        else if (clothGroup === "gacha" && (!meta || (!meta.bn && meta.cx !== "gacha"))) return false;
        else if (clothGroup && clothGroup !== "event" && clothGroup !== "gacha" && origGrpMap.get(key) !== clothGroup) return false;
        if (clothSlot && (!meta || meta.sl !== clothSlot)) return false;
        if (clothStyle && (!meta || meta.stRu !== clothStyle)) return false;
      }
      if (isFurniture) {
        if (furnGroup === "event" && (!meta || meta.cx !== "event")) return false;
        else if (furnGroup === "gacha" && (!meta || (!meta.bn && meta.cx !== "gacha"))) return false;
        else if (furnGroup === "diy" && (!meta || !meta.diy)) return false;
        else if (furnGroup && furnGroup !== "event" && furnGroup !== "gacha" && furnGroup !== "diy" && furnGroup !== "seasonGifts" && origGrpMap.get(key) !== furnGroup) return false;
        if (furnType && (!meta || meta.fg !== furnType)) return false;
      }
      if (isCooking) {
        if (cookTool && (!rec || rec.toolRu !== cookTool)) return false;
        if (cookLevel && (!rec || rec.lvRu !== cookLevel)) return false;
        if (cookBuff && (!rec || rec.buffRu !== cookBuff)) return false;
      }
      if (isPlants && (plantKind || plantTier)) {
        const det = window.ITEM_DETAILS && window.ITEM_DETAILS[key];
        const kind = getPlantItemKind(key, det);
        if (plantKind && kind !== plantKind) return false;
        if (plantTier && (kind !== "flower" || !det || !det.ru || det.ru[0] !== plantTier)) return false;
      }
      if (isCreatures) {
        const det = window.ITEM_DETAILS[key];
        if (det && det.t === "c") {
          if (creaKind && getCreatureKind(det, key) !== creaKind) return false;
          if (creaRegion && det.ru[0] !== creaRegion) return false;
          if (creaHabitat && det.ru[1] !== creaHabitat) return false;
          const seasonRu = (det.ru[2] || "").toLowerCase();
          const timeRu = det.ru[3] || "";
          const weatherRu = det.ru[4] || "";
          if (creaNow) {
            const okTime = timeRu === "Круглосуточно" || !timeRu || timeRu === (clk.isDay ? "День" : "Ночь");
            const okSeason = !seasonRu || seasonRu.includes("весь год") || seasonRu.includes("нет данных") || seasonRu.includes(clk.seasonRu);
            const okWeather = !weatherRu || weatherRu === "Любая" || (creaWeather === "rain" && weatherRu === "Дождь") || (creaWeather === "snow" && weatherRu === "Снег");
            if (!okTime || !okSeason || !okWeather) return false;
          } else {
            if (creaTime === "day" && timeRu !== "День") return false;
            if (creaTime === "night" && timeRu !== "Ночь") return false;
            if (creaTime === "24h" && timeRu !== "Круглосуточно") return false;
            if (creaWeather === "rain" && weatherRu !== "Дождь") return false;
            if (creaWeather === "snow" && weatherRu !== "Снег") return false;
            if (creaWeather === "clear" && weatherRu !== "Любая") return false;
            if (creaSeason === "spring" && !seasonRu.includes("весна")) return false;
            if (creaSeason === "summer" && !seasonRu.includes("лето")) return false;
            if (creaSeason === "winter" && !seasonRu.includes("зима")) return false;
          }
        }
      }
      if (setMatches) return true;
      if (ruName.toLowerCase().includes(q) || enName.toLowerCase().includes(q)) return true;
      if (meta && meta.bn && banners[meta.bn]) {
        const b = banners[meta.bn];
        if (b.ru.toLowerCase().includes(q) || b.en.toLowerCase().includes(q)) return true;
      }
      if (rec) {
        if ((rec.toolRu && rec.toolRu.toLowerCase().includes(q)) || (rec.toolEn && rec.toolEn.toLowerCase().includes(q))) return true;
        if ((rec.buffRu && rec.buffRu.toLowerCase().includes(q)) || (rec.buffEn && rec.buffEn.toLowerCase().includes(q))) return true;
        if ((rec.noteRu && rec.noteRu.toLowerCase().includes(q)) || (rec.noteEn && rec.noteEn.toLowerCase().includes(q))) return true;
        if (rec.ings && rec.ings.some(ig =>
          (ig[0] && ig[0].toLowerCase().includes(q)) ||
          (ig[1] && ig[1].toLowerCase().includes(q)) ||
          (ig[2] && ig[2].toLowerCase().includes(q)) ||
          (ig[3] && ig[3].toLowerCase().includes(q))
        )) return true;
      }
      return false;
    });

    if (visibleItems.length) blocks.push({ set: s, visibleItems });
  }

  return {
    viewSets,
    blocks,
    ctx: { isCooking, isCreatures, isClothing, isFurniture, isAch, isEn, showPriceBadge, hideBannerTag, recs, metaMap, banners }
  };
}

function renderAchCardHtml(catId, setId, it, isEn) {
  const [key, ruName, enName] = it;
  const det = window.ITEM_DETAILS && window.ITEM_DETAILS[key];
  const name = isEn ? enName : ruName;
  const desc = (det && det.t === "a") ? ((isEn ? det.en[0] : det.ru[0]) || "") : "";
  const stArr = getAchStagesArr(key);
  const tot = getAchItemTotals(key);
  const isDone = tot.lv >= tot.max;
  const isPartial = tot.lv > 0 && tot.lv < tot.max;
  const cls = isDone ? "done" : (isPartial ? "partial" : "");
  const pawsHtml = stArr.map((s, idx) => {
    const lv = idx + 1;
    const on = lv <= tot.lv;
    const goal = isEn ? s[4] : s[3];
    const tip = `${t("Lv. {n}", { n: lv })}: ${goal} (+${fmtSp(s[1])} / +${s[2]} ${isEn ? "Luca" : "Лука"})`;
    return `<button type="button" class="ach-paw-btn${on ? " on" : ""}" data-ach-key="${esc(key)}" data-ach-lv="${lv}" title="${esc(tip)}" aria-label="${esc(tip)}">${PAW_SVG}</button>`;
  }).join("");
  const nextHtml = isDone
    ? `<span class="ach-next is-done">${esc(t("Maxed"))}</span>`
    : `<span class="ach-next">${esc(t("Next: {goal}", { goal: isEn ? stArr[tot.lv][4] : stArr[tot.lv][3] }))} · +${stArr[tot.lv][2]}</span>`;
  return `
    <div class="ach-card ${cls}" data-col-item="${esc(key)}" data-open-cat="${esc(catId)}" data-open-set="${esc(setId)}" data-open-key="${esc(key)}" role="button" tabindex="0">
      <div class="ach-head">
        <div class="ach-title-wrap">
          <div class="ach-title">${esc(name)}</div>
          ${desc ? `<div class="ach-desc">${esc(desc)}</div>` : ""}
          ${det && det.hid ? `<span class="ach-hidden-tag">${esc(t("Hidden"))}</span>` : ""}
        </div>
        <div class="ach-badges">
          <span class="ach-stage-pill num" data-ach-pill="${esc(key)}">${tot.lv}/${tot.max}</span>
        </div>
      </div>
      <div class="ach-paws">${pawsHtml}</div>
      <div class="ach-foot">
        <span class="ach-luca-pill" data-ach-luca="${esc(key)}">${LUCA_BOTTLE_SVG}<span>${tot.doneLuca}/${tot.maxLuca}</span></span>
        ${nextHtml}
      </div>
    </div>
  `;
}

function updateAchCardUi(key) {
  const isEn = language === "en";
  const stArr = getAchStagesArr(key);
  const tot = getAchItemTotals(key);
  const isDone = tot.lv >= tot.max;
  const isPartial = tot.lv > 0 && tot.lv < tot.max;
  document.querySelectorAll(`[data-col-item="${key}"]`).forEach(card => {
    card.classList.toggle("done", isDone);
    card.classList.toggle("partial", isPartial);
    const pill = card.querySelector(`[data-ach-pill="${key}"]`);
    if (pill) pill.textContent = `${tot.lv}/${tot.max}`;
    card.querySelectorAll(`[data-ach-key="${key}"]`).forEach(btn => {
      btn.classList.toggle("on", Number(btn.dataset.achLv) <= tot.lv);
    });
    const lc = card.querySelector(`[data-ach-luca="${key}"]`);
    if (lc) lc.innerHTML = `${LUCA_BOTTLE_SVG}<span>${tot.doneLuca}/${tot.maxLuca}</span>`;
    const nextEl = card.querySelector(".ach-next");
    if (nextEl) {
      if (isDone) {
        nextEl.textContent = t("Maxed");
        nextEl.classList.add("is-done");
      } else {
        nextEl.textContent = `${t("Next: {goal}", { goal: isEn ? stArr[tot.lv][4] : stArr[tot.lv][3] })} · +${stArr[tot.lv][2]}`;
        nextEl.classList.remove("is-done");
      }
    }
  });
}

function getSetProgressStats(setObj, isAch) {
  if (!isAch) {
    return {
      doneCount: setObj.items.filter(it => !!state.owned[`col-${it[0]}`]).length,
      totalCount: setObj.items.length,
      secDoneLuca: 0,
      secMaxLuca: 0
    };
  }
  let doneCount = 0, totalCount = 0, secDoneLuca = 0, secMaxLuca = 0;
  for (const it of setObj.items) {
    const tot = getAchItemTotals(it[0]);
    doneCount += tot.lv;
    totalCount += tot.max;
    secDoneLuca += tot.doneLuca;
    secMaxLuca += tot.maxLuca;
  }
  return { doneCount, totalCount, secDoneLuca, secMaxLuca };
}

function renderSetCardHtml(catId, s, visibleItems, ctx) {
  const { isCooking, isCreatures, isClothing, isFurniture, isAch, isEn, showPriceBadge, hideBannerTag, recs, metaMap, banners } = ctx;
  const { doneCount, totalCount, secDoneLuca, secMaxLuca } = getSetProgressStats(s, isAch);
  const allDone = totalCount > 0 && doneCount === totalCount;
  const ratio = totalCount ? doneCount / totalCount : 0;
  const setTitle = isEn ? s.en : s.ru;
  const setSub = isAch ? (isEn ? (s.pathEn || "") : (s.pathRu || "")) : (isEn ? s.ru : s.en);
  const reward = isEn ? s.rwEn : s.rwRu;
  const metaLabel = s.isBanner ? t("Banner") : t("Reward");

  const gridHtml = isAch
    ? `<div class="ach-grid">${visibleItems.map(it => renderAchCardHtml(catId, s.id, it, isEn)).join("")}</div>`
    : (isCooking
      ? `<div class="dish-grid${colViewMode === "rows" ? " is-rows" : ""}">
        ${visibleItems.map(it => {
          const [key, ruName, enName, imgPath] = it;
          const done = !!state.owned[`col-${key}`];
          const wished = !!(state.wish && state.wish[`col-${key}`]);
          const name = isEn ? enName : ruName;
          const rec = recs[key];
          const tool = rec ? (isEn ? rec.toolEn : rec.toolRu) : "";
          const lv = rec ? (isEn ? rec.lvEn : rec.lvRu) : "";
          const isRareLv = rec && (rec.lvRu === "Секретные" || rec.lvRu === "Чудесное");
          const buff = rec ? (isEn ? rec.buffEn : rec.buffRu) : "";
          const note = rec ? (isEn ? rec.noteEn : rec.noteRu) : "";
          const ingsHtml = rec && rec.ings && rec.ings.length
            ? `<div class="dish-ings">${rec.ings.map(ig => renderIngChip(ig, isEn)).join("")}</div>`
            : (note ? `<div class="dish-note">${esc(note)}</div>` : "");
          const metaParts = [];
          if (rec && rec.pwr) metaParts.push(`<span class="num">${esc(t("Stamina"))}: ${rec.pwr}</span>`);
          if (rec && rec.cl) metaParts.push(`<span class="num">${esc(t("Lv."))} ${rec.cl}</span>`);
          if (buff) metaParts.push(`<span class="dish-buff">${esc(buff)}</span>`);
          return `
            <div class="dish-card ${done ? "done" : ""}" data-col-item="${esc(key)}" data-open-cat="${esc(catId)}" data-open-set="${esc(s.id)}" data-open-key="${esc(key)}" role="button" tabindex="0">
              <div class="dish-top">
                <span class="dish-icon" aria-hidden="true">
                  <img src="${esc(resolveImg(imgPath))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
                </span>
                <div class="dish-head-text">
                  <div class="dish-name">${esc(name)}</div>
                  <div class="dish-sub">
                    ${tool ? `<span>${esc(tool)}</span>` : ""}
                    ${lv ? (isRareLv ? `<span class="tag tag-rare">${esc(lv)}</span>` : `<span>· ${esc(lv)}</span>`) : ""}
                  </div>
                </div>
              </div>
              <div class="col-right">
                <button type="button" class="wish-btn${wished ? " active" : ""}" data-wish-key="${esc(key)}" title="${esc(wished ? t("Wishlisted") : t("Wishlist"))}" aria-label="${esc(t("Wishlist"))}">♥</button>
                <label class="check-hit">
                  <input type="checkbox" data-col-key="${esc(key)}" ${done ? "checked" : ""}>
                </label>
              </div>
              ${ingsHtml}
              ${metaParts.length ? `<div class="dish-meta">${metaParts.join("")}</div>` : ""}
            </div>
          `;
        }).join("")}
      </div>`
    : `<div class="col-grid${colViewMode === "rows" ? " is-rows" : ""}">
        ${visibleItems.map(it => {
          const [key, ruName, enName, imgPath] = it;
          const done = !!state.owned[`col-${key}`];
          const wished = !!(state.wish && state.wish[`col-${key}`]);
          const name = isEn ? enName : ruName;
          const achDet = (catId === "achievements" && window.ITEM_DETAILS) ? window.ITEM_DETAILS[key] : null;
          const achSub = (achDet && achDet.t === "a") ? ((isEn ? achDet.en[0] : achDet.ru[0]) || "") : "";
          const tags = [];
          let icoAccent = "";
          if (isCreatures && window.ITEM_DETAILS && window.ITEM_DETAILS[key]?.t === "c") {
            const cd = window.ITEM_DETAILS[key];
            const sRu = cd.ru[2] || "";
            const tRu = cd.ru[3] || "";
            const wRu = cd.ru[4] || "";
            if (tRu === "Ночь") tags.push(`<span class="col-tag t-night">${esc(t("Night"))}</span>`);
            else if (tRu === "День") tags.push(`<span class="col-tag t-day">${esc(t("Day"))}</span>`);
            if (wRu === "Дождь") tags.push(`<span class="col-tag t-weather">${esc(t("Rain"))}</span>`);
            else if (wRu === "Снег") tags.push(`<span class="col-tag t-weather">${esc(t("Snow"))}</span>`);
            if (sRu && sRu !== "Весь год" && sRu !== "Нет данных") {
              const sTxt = isEn ? (cd.en[2] || sRu) : sRu;
              tags.push(`<span class="col-tag">${esc(sTxt)}</span>`);
            }
            if (state.donated && state.donated[`col-${key}`]) tags.push(`<span class="col-tag t-donated" title="${esc(t("Donated to Ecohouse"))}">✓</span>`);
            const stN = state.stars && state.stars[`col-${key}`];
            if (stN) tags.push(`<span class="col-tag t-star">${"★".repeat(stN)}</span>`);
            if (showPriceBadge && cd.pr) tags.push(`<span class="col-tag t-price num">${cd.pr}</span>`);
          }
          if ((isClothing || isFurniture) && metaMap[key]) {
            const m = metaMap[key];
            if (m.cx === "event") { tags.push(`<span class="col-tag t-event">${esc(t("Event@@tagEvent"))}</span>`); icoAccent = " accent-event"; }
            if (!hideBannerTag && m.bn && banners[m.bn]) {
              const bnName = isEn ? banners[m.bn].en : banners[m.bn].ru;
              tags.push(`<span class="col-tag t-gacha">${esc(bnName)}</span>`);
              if (!icoAccent) icoAccent = " accent-gacha";
            }
            if (isFurniture && (m.diy || window.ITEM_DETAILS?.[key]?.diy)) {
              const learned = !!(state.diyLearned && state.diyLearned[`col-${key}`]);
              tags.push(`<span class="col-tag ${learned ? "t-diy-ok" : "t-diy"}">DIY${learned ? " ✓" : ""}</span>`);
              if (!icoAccent) icoAccent = " accent-diy";
            }
            if (showPriceBadge && m.pr) tags.push(`<span class="col-tag t-price num">${m.pr}</span>`);
          }
          const tagsHtml = tags.length ? `<span class="col-tags">${tags.join("")}</span>` : "";
          const fRec = (isFurniture && window.FURNITURE_RECIPES) ? window.FURNITURE_RECIPES[key] : null;
          const craftRowHtml = (fRec && Array.isArray(fRec.ings) && fRec.ings.length)
            ? `<span class="col-craft-row">${fRec.ings.map(([mEn, qty]) => {
                const mat = window.FURNITURE_MATERIALS?.[mEn] || { ru: mEn, en: mEn, img: "" };
                const mName = isEn ? mat.en : mat.ru;
                return `<span class="col-craft-chip" title="${esc(mName)} ×${qty}">${mat.img ? `<img src="${esc(mat.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}×${qty}</span>`;
              }).join("")}</span>`
            : "";
          return `
            <div class="col-item ${done ? "done" : ""}" data-col-item="${esc(key)}" data-open-cat="${esc(catId)}" data-open-set="${esc(s.id)}" data-open-key="${esc(key)}" role="button" tabindex="0">
              <span class="col-icon${icoAccent}" aria-hidden="true">
                <img src="${esc(resolveImg(imgPath))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
              </span>
              <span class="col-text">
                <span class="col-name">${esc(name)}</span>
                ${achSub ? `<span class="col-sub">${esc(achSub)}</span>` : ""}
                ${tagsHtml}
                ${craftRowHtml}
              </span>
              <span class="col-right">
                <button type="button" class="wish-btn${wished ? " active" : ""}" data-wish-key="${esc(key)}" title="${esc(wished ? t("Wishlisted") : t("Wishlist"))}" aria-label="${esc(t("Wishlist"))}">♥</button>
                <label class="check-hit">
                  <input type="checkbox" data-col-key="${esc(key)}" ${done ? "checked" : ""}>
                </label>
              </span>
            </div>
          `;
        }).join("")}
      </div>`);

  const numPill = (isAch && s.num) ? `<span class="set-num-pill">${esc(s.num)}</span>` : "";
  const lucaPill = isAch ? `<span class="set-luca-pill" data-set-luca="${esc(s.id)}">${LUCA_BOTTLE_SVG}<span>${secDoneLuca}/${secMaxLuca}</span></span>` : "";
  const visAllDone = visibleItems.length > 0 && visibleItems.every(it => isAch ? getAchStage(it[0]) >= getAchMaxStage(it[0]) : !!state.owned[`col-${it[0]}`]);

  return `
    <article class="set-card" data-set-card="${esc(s.id)}">
      <div class="set-head">
        <div>
          <div class="set-title-row">${numPill}<h3 class="set-title">${esc(setTitle)}</h3></div>
          <div class="set-meta">
            ${setSub && setSub !== setTitle ? `<span>${esc(setSub)}</span><span>·</span>` : ""}
            ${reward ? `<span class="set-reward">${esc(metaLabel)}: ${esc(reward)}</span>` : ""}
          </div>
        </div>
        <div class="set-actions">
          ${lucaPill}
          <div class="mini-bar"><i style="transform:scaleX(${ratio})"></i></div>
          <span class="species-count num ${allDone ? "complete" : ""}" data-set-badge="${esc(s.id)}">${doneCount} / ${totalCount}</span>
          <button type="button" class="btn btn-sm" data-toggle-set="${esc(s.id)}">${esc(visAllDone ? t("Clear") : t("Mark all"))}</button>
        </div>
      </div>
      ${gridHtml}
    </article>
  `;
}

function renderOmnidexList(catId, sets) {
  const token = ++colRenderToken;
  const listEl = document.getElementById("colList");
  if (!listEl) return;
  const { viewSets, blocks, ctx } = collectOmnidexBlocks(catId, sets);
  colActiveCtx = { catId, sets, viewSets, byId: new Map(viewSets.map(s => [s.id, s])), visibleById: new Map(blocks.map(b => [b.set.id, b.visibleItems])) };

  if (!blocks.length) {
    listEl.innerHTML = `<div class="card"><div class="empty" style="border:0;padding:20px 0">${esc(t("No matching entries"))}</div></div>`;
    return;
  }

  let idx = 0;
  const buildChunk = (minSets, minItems) => {
    const parts = [];
    let setsAdded = 0;
    let itemsAdded = 0;
    while (idx < blocks.length && (setsAdded < minSets || itemsAdded < minItems)) {
      const blk = blocks[idx++];
      parts.push(renderSetCardHtml(catId, blk.set, blk.visibleItems, ctx));
      setsAdded++;
      itemsAdded += blk.visibleItems.length;
    }
    return parts.join("");
  };

  listEl.innerHTML = buildChunk(4, 140);
  if (idx < blocks.length) {
    const appendNext = () => {
      if (token !== colRenderToken || !listEl.isConnected) return;
      listEl.insertAdjacentHTML("beforeend", buildChunk(4, 160));
      if (idx < blocks.length) requestAnimationFrame(appendNext);
    };
    requestAnimationFrame(appendNext);
  }
}

function updateSetCardUi(setObj, catIdOpt) {
  const card = document.querySelector(`[data-set-card="${setObj.id}"]`);
  if (!card) return;
  const isAch = (catIdOpt || active) === "achievements";
  const { doneCount, totalCount, secDoneLuca, secMaxLuca } = getSetProgressStats(setObj, isAch);
  if (isAch) {
    const lc = card.querySelector(`[data-set-luca="${setObj.id}"]`);
    if (lc) lc.innerHTML = `${LUCA_BOTTLE_SVG}<span>${secDoneLuca}/${secMaxLuca}</span>`;
  }
  const allDone = totalCount > 0 && doneCount === totalCount;
  const ratio = totalCount ? doneCount / totalCount : 0;
  const badge = card.querySelector(`[data-set-badge="${setObj.id}"]`);
  if (badge) {
    badge.textContent = `${doneCount} / ${totalCount}`;
    badge.classList.toggle("complete", allDone);
  }
  const bar = card.querySelector(".mini-bar i");
  if (bar) bar.style.transform = `scaleX(${ratio})`;
  const btn = card.querySelector(`[data-toggle-set="${setObj.id}"]`);
  if (btn) {
    const visItems = (colActiveCtx && colActiveCtx.visibleById && colActiveCtx.visibleById.get(setObj.id)) || setObj.items;
    const btnAllDone = visItems.length > 0 && visItems.every(it => isAch ? getAchStage(it[0]) >= getAchMaxStage(it[0]) : !!state.owned[`col-${it[0]}`]);
    btn.textContent = btnAllDone ? t("Clear") : t("Mark all");
  }
}

function bindOmnidexDelegation() {
  const listEl = document.getElementById("colList");
  if (!listEl || listEl.dataset.delegated === "1") return;
  listEl.dataset.delegated = "1";

  listEl.addEventListener("click", e => {
    const ctx = colActiveCtx;
    if (!ctx) return;
    const pawBtn = e.target.closest("[data-ach-key][data-ach-lv]");
    if (pawBtn) {
      e.stopPropagation();
      const key = pawBtn.dataset.achKey;
      const clicked = Number(pawBtn.dataset.achLv);
      const cur = getAchStage(key);
      const next = (clicked === cur) ? clicked - 1 : clicked;
      setAchStage(key, next);
      save();
      updateAchCardUi(key);
      for (const s of ctx.viewSets) {
        if (s.items.some(it => it[0] === key)) updateSetCardUi(s, ctx.catId);
      }
      updateOmnidexKpis(ctx.sets);
      if (colStatus !== "all") renderOmnidexList(ctx.catId, ctx.sets);
      return;
    }
    const toggleBtn = e.target.closest("[data-toggle-set]");
    if (toggleBtn) {
      const s = ctx.byId.get(toggleBtn.dataset.toggleSet);
      if (!s) return;
      const targetItems = (ctx.visibleById && ctx.visibleById.get(s.id)) || s.items;
      if (ctx.catId === "achievements") {
        const allDone = targetItems.length > 0 && targetItems.every(it => getAchStage(it[0]) >= getAchMaxStage(it[0]));
        const affectedKeys = new Set();
        for (const it of targetItems) {
          setAchStage(it[0], allDone ? 0 : getAchMaxStage(it[0]));
          affectedKeys.add(it[0]);
        }
        save();
        for (const k of affectedKeys) updateAchCardUi(k);
        for (const other of ctx.viewSets) {
          if (other.items.some(it => affectedKeys.has(it[0]))) updateSetCardUi(other, ctx.catId);
        }
        updateOmnidexKpis(ctx.sets);
        if (colStatus !== "all") renderOmnidexList(ctx.catId, ctx.sets);
        return;
      }
      const allDone = targetItems.length > 0 && targetItems.every(it => !!state.owned[`col-${it[0]}`]);
      const next = !allDone;
      const affectedKeys = new Set();
      for (const it of targetItems) {
        state.owned[`col-${it[0]}`] = next;
        if (ctx.catId === "plants" && typeof syncPlantOwnedToFlowers === "function") {
          syncPlantOwnedToFlowers(it[0], next);
        }
        affectedKeys.add(it[0]);
      }
      save();
      for (const k of affectedKeys) {
        listEl.querySelectorAll(`[data-col-item="${k}"]`).forEach(lbl => {
          lbl.classList.toggle("done", next);
          const inp = lbl.querySelector("input");
          if (inp) inp.checked = next;
        });
      }
      for (const other of ctx.viewSets) {
        if (other.items.some(it => affectedKeys.has(it[0]))) updateSetCardUi(other, ctx.catId);
      }
      updateOmnidexKpis(ctx.sets);
      if (colStatus !== "all") renderOmnidexList(ctx.catId, ctx.sets);
      return;
    }
    const wishBtn = e.target.closest("[data-wish-key]");
    if (wishBtn) {
      e.stopPropagation();
      const key = wishBtn.dataset.wishKey;
      state.wish = state.wish || {};
      const next = !state.wish[`col-${key}`];
      state.wish[`col-${key}`] = next;
      save();
      listEl.querySelectorAll(`[data-wish-key="${key}"]`).forEach(b => b.classList.toggle("active", next));
      if (colStatus === "wish") renderOmnidexList(ctx.catId, ctx.sets);
      return;
    }
    if (e.target.closest(".check-hit") || e.target.matches("[data-col-key]")) return;
    const card = e.target.closest("[data-open-key]");
    if (card) openItemModal(card.dataset.openCat, card.dataset.openSet, card.dataset.openKey);
  });

  listEl.addEventListener("keydown", e => {
    if (e.key !== "Enter" && e.key !== " ") return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "BUTTON") return;
    const card = e.target.closest("[data-open-key]");
    if (!card) return;
    e.preventDefault();
    openItemModal(card.dataset.openCat, card.dataset.openSet, card.dataset.openKey);
  });

  listEl.addEventListener("change", e => {
    const inp = e.target.closest("input[data-col-key]");
    if (!inp) return;
    const ctx = colActiveCtx;
    if (!ctx) return;
    const key = inp.dataset.colKey;
    const checked = inp.checked;
    state.owned[`col-${key}`] = checked;
    if (ctx.catId === "plants" && typeof syncPlantOwnedToFlowers === "function") {
      syncPlantOwnedToFlowers(key, checked);
    }
    save();
    listEl.querySelectorAll(`[data-col-item="${key}"]`).forEach(lbl => {
      lbl.classList.toggle("done", checked);
      const box = lbl.querySelector("input");
      if (box) box.checked = checked;
    });
    for (const s of ctx.viewSets) {
      if (s.items.some(it => it[0] === key)) updateSetCardUi(s);
    }
    updateOmnidexKpis(ctx.sets);
    if (colStatus !== "all") renderOmnidexList(ctx.catId, ctx.sets);
  });
}

function getSortOptionsForCat(catId) {
  const opts = [
    ["default", t("By sets")],
    ["az", t("Alphabetical A→Z")],
    ["za", t("Alphabetical Z→A")],
    ["todoFirst", t("Missing first")],
    ["doneFirst", t("Collected first")]
  ];
  if (catId === "clothing") {
    opts.splice(1, 0,
      ["byBanner", t("By banners")],
      ["bySlot", t("By slot / type")],
      ["byStyle", t("By style")]
    );
  } else if (catId === "furniture") {
    opts.splice(1, 0,
      ["byBanner", t("By banners")],
      ["byType", t("By furniture type")],
      ["priceDesc", t("Price: high → low")],
      ["priceAsc", t("Price: low → high")]
    );
  } else if (catId === "cooking") {
    opts.splice(1, 0,
      ["lvAsc", t("Simple → Miracle")],
      ["lvDesc", t("Miracle → Simple")],
      ["pwrDesc", t("Stamina ↓")],
      ["clAsc", t("Cooking lv. ↑")]
    );
  } else if (catId === "creatures") {
    opts.splice(1, 0,
      ["byRegion", t("By region")],
      ["priceDesc", t("Price: high → low")],
      ["priceAsc", t("Price: low → high")]
    );
  } else if (catId === "plants") {
    opts.splice(1, 0, ["byKind", t("Crops / Flowers")]);
  } else if (catId === "achievements") {
    opts.splice(1, 0, ["lucaDesc", t("Most Luca bottles")]);
  }
  return opts;
}
