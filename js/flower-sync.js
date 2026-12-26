/* ----------------------------------------------------------
   Flower Breeding <-> Plants Omnidex Auto-Sync
---------------------------------------------------------- */
let _flowerPlantIdMap = null;

function slugifyFlowerToken(str) {
  return String(str || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getFlowerColorSlugForSync(speciesSlug, colorName) {
  if (typeof FLOWER_COLOR_SLUG === "object" && FLOWER_COLOR_SLUG) {
    const exact = FLOWER_COLOR_SLUG[`${speciesSlug}:${colorName}`] || FLOWER_COLOR_SLUG[colorName];
    if (exact) return exact;
  }
  return slugifyFlowerToken(colorName);
}

function resolveFlowerPlantSet(plants, si) {
  const spEn = String(flowerData[si]?.[1] || "").toLowerCase();
  const spRu = String(flowerData[si]?.[0] || "").toLowerCase();
  const spSlug = String(FLOWER_META[si]?.[0] || "").toLowerCase();
  const spSlugWords = spSlug.replace(/-/g, " ");
  return plants.find(set => {
    const en = String(set.en || "").toLowerCase();
    const ru = String(set.ru || "").toLowerCase();
    if (en === spEn || en === spSlugWords) return true;
    if (spSlug === "purple-stock" && (en === "purple stock" || en === "stock")) return true;
    return spRu && ru === spRu;
  }) || null;
}

function getFlowerPlantMap() {
  if (_flowerPlantIdMap) return _flowerPlantIdMap;
  const plants = window.OMNIDEX_DATA && Array.isArray(window.OMNIDEX_DATA.plants)
    ? window.OMNIDEX_DATA.plants
    : null;
  if (!plants || typeof flowerData === "undefined" || typeof FLOWER_META === "undefined") {
    return null;
  }

  const map = Object.create(null);
  const aliasPairs = [
    ["purple", "violet"],
    ["pink", "rose-pink"]
  ];

  flowerData.forEach((_, si) => {
    const set = resolveFlowerPlantSet(plants, si);
    if (!set || !Array.isArray(set.items)) return;
    const setEnLower = String(set.en || "").toLowerCase();
    const spEnLower = String(flowerData[si]?.[1] || "").toLowerCase();
    const suffixes = [setEnLower, spEnLower, "stock", "purple stock"]
      .filter(Boolean)
      .sort((a, b) => b.length - a.length);

    set.items.forEach(item => {
      const itemId = item?.[0];
      const itemEn = String(item?.[2] || "").trim().toLowerCase();
      if (!itemId || !itemEn) return;

      let colorPart = itemEn;
      for (const suf of suffixes) {
        if (itemEn.endsWith(" " + suf)) {
          colorPart = itemEn.slice(0, -(suf.length + 1));
          break;
        }
      }
      const cSlug = slugifyFlowerToken(colorPart);
      if (!cSlug) return;
      map[`${si}:${cSlug}`] = itemId;

      aliasPairs.forEach(([a, b]) => {
        if (cSlug === a && !map[`${si}:${b}`]) map[`${si}:${b}`] = itemId;
        if (cSlug === b && !map[`${si}:${a}`]) map[`${si}:${a}`] = itemId;
      });
    });
  });

  _flowerPlantIdMap = map;
  return map;
}

function getPlantIdForFlowerColor(si, colorSlug) {
  const map = getFlowerPlantMap();
  if (!map || !colorSlug) return null;
  return map[`${si}:${colorSlug}`] || null;
}

function setFlowerOwnedKey(key, owned) {
  const next = !!owned;
  state.owned[key] = next;

  const recipeMatch = /^fl-(\d+)-(\d+)$/.exec(key);
  if (recipeMatch) {
    const si = Number(recipeMatch[1]);
    const j = Number(recipeMatch[2]);
    const recipes = flowerData[si]?.[3];
    const resultColor = recipes?.[j]?.[2];
    if (!resultColor) return;
    const speciesSlug = FLOWER_META[si]?.[0] || "";
    const cSlug = getFlowerColorSlugForSync(speciesSlug, resultColor);
    const plantId = getPlantIdForFlowerColor(si, cSlug);
    if (!plantId) return;

    if (next) {
      state.owned[plantId] = true;
    } else {
      const anyOtherOwned = recipes.some((r, rj) => rj !== j && r[2] === resultColor && !!state.owned[`fl-${si}-${rj}`]);
      if (!anyOtherOwned) state.owned[plantId] = false;
    }
    return;
  }

  const baseMatch = /^flb-(\d+)-([a-z0-9-]+)$/.exec(key);
  if (baseMatch) {
    const si = Number(baseMatch[1]);
    const cSlug = baseMatch[2];
    const plantId = getPlantIdForFlowerColor(si, cSlug);
    if (plantId) state.owned[plantId] = next;
  }
}
