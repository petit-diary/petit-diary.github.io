function getOmnidexSets(catId) {
  return (window.OMNIDEX_DATA && Array.isArray(window.OMNIDEX_DATA[catId])) ? window.OMNIDEX_DATA[catId] : null;
}

let _allOmnidexKeysCache = null;
let _nonAchOmnidexKeysCache = null;
let _flowerTotalCache = null;
function getFlowerTotalCount() {
  if (_flowerTotalCache === null) {
    _flowerTotalCache = flowerData.reduce((n, f) => n + f[3].length, 0);
  }
  return _flowerTotalCache;
}
function getAllOmnidexItemKeys() {
  if (_allOmnidexKeysCache) return _allOmnidexKeysCache;
  const keys = new Set();
  if (window.OMNIDEX_DATA) {
    for (const sets of Object.values(window.OMNIDEX_DATA)) {
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        for (const it of s.items) keys.add(it[0]);
      }
    }
    _allOmnidexKeysCache = keys;
  }
  return keys;
}
function getNonAchOmnidexKeys() {
  if (_nonAchOmnidexKeysCache) return _nonAchOmnidexKeysCache;
  if (!window.OMNIDEX_DATA) return [];
  const omniKeys = getAllOmnidexItemKeys();
  const achSets = getOmnidexSets("achievements");
  const achKeys = new Set();
  if (achSets) {
    for (const s of achSets) for (const it of s.items) achKeys.add(it[0]);
  }
  const out = [];
  for (const k of omniKeys) {
    if (!achKeys.has(k)) out.push(k);
  }
  _nonAchOmnidexKeysCache = out;
  return out;
}

function getCategoryProgressList() {
  const flowerTotal = flowerData.reduce((n, f) => n + f[3].length, 0);
  const flowerDone = flowerData.reduce((n, f, i) => n + f[3].filter((_, j) => !!state.owned[`fl-${i}-${j}`]).length, 0);
  const list = [
    { id: "flowers", label: t("tabFlowers"), icon: ICONS.flowers, done: flowerDone, total: flowerTotal }
  ];
  for (const c of categories) {
    const sets = getOmnidexSets(c.id);
    if (sets) {
      if (c.id === "achievements") {
        const ast = getAchCatStats(sets);
        list.push({ id: c.id, label: tr(c.name), icon: ICONS[c.id] || ICONS.other, done: ast.doneStages, total: ast.totalStages });
      } else {
        const st = getOmnidexCatStats(sets);
        list.push({ id: c.id, label: tr(c.name), icon: ICONS[c.id] || ICONS.other, done: st.doneItems, total: st.totalItems });
      }
    } else {
      const arr = state.custom[c.id] || [];
      const done = arr.filter(x => x && x.done).length;
      list.push({ id: c.id, label: tr(c.name), icon: ICONS[c.id] || ICONS.other, done, total: arr.length });
    }
  }
  return list;
}

function getHomeCategoryCards() {
  const list = getCategoryProgressList();
  const nbData = window.NEIGHBORS_DATA;
  const nbTotal = nbData ? nbData.neighbors.length * 8 : 96;
  const nbDone = nbData ? nbData.neighbors.reduce((s, n) => s + (state.neighbors?.[n.id] || 0), 0) : 0;
  list.push({ id: "neighbors", label: t("tabNeighbors"), icon: ICONS.neighbors, done: nbDone, total: nbTotal });
  return list;
}

function getOverallStats() {
  const flowerTotal = getFlowerTotalCount();
  const flowerDone = flowerData.reduce((n, f, i) => n + f[3].filter((_, j) => !!state.owned[`fl-${i}-${j}`]).length, 0);
  const nonAchKeys = getNonAchOmnidexKeys();
  const achSets = getOmnidexSets("achievements");
  let omniDone = 0;
  for (let i = 0; i < nonAchKeys.length; i++) {
    if (state.owned[`col-${nonAchKeys[i]}`]) omniDone++;
  }
  let omniTotal = nonAchKeys.length;
  if (achSets) {
    const ast = getAchCatStats(achSets);
    omniTotal += ast.totalStages;
    omniDone += ast.doneStages;
  }
  const customArr = Object.values(state.custom).flat();
  const customDone = customArr.filter(x => x && x.done).length;
  const tracked = flowerTotal + omniTotal + customArr.length;
  const collected = flowerDone + omniDone + customDone;
  const ratio = tracked ? collected / tracked : 0;
  const pct = Math.round(ratio * 100);
  return { flowerTotal, flowerDone, tracked, collected, ratio, pct };
}
