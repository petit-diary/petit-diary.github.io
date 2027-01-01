function swatchHtml(colorName, large, slug) {
  const bg = COLOR_SWATCH[`${slug}:${colorName}`] || COLOR_SWATCH[colorName] || "#6f6f75";
  const cls = large ? "swatch-lg" : "swatch";
  return `<span class="${cls}" style="background:${bg}" aria-hidden="true"></span>`;
}

function flowerIconUrl(slug, colorName) {
  const colorSlug = COLOR_SLUG[`${slug}:${colorName}`] || COLOR_SLUG[colorName];
  return colorSlug ? `assets/flowers/${slug}-${colorSlug}.webp` : "";
}

function variantIconHtml(slug, colorName, large, gen) {
  const genCls = gen !== undefined ? ` gen-${Math.min(gen, 3)}` : "";
  const cls = (large ? "result-icon" : "chip-icon") + genCls;
  const url = flowerIconUrl(slug, colorName);
  const img = url
    ? `<img src="${url}" alt="" loading="lazy" onload="this.style.opacity='1';if(this.previousElementSibling)this.previousElementSibling.remove()" onerror="this.remove()">`
    : "";
  return `<span class="${cls}" aria-hidden="true">${swatchHtml(colorName, large, slug)}${img}</span>`;
}

function getRecipeSteps(recipes) {
  const produced = new Set(recipes.map(r => r[2]));
  const colorGen = new Map();
  for (const [p1, p2] of recipes) {
    if (!produced.has(p1)) colorGen.set(p1, 0);
    if (!produced.has(p2)) colorGen.set(p2, 0);
  }
  const steps = new Array(recipes.length).fill(1);
  for (let pass = 0; pass < recipes.length + 1; pass++) {
    let changed = false;
    for (let j = 0; j < recipes.length; j++) {
      const [p1, p2, res] = recipes[j];
      const g1 = colorGen.has(p1) ? colorGen.get(p1) : 0;
      const g2 = colorGen.has(p2) ? colorGen.get(p2) : 0;
      const st = Math.max(g1, g2) + 1;
      if (steps[j] !== st) { steps[j] = st; changed = true; }
      const prev = colorGen.get(res);
      if (prev === undefined || st < prev) { colorGen.set(res, st); changed = true; }
    }
    if (!changed) break;
  }
  return { steps, colorGen };
}

function flowerSpeciesMatchesQuery(ruName, enName, region, q) {
  return !q ||
    ruName.toLowerCase().includes(q) ||
    enName.toLowerCase().includes(q) ||
    region.toLowerCase().includes(q) ||
    tr(region).toLowerCase().includes(q);
}

function flowerRecipeMatchesQuery(recipe, slug, q) {
  return recipe.some(c => c.toLowerCase().includes(q) || trColor(slug, c).toLowerCase().includes(q));
}

function getFlowerStepMeta(step) {
  const title = step === 1 ? t("Step 1 · From base") : (step === 2 ? t("Step 2 · Rare") : t("Step 3 · Stellar"));
  const reverts = step === 1 ? 7 : (step === 2 ? 6 : 5);
  return { title, reverts };
}

function renderFlowerCardHtml({ i, j, r, step, slug, displayName, region, colorGen }, showSpecies) {
  const id = `fl-${i}-${j}`;
  const done = !!state.owned[id];
  const g1 = colorGen.has(r[0]) ? colorGen.get(r[0]) : 0;
  const g2 = colorGen.has(r[1]) ? colorGen.get(r[1]) : 0;
  const gRes = Math.min(step, 3);
  const p1 = trColor(slug, r[0]);
  const p2 = trColor(slug, r[1]);
  const res = trColor(slug, r[2]);
  const stepTag = step === 1 ? t("2nd Gen") : (step === 2 ? t("Rare") : t("Stellar"));
  const stepTagCls = step === 1 ? "tag-step-1" : (step === 2 ? "tag-step-2" : "tag-step-3");
  return `
    <label class="recipe-card tier-${gRes} ${done ? "done" : ""}" data-recipe-card="${id}">
      <div class="recipe-top">
        <span class="recipe-check">
          <input type="checkbox" data-fl-id="${id}" data-species-idx="${i}" data-tier-idx="${gRes}" ${done ? "checked" : ""}>
          <span>${esc(t("Obtained"))}</span>
        </span>
        <span class="recipe-top-right">
          ${step >= 2 ? `<button type="button" class="recipe-path-btn" data-plan-sp="${i}" data-plan-col="${esc(r[2])}" data-plan-j="${j}">${esc(t("Path"))}</button>` : ""}
          <span class="tag ${stepTagCls}">${esc(stepTag)}</span>
        </span>
      </div>
      <div class="recipe-formula">
        <span title="${esc(p1)}">${variantIconHtml(slug, r[0], false, g1)}</span>
        <span class="op" aria-hidden="true">×</span>
        <span title="${esc(p2)}">${variantIconHtml(slug, r[1], false, g2)}</span>
        <span class="recipe-arrow" aria-hidden="true">→</span>
        <span title="${esc(res)}">${variantIconHtml(slug, r[2], true, gRes)}</span>
        <span class="recipe-lbl">${esc(p1)}</span>
        <span aria-hidden="true"></span>
        <span class="recipe-lbl">${esc(p2)}</span>
        <span aria-hidden="true"></span>
        <span class="recipe-lbl is-res">${esc(res)}${showSpecies ? `<small class="recipe-lbl-sub">${esc(displayName)}</small>` : ""}</span>
      </div>
    </label>
  `;
}

function renderFlowerListHtml() {
  const q = flowerQuery.trim().toLowerCase();
  const blocks = [];

  if (flowerSort === "az" || flowerSort === "todoFirst" || flowerSort === "doneFirst") {
    const flatItems = [];
    flowerData.forEach((f, i) => {
      const [ruName, enName, region, recipes] = f;
      const [slug] = FLOWER_META[i];
      if (flowerRegion && region !== flowerRegion) return;
      const displayName = pickText(ruName, enName);
      const speciesMatches = flowerSpeciesMatchesQuery(ruName, enName, region, q);
      const { steps: recipeSteps, colorGen } = getRecipeSteps(recipes);

      recipes.forEach((r, j) => {
        const tier = Math.min(recipeSteps[j], 3);
        const done = !!state.owned[`fl-${i}-${j}`];
        if (flowerTier && tier !== flowerTier) return;
        if (flowerStatus === "todo" && done) return;
        if (flowerStatus === "done" && !done) return;
        if (!speciesMatches && !flowerRecipeMatchesQuery(r, slug, q)) return;
        flatItems.push({ i, j, r, step: recipeSteps[j], slug, displayName, region, colorGen, done, resName: trColor(slug, r[2]) });
      });
    });
    const loc = language === "en" ? "en" : "ru";
    flatItems.sort((a, b) => {
      if (flowerSort === "todoFirst" && a.done !== b.done) return a.done ? 1 : -1;
      if (flowerSort === "doneFirst" && a.done !== b.done) return a.done ? -1 : 1;
      const sc = a.displayName.localeCompare(b.displayName, loc);
      if (sc !== 0) return sc;
      return a.resName.localeCompare(b.resName, loc);
    });
    if (!flatItems.length) {
      return `<div class="card"><div class="empty" style="border:0;padding:20px 0">${esc(t("No matching entries"))}</div></div>`;
    }
    const doneCnt = flatItems.filter(x => x.done).length;
    const ratio = flatItems.length ? doneCnt / flatItems.length : 0;
    const title = flowerSort === "az" ? t("Alphabetical A→Z") : (flowerSort === "todoFirst" ? t("Missing first") : t("Collected first"));
    return `
      <article class="species-card">
        <div class="species-head">
          <div class="species-id">
            <div>
              <h3 class="species-name">${esc(title)}</h3>
              <div class="species-meta"><span class="num">${flatItems.length} ${esc(t("recipes"))}</span></div>
            </div>
          </div>
          <div class="species-prog">
            <div class="mini-bar"><i style="transform:scaleX(${ratio})"></i></div>
            <span class="species-count num ${doneCnt === flatItems.length ? "complete" : ""}">${doneCnt} / ${flatItems.length}</span>
          </div>
        </div>
        <div class="recipe-grid">
          ${flatItems.map(item => renderFlowerCardHtml(item, true)).join("")}
        </div>
      </article>
    `;
  }

  if (flowerSort === "tierAsc" || flowerSort === "tierDesc") {
    const tierBuckets = new Map([[1, []], [2, []], [3, []]]);
    const tierTotals = new Map([[1, { done: 0, total: 0 }], [2, { done: 0, total: 0 }], [3, { done: 0, total: 0 }]]);

    flowerData.forEach((f, i) => {
      const [ruName, enName, region, recipes] = f;
      const [slug] = FLOWER_META[i];
      if (flowerRegion && region !== flowerRegion) return;
      const displayName = pickText(ruName, enName);
      const speciesMatches = flowerSpeciesMatchesQuery(ruName, enName, region, q);
      const { steps: recipeSteps, colorGen } = getRecipeSteps(recipes);

      recipes.forEach((r, j) => {
        const tier = Math.min(recipeSteps[j], 3);
        const done = !!state.owned[`fl-${i}-${j}`];
        const tt = tierTotals.get(tier);
        if (tt) {
          tt.total++;
          if (done) tt.done++;
        }
        if (flowerTier && tier !== flowerTier) return;
        if (flowerStatus === "todo" && done) return;
        if (flowerStatus === "done" && !done) return;
        if (!speciesMatches && !flowerRecipeMatchesQuery(r, slug, q)) return;
        tierBuckets.get(tier).push({ i, j, r, step: recipeSteps[j], slug, displayName, region, colorGen });
      });
    });

    const tierOrder = flowerSort === "tierDesc" ? [3, 2, 1] : [1, 2, 3];
    for (const tier of tierOrder) {
      const items = tierBuckets.get(tier);
      if (!items.length) continue;
      const tt = tierTotals.get(tier);
      const ratio = tt.total ? tt.done / tt.total : 0;
      const { title: stepTitle, reverts } = getFlowerStepMeta(tier);
      blocks.push(`
        <article class="species-card" data-tier-card="${tier}">
          <div class="species-head">
            <div class="species-id">
              <span class="breed-legend-dot gen-${tier}" style="width:18px;height:18px" aria-hidden="true"></span>
              <div>
                <h3 class="species-name">${esc(stepTitle)}</h3>
                <div class="species-meta">
                  <span class="num">${items.length} ${esc(t("recipes"))}</span>
                  <span>·</span>
                  <span class="num">${esc(t("reverts: {n}×", { n: reverts }))}</span>
                </div>
              </div>
            </div>
            <div class="species-prog">
              <div class="mini-bar"><i style="transform:scaleX(${ratio})"></i></div>
              <span class="species-count num ${tt.done === tt.total && tt.total > 0 ? "complete" : ""}" data-tier-badge="${tier}">${tt.done} / ${tt.total}</span>
              <button type="button" class="btn btn-sm" data-toggle-tier="${tier}">${esc(tt.done === tt.total && tt.total > 0 ? t("Clear") : t("Mark all"))}</button>
            </div>
          </div>
          <div class="recipe-grid">
            ${items.map(item => renderFlowerCardHtml(item, true)).join("")}
          </div>
        </article>
      `);
    }

    return blocks.join("") || `<div class="card"><div class="empty" style="border:0;padding:20px 0">${esc(t("No matching entries"))}</div></div>`;
  }

  flowerData.forEach((f, i) => {
    const [ruName, enName, region, recipes] = f;
    const [slug, shape, stroke, , defaultColor] = FLOWER_META[i];
    if (flowerRegion && region !== flowerRegion) return;

    const speciesMatches = flowerSpeciesMatchesQuery(ruName, enName, region, q);

    const { steps: recipeSteps, colorGen } = getRecipeSteps(recipes);
    const visibleRecipes = recipes.map((r, j) => ({ r, j, step: recipeSteps[j] })).filter(({ r, j, step }) => {
      const id = `fl-${i}-${j}`;
      const done = !!state.owned[id];
      if (flowerTier && Math.min(step, 3) !== flowerTier) return false;
      if (flowerStatus === "todo" && done) return false;
      if (flowerStatus === "done" && !done) return false;
      if (speciesMatches) return true;
      return flowerRecipeMatchesQuery(r, slug, q);
    });

    if (!visibleRecipes.length) return;

    const doneCount = recipes.filter((_, j) => !!state.owned[`fl-${i}-${j}`]).length;
    const ratio = recipes.length ? doneCount / recipes.length : 0;
    const displayName = language === "en" ? enName : ruName;
    const subName = language === "en" ? ruName : enName;

    const byStep = new Map();
    for (const item of visibleRecipes) {
      if (!byStep.has(item.step)) byStep.set(item.step, []);
      byStep.get(item.step).push(item);
    }
    const sortedSteps = [...byStep.keys()].sort((a, b) => a - b);

    const stepsHtml = sortedSteps.map(step => {
      const stepItems = byStep.get(step);
      const { title: stepTitle, reverts } = getFlowerStepMeta(step);
      return `
        <div class="breed-step step-${Math.min(step, 3)}">
          <div class="breed-step-head">
            <span class="breed-step-title">
              <span class="breed-step-dot" aria-hidden="true"></span>
              ${esc(stepTitle)}
            </span>
            <span class="breed-step-meta">${esc(t("reverts: {n}×", { n: reverts }))}</span>
          </div>
          <div class="recipe-grid">
            ${stepItems.map(({ r, j }) => renderFlowerCardHtml({ i, j, r, step, slug, displayName, region, colorGen }, false)).join("")}
          </div>
        </div>
      `;
    }).join("");

    blocks.push(`
      <article class="species-card" data-species="${i}">
        <div class="species-head">
          <div class="species-id">
            <div class="flower-thumb">
              ${flowerFallbackSvg(shape, stroke)}
              <img src="assets/flowers/${slug}-${defaultColor}.webp" alt="${esc(displayName)}" loading="lazy"
                   onload="this.style.opacity='1';if(this.previousElementSibling)this.previousElementSibling.remove()"
                   onerror="this.remove()">
            </div>
            <div>
              <h3 class="species-name">${esc(displayName)}</h3>
              <div class="species-meta">
                <span>${esc(subName)}</span>
                <span>·</span>
                <span>${esc(tr(region))}</span>
                <span>·</span>
                <span class="num">${recipes.length} ${esc(t("recipes"))}</span>
              </div>
            </div>
          </div>
          <div class="species-prog">
            <div class="mini-bar"><i style="transform:scaleX(${ratio})"></i></div>
            <span class="species-count num ${doneCount === recipes.length ? "complete" : ""}" data-species-badge="${i}">${doneCount} / ${recipes.length}</span>
            <button type="button" class="btn btn-sm" data-toggle-species="${i}">${esc(doneCount === recipes.length ? t("Clear") : t("Mark all"))}</button>
          </div>
        </div>

        <div class="breed-steps">${stepsHtml}</div>
      </article>
    `);
  });

  return blocks.join("") || `<div class="card"><div class="empty" style="border:0;padding:20px 0">${esc(t("No matching entries"))}</div></div>`;
}

let plannerSpeciesIdx = 6;
let plannerTargetColor = "__all__";
const loadedFlowerIcons = new Set();

function refreshFlowerTopProg() {
  const flowerTotal = flowerData.reduce((n, f) => n + f[3].length, 0);
  const flowerDone = flowerData.reduce((n, f, i) => n + f[3].filter((_, j) => !!state.owned[`fl-${i}-${j}`]).length, 0);
  const ratio = flowerTotal ? flowerDone / flowerTotal : 0;
  const txt = document.getElementById("flowerProgText");
  const bar = document.getElementById("flowerProgBar");
  const pct = document.getElementById("flowerProgPct");
  if (txt) txt.textContent = `${flowerDone} / ${flowerTotal}`;
  if (bar) bar.style.transform = `scaleX(${ratio})`;
  if (pct) pct.textContent = `${Math.round(ratio * 100)}%`;
}

function getPlannerHybrids(si) {
  const f = flowerData[si];
  if (!f) return [];
  const { steps } = getRecipeSteps(f[3]);
  const map = new Map();
  f[3].forEach((r, j) => {
    const st = Math.min(steps[j] || 1, 3);
    const done = !!state.owned[`fl-${si}-${j}`];
    const prev = map.get(r[2]);
    if (!prev) map.set(r[2], { color: r[2], step: st, done });
    else {
      if (st > prev.step) prev.step = st;
      if (done) prev.done = true;
    }
  });
  return [...map.values()].sort((a, b) => b.step - a.step);
}

function solveAllBreedingPaths(si, targetColor) {
  const f = flowerData[si];
  if (!f) return { paths: [], colorGen: new Map() };
  const recipes = f[3];
  const { steps, colorGen } = getRecipeSteps(recipes);
  const byOut = new Map();
  recipes.forEach((r, j) => {
    if (!byOut.has(r[2])) byOut.set(r[2], []);
    byOut.get(r[2]).push({ j, p1: r[0], p2: r[1], res: r[2], step: Math.min(steps[j] || 1, 3) });
  });

  const CAP = 12;
  function resolveAll(color, visiting) {
    const opts = byOut.get(color);
    if (!opts || !opts.length || visiting.has(color)) {
      return [{ baseSeeds: new Set([color]), needMap: new Map(), finalOpt: null }];
    }
    const nextVis = new Set(visiting);
    nextVis.add(color);
    const seen = new Set();
    const out = [];
    for (const opt of opts) {
      const p1Paths = resolveAll(opt.p1, nextVis);
      const p2Paths = opt.p2 === opt.p1 ? [null] : resolveAll(opt.p2, nextVis);
      for (const r1 of p1Paths) {
        for (const r2Raw of p2Paths) {
          const r2 = r2Raw === null ? r1 : r2Raw;
          const needMap = new Map();
          const baseSeeds = new Set();
          r1.baseSeeds.forEach(s => baseSeeds.add(s));
          r2.baseSeeds.forEach(s => baseSeeds.add(s));
          r1.needMap.forEach((v, k) => needMap.set(k, v));
          r2.needMap.forEach((v, k) => needMap.set(k, v));
          needMap.set(opt.j, opt);
          const sig = [...needMap.keys()].sort((a, b) => a - b).join(",") + "|" + opt.j;
          if (seen.has(sig)) continue;
          seen.add(sig);
          out.push({ baseSeeds, needMap, finalOpt: opt });
          if (out.length >= CAP) break;
        }
        if (out.length >= CAP) break;
      }
      if (out.length >= CAP) break;
    }
    return out.length ? out : [{ baseSeeds: new Set([color]), needMap: new Map(), finalOpt: null }];
  }

  const rawPaths = resolveAll(targetColor, new Set());
  const paths = rawPaths.map(p => ({
    baseSeeds: p.baseSeeds,
    steps: [...p.needMap.values()].sort((a, b) => a.step - b.step || a.j - b.j),
    finalOpt: p.finalOpt
  })).sort((a, b) =>
    a.steps.length - b.steps.length ||
    a.baseSeeds.size - b.baseSeeds.size ||
    ((a.finalOpt?.j ?? 0) - (b.finalOpt?.j ?? 0))
  );
  return { paths, colorGen };
}

// Top-down pedigree layouts for all 13 species (nodes: [id, color, x, y, gen, recipeIdx, isCopy?], edges: [p1Id, p2Id, childId, recipeIdx])
const BREED_TREES = [
  // 0: Маргаритка (Daisy)
  {
    nodes: [
      ["w", "Белый", 0, 0, 0],
      ["y", "Жёлтый", 1, 0, 0],
      ["t1", "Бирюзовый", 2, 0, 0],
      ["t2", "Бирюзовый", 3, 0, 0],
      ["pp", "Бледно-розовый", 0.5, 1, 1, 0],
      ["az", "Лазурный", 2.5, 1, 1, 1],
      ["am", "Аметистовый", 1.5, 2, 2, 2]
    ],
    edges: [
      ["w", "y", "pp", 0],
      ["t1", "t2", "az", 1],
      ["pp", "az", "am", 2]
    ]
  },
  // 1: Подсолнух (Sunflower)
  {
    nodes: [
      ["r", "Красный", 0, 0, 0],
      ["y", "Жёлтый", 1, 0, 0],
      ["g1", "Зелёный", 2, 0, 0],
      ["g2", "Зелёный", 3, 0, 0],
      ["fo", "Огненно-оранжевый", 0.5, 1, 1, 0],
      ["cy", "Кремово-жёлтый", 2.5, 1, 1, 1],
      ["pp", "Бледно-розовый", 1.5, 2, 2, 2]
    ],
    edges: [
      ["r", "y", "fo", 0],
      ["g1", "g2", "cy", 1],
      ["fo", "cy", "pp", 2]
    ]
  },
  // 2: Лилия (Lily)
  {
    nodes: [
      ["w", "Белый", 0, 0, 0],
      ["y", "Жёлтый", 1, 0, 0],
      ["t1", "Бирюзовый", 2, 0, 0],
      ["t2", "Бирюзовый", 3, 0, 0],
      ["su", "Солнечный", 0.5, 1, 1, 0],
      ["dp1", "Сумеречно-пурпурный", 2.5, 1, 1, 1],
      ["dp2", "Сумеречно-пурпурный", 3.6, 1, 1, 1, true],
      ["bv", "Бархатно-чёрный", 3.05, 2, 2, 2]
    ],
    edges: [
      ["w", "y", "su", 0],
      ["t1", "t2", "dp1", 1],
      ["dp1", "dp2", "bv", 2]
    ]
  },
  // 3: Протея (King Protea)
  {
    nodes: [
      ["w", "Белый", 0, 0, 0],
      ["pu", "Фиолетовый", 1, 0, 0],
      ["r1", "Красный", 2, 0, 0],
      ["r2", "Красный", 3, 0, 0],
      ["cp", "Кремово-персиковый", 0.5, 1, 1, 0],
      ["te1", "Чайный", 2.5, 1, 1, 1],
      ["te2", "Чайный", 3.6, 1, 1, 1, true],
      ["df", "Сумеречно-огненный", 3.05, 2, 2, 2]
    ],
    edges: [
      ["w", "pu", "cp", 0],
      ["r1", "r2", "te1", 1],
      ["te1", "te2", "df", 2]
    ]
  },
  // 4: Чайная роза (Mooncycle Rose)
  {
    nodes: [
      ["t1", "Бирюзовый", 0, 0, 0],
      ["t2", "Бирюзовый", 1, 0, 0],
      ["bl", "Синий", 2, 0, 0],
      ["pk", "Розовый", 3, 0, 0],
      ["cy", "Кремово-жёлтый", 0.5, 1, 1, 0],
      ["dp1", "Сумеречно-пурпурный", 2.5, 1, 1, 1],
      ["dp2", "Сумеречно-пурпурный", 3.6, 1, 1, 1, true],
      ["bv", "Бархатно-чёрный", 3.05, 2, 2, 2]
    ],
    edges: [
      ["t1", "t2", "cy", 0],
      ["bl", "pk", "dp1", 1],
      ["dp1", "dp2", "bv", 2]
    ]
  },
  // 5: Амариллис (Amaryllis)
  {
    nodes: [
      ["w", "Белый", 0, 0, 0],
      ["r", "Красный", 1, 0, 0],
      ["o1", "Оранжевый", 2, 0, 0],
      ["o2", "Оранжевый", 3, 0, 0],
      ["cp", "Кремово-персиковый", 0.5, 1, 1, 0],
      ["cy1", "Канареечно-жёлтый", 2.5, 1, 1, 1],
      ["cy2", "Канареечно-жёлтый", 3.6, 1, 1, 1, true],
      ["az", "Лазурный", 3.05, 2, 2, 2]
    ],
    edges: [
      ["w", "r", "cp", 0],
      ["o1", "o2", "cy1", 1],
      ["cy1", "cy2", "az", 2]
    ]
  },
  // 6: Колокольчик (Bellflower)
  {
    nodes: [
      ["w1", "Белый", 0, 0, 0],
      ["w2", "Белый", 1, 0, 0],
      ["y2", "Жёлтый", 2, 0, 0],
      ["t1", "Бирюзовый", 3, 0, 0],
      ["lp", "Светло-розовый", 0.5, 1, 1, 0],
      ["y1", "Жёлтый", 1.5, 1, 0],
      ["rp2", "Нежно-розовый", 0, 2, 2, 1, true],
      ["rp1", "Нежно-розовый", 1, 2, 2, 1],
      ["sb", "Небесно-голубой", 2.5, 2, 1, 2],
      ["st1", "Звёздный", 0.5, 3, 3, 3],
      ["st2", "Звёздный", 1.75, 3, 3, 4]
    ],
    edges: [
      ["w1", "w2", "lp", 0],
      ["y2", "t1", "sb", 2],
      ["lp", "y1", "rp1", 1],
      ["rp2", "rp1", "st1", 3],
      ["rp1", "sb", "st2", 4]
    ]
  },
  // 7: Георгин (Dwarf Dahlia)
  {
    nodes: [
      ["t1", "Бирюзовый", 0, 0, 0],
      ["y1", "Жёлтый", 1, 0, 0],
      ["y2", "Жёлтый", 2, 0, 0],
      ["o1", "Оранжевый", 3, 0, 0],
      ["cr", "Кремово-жёлтый", 0.5, 1, 1, 1],
      ["pp1", "Бледно-розовый", 1.5, 1, 1, 0, true],
      ["pp2", "Бледно-розовый", 2.5, 1, 1, 0],
      ["cp", "Кремово-персиковый", 1.0, 2, 2, 3],
      ["am", "Ярко-малиновый", 2.0, 2, 2, 2]
    ],
    edges: [
      ["t1", "y1", "cr", 1],
      ["y2", "o1", "pp2", 0],
      ["cr", "pp1", "cp", 3],
      ["pp1", "pp2", "am", 2]
    ]
  },
  // 8: Фиалка (Stock)
  {
    nodes: [
      ["pu1", "Фиолетовый", 0, 0, 0],
      ["pk1", "Розовый", 1, 0, 0],
      ["pk2", "Розовый", 2, 0, 0],
      ["t1", "Бирюзовый", 3, 0, 0],
      ["cr", "Пунцовый", 0.5, 1, 1, 0],
      ["pu2", "Фиолетовый", 1.5, 1, 0],
      ["mp2", "Полуночно-пурпурный", 0, 2, 2, 1, true],
      ["mp1", "Полуночно-пурпурный", 1, 2, 2, 1],
      ["ly", "Светло-жёлтый", 2.5, 2, 1, 2],
      ["vs", "Бархатно-дымчатый", 0.5, 3, 3, 3],
      ["st", "Звёздный", 1.75, 3, 3, 4]
    ],
    edges: [
      ["pu1", "pk1", "cr", 0],
      ["pk2", "t1", "ly", 2],
      ["pu2", "cr", "mp1", 1],
      ["mp2", "mp1", "vs", 3],
      ["mp1", "ly", "st", 4]
    ]
  },
  // 9: Канна (Canna)
  {
    nodes: [
      ["r", "Красный", 0, 0, 0],
      ["o", "Оранжевый", 1, 0, 0],
      ["y1", "Жёлтый", 2, 0, 0],
      ["y2", "Жёлтый", 3, 0, 0],
      ["sf1", "Шафрановый", 2.5, 1, 1, 1],
      ["sf2", "Шафрановый", 3.55, 1, 1, 1, true],
      ["cp", "Кремово-персиковый", 0.5, 2, 1, 0],
      ["jg", "Нефритово-золотой", 3.0, 2, 2, 2],
      ["ch", "Цвет шампань", 1.75, 3, 3, 3]
    ],
    edges: [
      ["r", "o", "cp", 0],
      ["y1", "y2", "sf1", 1],
      ["sf1", "sf2", "jg", 2],
      ["cp", "jg", "ch", 3]
    ]
  },
  // 10: Портулак (Moss Rose)
  {
    nodes: [
      ["w1", "Белый", 0, 0, 0],
      ["pu1", "Фиолетовый", 1, 0, 0],
      ["y1", "Жёлтый", 2.5, 0, 0],
      ["pu2", "Фиолетовый", 3.5, 0, 0],
      ["cr", "Пунцовый", 0.5, 1, 1, 0],
      ["w2", "Белый", 1.5, 1, 0],
      ["fo", "Огненно-оранжевый", 3.0, 1, 1, 2],
      ["cp2", "Кремово-персиковый", 0, 2, 2, 1, true],
      ["cp1", "Кремово-персиковый", 1, 2, 2, 1],
      ["y2", "Жёлтый", 2.1, 2, 0],
      ["sp", "Закатно-розовый", 0.5, 3, 3, 3],
      ["sc", "Закатно-багряный", 1.55, 3, 3, 4]
    ],
    edges: [
      ["w1", "pu1", "cr", 0],
      ["y1", "pu2", "fo", 2],
      ["w2", "cr", "cp1", 1],
      ["cp2", "cp1", "sp", 3],
      ["y2", "cp1", "sc", 4]
    ]
  },
  // 11: Агапантус (Agapanthus)
  {
    nodes: [
      ["w1", "Белый", 0, 0, 0],
      ["bl", "Синий", 1, 0, 0],
      ["w3", "Белый", 2.3, 0, 0],
      ["pu1", "Фиолетовый", 3.3, 0, 0],
      ["bi", "Сине-белый", 0.5, 1, 1, 0],
      ["w2", "Белый", 1.5, 1, 0],
      ["cp", "Кремово-персиковый", 2.8, 1, 1, 2],
      ["pu2", "Фиолетовый", 3.8, 1, 0],
      ["bb", "Нежно-синий", 1.0, 2, 2, 1],
      ["bv", "Бархатно-чёрный", 3.3, 2, 2, 3]
    ],
    edges: [
      ["w1", "bl", "bi", 0],
      ["bi", "w2", "bb", 1],
      ["w3", "pu1", "cp", 2],
      ["cp", "pu2", "bv", 3]
    ]
  },
  // 12: Горицвет (Winter Adonis)
  {
    nodes: [
      ["w1", "Белый", 0, 0, 0],
      ["o", "Оранжевый", 1, 0, 0],
      ["w4", "Белый", 2.5, 0, 0],
      ["r", "Красный", 3.5, 0, 0],
      ["cy", "Кремово-жёлтый", 0.5, 1, 1, 0],
      ["w2", "Белый", 1.5, 1, 0],
      ["cp", "Кремово-персиковый", 3.0, 1, 1, 3],
      ["sky", "Голубой", 1.0, 2, 2, 1],
      ["w3", "Белый", 2.0, 2, 0],
      ["sw", "Белоснежный", 1.5, 3, 3, 2]
    ],
    edges: [
      ["w1", "o", "cy", 0],
      ["w4", "r", "cp", 3],
      ["w2", "cy", "sky", 1],
      ["w3", "sky", "sw", 2]
    ]
  }
];

function getTargetHighlight(si, targetColor) {
  if (!targetColor || targetColor === "__all__") return null;
  const { paths } = solveAllBreedingPaths(si, targetColor);
  const hiBases = new Set();
  const hiRecipes = new Set();
  const hiColors = new Set([targetColor]);
  paths.forEach(p => {
    p.baseSeeds.forEach(b => { hiBases.add(b); hiColors.add(b); });
    p.steps.forEach(s => { hiRecipes.add(s.j); hiColors.add(s.res); });
  });
  return { hiBases, hiRecipes, hiColors, targetColor };
}

function getPlannerSpeciesKeys(si) {
  const f = flowerData[si];
  const tree = BREED_TREES[si];
  const [slug] = FLOWER_META[si] || [""];
  const recipeKeys = f ? f[3].map((_, j) => `fl-${si}-${j}`) : [];
  const baseSet = new Set();
  if (tree) {
    tree.nodes.forEach(n => {
      if (n[5] === undefined || n[5] === null) {
        const color = n[1];
        const baseColorSlug = COLOR_SLUG[`${slug}:${color}`] || COLOR_SLUG[color] || color;
        baseSet.add(`flb-${si}-${baseColorSlug}`);
      }
    });
  }
  const baseKeys = [...baseSet];
  return { recipeKeys, baseKeys, allKeys: [...baseKeys, ...recipeKeys] };
}

function getBtreeAncestorKeys(si, startNodeId) {
  const tree = BREED_TREES[si];
  const f = flowerData[si];
  const [slug] = FLOWER_META[si] || [""];
  if (!tree || !startNodeId) return { sameColorRecipeKeys: [], recipeKeys: [], baseKeys: [] };
  const nodeById = new Map(tree.nodes.map(n => [n[0], n]));
  const startNode = nodeById.get(startNodeId);
  const targetColor = startNode?.[1];
  if (!targetColor) return { sameColorRecipeKeys: [], recipeKeys: [], baseKeys: [] };

  const sameColorSet = new Set();
  if (f && Array.isArray(f[3])) {
    f[3].forEach((r, j) => {
      if (r[2] === targetColor) sameColorSet.add(`fl-${si}-${j}`);
    });
  }

  const ancestorRecipes = new Set();
  const ancestorBases = new Set();
  const visited = new Set([startNodeId]);
  const queue = [startNodeId];
  while (queue.length) {
    const nid = queue.shift();
    const cur = nodeById.get(nid);
    if (!cur) continue;
    const incoming = tree.edges.filter(([,, childId, ri]) =>
      childId === nid || (nid !== startNodeId && cur[5] !== undefined && cur[5] !== null && ri === cur[5])
    );
    for (const [p1Id, p2Id] of incoming) {
      for (const pid of [p1Id, p2Id]) {
        const pNode = nodeById.get(pid);
        if (!pNode) continue;
        if (pNode[5] !== undefined && pNode[5] !== null) {
          const rKey = `fl-${si}-${pNode[5]}`;
          if (!sameColorSet.has(rKey)) ancestorRecipes.add(rKey);
        } else {
          ancestorBases.add(`flb-${si}-${COLOR_SLUG[`${slug}:${pNode[1]}`] || COLOR_SLUG[pNode[1]] || pNode[1]}`);
        }
        if (!visited.has(pid)) {
          visited.add(pid);
          queue.push(pid);
        }
      }
    }
  }

  return {
    sameColorRecipeKeys: [...sameColorSet],
    recipeKeys: [...ancestorRecipes],
    baseKeys: [...ancestorBases]
  };
}

function renderBreedPlannerBody() {
  const f = flowerData[plannerSpeciesIdx];
  const tree = BREED_TREES[plannerSpeciesIdx];
  if (!f || !tree) return "";
  const [slug] = FLOWER_META[plannerSpeciesIdx];
  const hi = getTargetHighlight(plannerSpeciesIdx, plannerTargetColor);

  const DX = 108;
  const DY = 148;
  const PAD_X = 56;
  const PAD_TOP = 10;
  const CIRCLE = 64;
  const ANCHOR_Y_OFF = 99;
  const NODE_BOTTOM_OFF = 99;

  let maxX = 0;
  let maxY = 0;
  const nodeMap = new Map();
  tree.nodes.forEach(n => {
    const [id, color, x, y, gen, recipeIdx, isCopy] = n;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    nodeMap.set(id, { id, color, x, y, gen, recipeIdx, isCopy: !!isCopy, px: PAD_X + x * DX, py: PAD_TOP + y * DY });
  });
  const stageW = Math.ceil(PAD_X * 2 + maxX * DX);
  const stageH = Math.ceil(PAD_TOP + maxY * DY + NODE_BOTTOM_OFF + 8);

  // Track which parent IDs branch into multiple edges so their square anchor dots split left/right
  const parentUses = new Map();
  tree.edges.forEach(([p1Id, p2Id, childId, ri], eIdx) => {
    const n1 = nodeMap.get(p1Id);
    const n2 = nodeMap.get(p2Id);
    const nc = nodeMap.get(childId);
    if (!n1 || !n2 || !nc) return;
    if (!parentUses.has(p1Id)) parentUses.set(p1Id, []);
    if (!parentUses.has(p2Id)) parentUses.set(p2Id, []);
    parentUses.get(p1Id).push({ eIdx, targetX: nc.px });
    parentUses.get(p2Id).push({ eIdx, targetX: nc.px });
  });
  parentUses.forEach(list => list.sort((a, b) => a.targetX - b.targetX));

  function getAnchorOffset(parentId, eIdx) {
    const list = parentUses.get(parentId) || [];
    if (list.length <= 1) return 0;
    const pos = list.findIndex(item => item.eIdx === eIdx);
    const step = 18 / (list.length - 1);
    return -9 + pos * step;
  }

  // Determine which nodes are highlighted when a target is selected
  const hiNodeIds = new Set();
  if (hi) {
    tree.nodes.forEach(n => {
      if (n[5] !== undefined && hi.hiRecipes.has(n[5])) hiNodeIds.add(n[0]);
    });
    tree.edges.forEach(([p1Id, p2Id, childId, ri]) => {
      if (hi.hiRecipes.has(ri)) {
        hiNodeIds.add(p1Id);
        hiNodeIds.add(p2Id);
        hiNodeIds.add(childId);
      }
    });
  }

  const svgParts = [];
  tree.edges.forEach(([p1Id, p2Id, childId, ri], eIdx) => {
    const n1 = nodeMap.get(p1Id);
    const n2 = nodeMap.get(p2Id);
    const nc = nodeMap.get(childId);
    if (!n1 || !n2 || !nc) return;

    const x1 = n1.px + getAnchorOffset(p1Id, eIdx);
    const x2 = n2.px + getAnchorOffset(p2Id, eIdx);
    const y1 = n1.py + ANCHOR_Y_OFF;
    const y2 = n2.py + ANCHOR_Y_OFF;
    const yBar = Math.max(y1, y2) + 15;
    const yChildTop = nc.py;
    const xDrop = nc.px;
    const done = !!state.owned[`fl-${plannerSpeciesIdx}-${ri}`];

    let stateCls = "";
    if (hi) stateCls = hi.hiRecipes.has(ri) ? " is-hi" : " is-dim";
    else if (done) stateCls = " is-done";

    const barL = Math.min(x1, x2, xDrop);
    const barR = Math.max(x1, x2, xDrop);
    const d = `M${x1.toFixed(1)},${y1.toFixed(1)} V${yBar.toFixed(1)} M${x2.toFixed(1)},${y2.toFixed(1)} V${yBar.toFixed(1)} M${barL.toFixed(1)},${yBar.toFixed(1)} H${barR.toFixed(1)} M${xDrop.toFixed(1)},${yBar.toFixed(1)} V${(yChildTop - 7).toFixed(1)}`;
    const tri = `${xDrop.toFixed(1)},${(yChildTop - 1).toFixed(1)} ${(xDrop - 4.8).toFixed(1)},${(yChildTop - 8.5).toFixed(1)} ${(xDrop + 4.8).toFixed(1)},${(yChildTop - 8.5).toFixed(1)}`;

    svgParts.push(`<path class="btree-line${stateCls}" data-btree-ri="${ri}" d="${d}"/>`);
    svgParts.push(`<rect class="btree-dot${stateCls}" data-btree-ri="${ri}" x="${(x1 - 3).toFixed(1)}" y="${(y1 - 3).toFixed(1)}" width="6" height="6"/>`);
    svgParts.push(`<rect class="btree-dot${stateCls}" data-btree-ri="${ri}" x="${(x2 - 3).toFixed(1)}" y="${(y2 - 3).toFixed(1)}" width="6" height="6"/>`);
    svgParts.push(`<polygon class="btree-arrow${stateCls}" data-btree-ri="${ri}" points="${tri}"/>`);
  });

  const nodesHtml = tree.nodes.map(n => {
    const [id, color, , , gen, recipeIdx] = n;
    const nd = nodeMap.get(id);
    const lbl = trColor(slug, color);
    const isRecipe = recipeIdx !== undefined && recipeIdx !== null;
    const baseColorSlug = COLOR_SLUG[`${slug}:${color}`] || COLOR_SLUG[color] || color;
    const ownedId = isRecipe ? `fl-${plannerSpeciesIdx}-${recipeIdx}` : `flb-${plannerSpeciesIdx}-${baseColorSlug}`;
    const done = !!state.owned[ownedId];
    const isTarget = !!(hi && isRecipe && color === hi.targetColor);
    const isDim = !!(hi && !hiNodeIds.has(id));
    const url = flowerIconUrl(slug, color);
    const alreadyLoaded = !!(url && loadedFlowerIcons.has(url));
    const iconHtml = alreadyLoaded
      ? `<img src="${url}" alt="" decoding="async" style="opacity:1" onerror="this.remove()">`
      : `${swatchHtml(color, true, slug)}${url ? `<img src="${url}" alt="" loading="lazy" decoding="async" onload="loadedFlowerIcons.add(this.getAttribute('src'));this.style.opacity='1';if(this.previousElementSibling)this.previousElementSibling.remove()" onerror="this.remove()">` : ""}`;
    const cls = `btree-node is-click${done ? " is-done" : ""}${isTarget ? " is-target" : ""}${isDim ? " is-dim" : ""}`;
    const style = `left:${nd.px.toFixed(1)}px;top:${nd.py.toFixed(1)}px`;
    const inner = `
      <span class="btree-circle gen-${Math.min(gen, 3)}">
        ${iconHtml}
        ${done ? `<span class="btree-check" aria-hidden="true">✓</span>` : ""}
      </span>
      <span class="btree-lbl">${esc(lbl)}</span>
    `;
    return `<button type="button" class="${cls}" style="${style}" data-btree-fl="${esc(ownedId)}" data-btree-node="${esc(id)}"${isRecipe ? ` data-sp="${plannerSpeciesIdx}" data-j="${recipeIdx}"` : ` data-btree-base="1"`} aria-pressed="${done ? "true" : "false"}" title="${esc(lbl)}">${inner}</button>`;
  }).join("");

  const prevIdx = (plannerSpeciesIdx - 1 + flowerData.length) % flowerData.length;
  const nextIdx = (plannerSpeciesIdx + 1) % flowerData.length;
  const prevName = language === "en" ? flowerData[prevIdx][1] : flowerData[prevIdx][0];
  const nextName = language === "en" ? flowerData[nextIdx][1] : flowerData[nextIdx][0];

  const baseColors = [...new Set(tree.nodes.filter(n => n[4] === 0).map(n => n[1]))];
  const plannerIslets = window.PPT_VOYAGE?.findIsletsForFlowerSpecies
    ? window.PPT_VOYAGE.findIsletsForFlowerSpecies(plannerSpeciesIdx)
    : [];
  const plannerIsletsHtml = plannerIslets.length
    ? `<div class="vy-planner-links">
         <span class="vy-planner-lbl">${esc(language === "en" ? `Base seeds in Starsea (${baseColors.length} colors total):` : `Базовые семена в Астровояже (всего базовых: ${baseColors.length}):`)}</span>
         ${plannerIslets.map(m => {
           const cols = [...new Set(m.colors || [])];
           const isAll = baseColors.length > 0 && baseColors.every(c => cols.includes(c));
           const colNames = cols.map(c => trColor(slug, c)).join(", ");
           const minisHtml = cols.map(c => {
             const u = flowerIconUrl(slug, c);
             const sw = COLOR_SWATCH[c] || "#cbd5e1";
             return u
               ? `<img class="vy-fl-mini" src="${u}" alt="${esc(trColor(slug, c))}" decoding="async" onerror="this.outerHTML='<span class=\\'vy-fl-dot\\' style=\\'background:${sw}\\'></span>'">`
               : `<span class="vy-fl-dot" style="background:${sw}" title="${esc(trColor(slug, c))}"></span>`;
           }).join("");
           const scopeTxt = isAll
             ? (language === "en" ? `All ${cols.length}` : `Все ${cols.length}`)
             : colNames;
           const tip = `${language === "en" ? m.islet.en : m.islet.ru}: ${colNames}`;
           return `<button type="button" class="rel-chip voyage" data-open-voyage-islet="${esc(m.islet.id)}" title="${esc(tip)}"><img src="assets/voyage/pin-${esc(m.islet.type)}.webp" alt="" onerror="this.remove()"><span class="vy-rc-zone">${esc(m.zone ? m.zone.code : m.islet.zone)}</span><span>${esc(language === "en" ? m.islet.en : m.islet.ru)}</span><span class="vy-fl-minis">${minisHtml}</span><span class="vy-fl-scope ${isAll ? "is-all" : "is-part"}">${esc(scopeTxt)}</span></button>`;
         }).join("")}
       </div>`
    : `<div class="vy-planner-links"><span class="vy-planner-lbl">${esc(language === "en" ? "Base seeds: shop / home planet" : "Базовые семена: магазин / родная планета")}</span></div>`;

  const curName = language === "en" ? f[1] : f[0];
  return `
    <div class="btree-mob-nav">
      <button type="button" class="btree-nav-btn" data-btree-step="-1" aria-label="${esc(prevName)}" title="${esc(prevName)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <span class="btree-mob-title">${esc(curName)}<b>${plannerSpeciesIdx + 1}/${flowerData.length}</b></span>
      <button type="button" class="btree-nav-btn" data-btree-step="1" aria-label="${esc(nextName)}" title="${esc(nextName)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    </div>
    <div class="btree-carousel">
      <button type="button" class="btree-nav-btn" data-btree-step="-1" aria-label="${esc(prevName)}" title="${esc(prevName)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
      </button>
      <div class="btree-scroll" id="btreeScroll">
        <div class="btree-scale-wrap" id="btreeScaleWrap" data-stage-w="${stageW}" data-stage-h="${stageH}" style="width:${stageW}px;height:${stageH}px">
          <div class="btree-stage" id="btreeStage" style="width:${stageW}px;height:${stageH}px">
            <svg class="btree-svg" width="${stageW}" height="${stageH}" viewBox="0 0 ${stageW} ${stageH}" aria-hidden="true">
              ${svgParts.join("")}
            </svg>
            ${nodesHtml}
          </div>
        </div>
      </div>
      <button type="button" class="btree-nav-btn" data-btree-step="1" aria-label="${esc(nextName)}" title="${esc(nextName)}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    </div>
    <div class="btree-desk-ind" aria-label="${esc(language === "en" ? "Flower species navigation" : "Навигация по видам цветов")}">
      <span class="btree-desk-counter num">${plannerSpeciesIdx + 1} / ${flowerData.length}</span>
      <div class="btree-desk-dots">
        ${flowerData.map((sp, idx) => `<button type="button" class="btree-desk-dot${idx === plannerSpeciesIdx ? " active" : ""}" data-btree-idx="${idx}" title="${esc(language === "en" ? sp[1] : sp[0])}" aria-label="${esc(language === "en" ? sp[1] : sp[0])}"${idx === plannerSpeciesIdx ? ` aria-current="true"` : ""}></button>`).join("")}
      </div>
    </div>
    ${plannerIsletsHtml}
  `;
}

let _btreeRO = null;
let _btreeResizeBound = false;
function fitBreedTree() {
  const scroll = document.getElementById("btreeScroll");
  const wrap = document.getElementById("btreeScaleWrap");
  const stage = document.getElementById("btreeStage");
  if (!scroll || !wrap || !stage) return;
  const stageW = Number(wrap.dataset.stageW) || 0;
  const stageH = Number(wrap.dataset.stageH) || 0;
  if (!stageW || !stageH) return;
  const cs = getComputedStyle(scroll);
  const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
  const availW = Math.max(0, scroll.clientWidth - padX);
  if (!availW) return;
  const rawScale = availW / stageW;
  const scale = rawScale >= 1 ? 1 : Math.max(0.62, Math.floor(rawScale * 1000) / 1000);
  wrap.style.width = `${Math.ceil(stageW * scale)}px`;
  wrap.style.height = `${Math.ceil(stageH * scale)}px`;
  stage.style.transform = scale < 1 ? `scale(${scale})` : "";
}

function updatePlannerTargetOptions() {
  const tgtSel = document.getElementById("plannerTargetSel");
  if (!tgtSel) return;
  const hybrids = getPlannerHybrids(plannerSpeciesIdx);
  if (plannerTargetColor !== "__all__" && !hybrids.some(h => h.color === plannerTargetColor)) {
    plannerTargetColor = "__all__";
  }
  const [slug] = FLOWER_META[plannerSpeciesIdx];
  tgtSel.innerHTML = `<option value="__all__" ${plannerTargetColor === "__all__" ? "selected" : ""}>${esc(t("All species hybrids"))}</option>` +
    hybrids.map(h =>
      `<option value="${esc(h.color)}" ${h.color === plannerTargetColor ? "selected" : ""}>${esc(trColor(slug, h.color))}${h.done ? " ✓" : ""}</option>`
    ).join("");
}

function refreshBreedPlanner() {
  updatePlannerTargetOptions();
  const body = document.getElementById("breedPlannerBody");
  if (body) {
    body.innerHTML = renderBreedPlannerBody();
    bindPlannerChecks();
  }
  const toggleBtn = document.getElementById("plannerToggleAllBtn");
  if (toggleBtn) {
    const { allKeys } = getPlannerSpeciesKeys(plannerSpeciesIdx);
    const allDone = allKeys.length > 0 && allKeys.every(k => !!state.owned[k]);
    toggleBtn.textContent = allDone ? t("Clear") : t("Mark all");
  }
}

function syncBreedPlannerDoneState() {
  updatePlannerTargetOptions();
  const body = document.getElementById("breedPlannerBody");
  if (body) {
    body.querySelectorAll("[data-btree-fl]").forEach(btn => {
      const done = !!state.owned[btn.dataset.btreeFl];
      btn.classList.toggle("is-done", done);
      btn.setAttribute("aria-pressed", done ? "true" : "false");
      const circle = btn.querySelector(".btree-circle");
      if (circle) {
        let chk = circle.querySelector(".btree-check");
        if (done && !chk) {
          chk = document.createElement("span");
          chk.className = "btree-check";
          chk.setAttribute("aria-hidden", "true");
          chk.textContent = "✓";
          circle.appendChild(chk);
        } else if (!done && chk) {
          chk.remove();
        }
      }
    });
    const hiActive = !!(plannerTargetColor && plannerTargetColor !== "__all__");
    if (!hiActive) {
      body.querySelectorAll("[data-btree-ri]").forEach(el => {
        el.classList.toggle("is-done", !!state.owned[`fl-${plannerSpeciesIdx}-${el.dataset.btreeRi}`]);
      });
    }
  }
  const toggleBtn = document.getElementById("plannerToggleAllBtn");
  if (toggleBtn) {
    const { allKeys } = getPlannerSpeciesKeys(plannerSpeciesIdx);
    const allDone = allKeys.length > 0 && allKeys.every(k => !!state.owned[k]);
    toggleBtn.textContent = allDone ? t("Clear") : t("Mark all");
  }
}

function bindPlannerChecks() {
  fitBreedTree();
  requestAnimationFrame(fitBreedTree);
  if (_btreeRO) { _btreeRO.disconnect(); _btreeRO = null; }
  const btreeScroll = document.getElementById("btreeScroll");
  if (btreeScroll && typeof ResizeObserver === "function") {
    _btreeRO = new ResizeObserver(fitBreedTree);
    _btreeRO.observe(btreeScroll);
  }
  if (!_btreeResizeBound) {
    _btreeResizeBound = true;
    window.addEventListener("resize", fitBreedTree);
    window.addEventListener("orientationchange", () => setTimeout(fitBreedTree, 80));
  }
  document.querySelectorAll("[data-open-voyage-islet]").forEach(btn => {
    btn.onclick = () => openVoyageIslet(btn.dataset.openVoyageIslet);
  });
  document.querySelectorAll("[data-btree-step]").forEach(btn => {
    btn.onclick = () => {
      const delta = Number(btn.dataset.btreeStep) || 0;
      plannerSpeciesIdx = (plannerSpeciesIdx + delta + flowerData.length) % flowerData.length;
      plannerTargetColor = "__all__";
      const spSel = document.getElementById("plannerSpeciesSel");
      if (spSel) spSel.value = String(plannerSpeciesIdx);
      refreshBreedPlanner();
    };
  });
  document.querySelectorAll("[data-btree-idx]").forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.btreeIdx);
      if (Number.isNaN(idx) || idx === plannerSpeciesIdx) return;
      plannerSpeciesIdx = idx;
      plannerTargetColor = "__all__";
      const spSel = document.getElementById("plannerSpeciesSel");
      if (spSel) spSel.value = String(plannerSpeciesIdx);
      refreshBreedPlanner();
    };
  });
  document.querySelectorAll("[data-btree-fl]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.btreeFl;
      const next = !state.owned[id];
      setFlowerOwnedKey(id, next);
      if (btn.dataset.btreeBase === "1") {
        save();
        syncBreedPlannerDoneState();
        return;
      }
      const si = Number(btn.dataset.sp);
      const { sameColorRecipeKeys, recipeKeys, baseKeys } = getBtreeAncestorKeys(si, btn.dataset.btreeNode);
      const targetKeys = sameColorRecipeKeys.length ? sameColorRecipeKeys : [id];
      const syncRecipeIds = [];
      targetKeys.forEach(k => {
        setFlowerOwnedKey(k, next);
        if (!syncRecipeIds.includes(k)) syncRecipeIds.push(k);
      });
      if (next) {
        baseKeys.forEach(k => { setFlowerOwnedKey(k, true); });
        recipeKeys.forEach(k => {
          setFlowerOwnedKey(k, true);
          if (!syncRecipeIds.includes(k)) syncRecipeIds.push(k);
        });
      }
      save();
      refreshFlowerTopProg();

      syncRecipeIds.forEach(rid => {
        const checked = !!state.owned[rid];
        const cardInput = document.querySelector(`[data-fl-id="${rid}"]`);
        if (cardInput) {
          cardInput.checked = checked;
          cardInput.closest("[data-recipe-card]")?.classList.toggle("done", checked);
        }
      });
      const recipes = flowerData[si][3];
      const doneCount = recipes.filter((_, j) => !!state.owned[`fl-${si}-${j}`]).length;
      const badge = document.querySelector(`[data-species-badge="${si}"]`);
      if (badge) {
        badge.textContent = `${doneCount} / ${recipes.length}`;
        badge.classList.toggle("complete", doneCount === recipes.length);
      }
      const bar = document.querySelector(`[data-species="${si}"] .mini-bar i`);
      if (bar) bar.style.transform = `scaleX(${recipes.length ? doneCount / recipes.length : 0})`;
      const spBtn = document.querySelector(`[data-toggle-species="${si}"]`);
      if (spBtn) spBtn.textContent = doneCount === recipes.length ? t("Clear") : t("Mark all");

      syncBreedPlannerDoneState();
    };
  });
}

function bindFlowerCards() {
  document.querySelectorAll(".recipe-path-btn").forEach(btn => {
    btn.onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      plannerSpeciesIdx = Number(btn.dataset.planSp) || 0;
      plannerTargetColor = btn.dataset.planCol || "__all__";
      const spSel = document.getElementById("plannerSpeciesSel");
      if (spSel) spSel.value = String(plannerSpeciesIdx);
      refreshBreedPlanner();
      document.getElementById("breedPlanner")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    };
  });
  document.querySelectorAll("[data-toggle-species]").forEach(btn => {
    btn.onclick = () => {
      const si = Number(btn.dataset.toggleSpecies);
      const recipes = flowerData[si]?.[3] || [];
      const allDone = recipes.length > 0 && recipes.every((_, j) => !!state.owned[`fl-${si}-${j}`]);
      const next = !allDone;
      recipes.forEach((_, j) => { setFlowerOwnedKey(`fl-${si}-${j}`, next); });
      save();
      refreshFlowerTopProg();
      const spCard = document.querySelector(`[data-species="${si}"]`);
      if (flowerStatus === "all" && spCard) {
        recipes.forEach((_, j) => {
          const inp = spCard.querySelector(`[data-fl-id="fl-${si}-${j}"]`);
          if (inp) {
            inp.checked = next;
            inp.closest("[data-recipe-card]")?.classList.toggle("done", next);
          }
        });
        const doneCount = next ? recipes.length : 0;
        const badge = spCard.querySelector(`[data-species-badge="${si}"]`);
        if (badge) {
          badge.textContent = `${doneCount} / ${recipes.length}`;
          badge.classList.toggle("complete", next && recipes.length > 0);
        }
        const bar = spCard.querySelector(".mini-bar i");
        if (bar) bar.style.transform = `scaleX(${next && recipes.length ? 1 : 0})`;
        btn.textContent = next ? t("Clear") : t("Mark all");
      } else {
        const listEl = document.getElementById("flowerList");
        if (listEl) listEl.innerHTML = renderFlowerListHtml();
        bindFlowerCards();
      }
      syncBreedPlannerDoneState();
    };
  });
  document.querySelectorAll("[data-toggle-tier]").forEach(btn => {
    btn.onclick = () => {
      const tier = Number(btn.dataset.toggleTier);
      const keys = [];
      flowerData.forEach((f, fi) => {
        if (flowerRegion && f[2] !== flowerRegion) return;
        const { steps } = getRecipeSteps(f[3]);
        f[3].forEach((_, fj) => {
          if (Math.min(steps[fj], 3) === tier) keys.push(`fl-${fi}-${fj}`);
        });
      });
      const allDone = keys.length > 0 && keys.every(k => !!state.owned[k]);
      keys.forEach(k => { setFlowerOwnedKey(k, !allDone); });
      save();
      refreshFlowerTopProg();
      const listEl = document.getElementById("flowerList");
      if (listEl) listEl.innerHTML = renderFlowerListHtml();
      bindFlowerCards();
      syncBreedPlannerDoneState();
    };
  });
  document.querySelectorAll("[data-fl-id]").forEach(el => {
    el.onchange = () => {
      const id = el.dataset.flId;
      const si = Number(el.dataset.speciesIdx);
      const ti = Number(el.dataset.tierIdx);
      setFlowerOwnedKey(id, el.checked);
      save();
      refreshFlowerTopProg();
      syncBreedPlannerDoneState();

      const card = el.closest("[data-recipe-card]");
      if (card) card.classList.toggle("done", el.checked);

      const recipes = flowerData[si][3];
      const doneCount = recipes.filter((_, j) => !!state.owned[`fl-${si}-${j}`]).length;
      const badge = document.querySelector(`[data-species-badge="${si}"]`);
      if (badge) {
        badge.textContent = `${doneCount} / ${recipes.length}`;
        badge.classList.toggle("complete", doneCount === recipes.length);
      }
      const bar = document.querySelector(`[data-species="${si}"] .mini-bar i`);
      if (bar) bar.style.transform = `scaleX(${recipes.length ? doneCount / recipes.length : 0})`;
      const spBtn = document.querySelector(`[data-toggle-species="${si}"]`);
      if (spBtn) spBtn.textContent = doneCount === recipes.length ? t("Clear") : t("Mark all");

      const tierBadge = document.querySelector(`[data-tier-badge="${ti}"]`);
      if (tierBadge) {
        let tDone = 0;
        let tTotal = 0;
        flowerData.forEach((f, fi) => {
          if (flowerRegion && f[2] !== flowerRegion) return;
          const { steps } = getRecipeSteps(f[3]);
          f[3].forEach((_, fj) => {
            if (Math.min(steps[fj], 3) === ti) {
              tTotal++;
              if (state.owned[`fl-${fi}-${fj}`]) tDone++;
            }
          });
        });
        tierBadge.textContent = `${tDone} / ${tTotal}`;
        tierBadge.classList.toggle("complete", tTotal > 0 && tDone === tTotal);
        const tBar = document.querySelector(`[data-tier-card="${ti}"] .mini-bar i`);
        if (tBar) tBar.style.transform = `scaleX(${tTotal ? tDone / tTotal : 0})`;
        const tBtn = document.querySelector(`[data-toggle-tier="${ti}"]`);
        if (tBtn) tBtn.textContent = tTotal > 0 && tDone === tTotal ? t("Clear") : t("Mark all");
      }

      if (flowerStatus !== "all") {
        document.getElementById("flowerList").innerHTML = renderFlowerListHtml();
        bindFlowerCards();
      }
    };
  });
}

const FLOWER_FAQ = [
  {
    qRu: "Как работает скрещивание цветов?",
    qEn: "How does flower breeding work?",
    aRu: "Посадите два взрослых растения одного вида рядом друг с другом и оставьте хотя бы одну свободную клетку земли поблизости, чтобы там мог появиться новый росток. Поливайте родительскую пару каждый день — шанс мутации проверяется после ежедневного сброса сервера (в 06:00 по времени сервера).",
    aEn: "Place two mature plants of the same species next to each other and leave at least one empty soil tile nearby for a new sprout to appear. Water the parent pair daily — mutation checks run after the daily server reset (06:00 server time)."
  },
  {
    qRu: "Как повысить шанс получения гибрида?",
    qEn: "How do I increase hybrid chances?",
    aRu: "Поливайте цветы каждый день и приглашайте друзей или соседей полить ваши грядки: полив от гостей повышает шанс мутации (обычно учитывается до 4–5 поливов от посетителей на цветок в день). Также следите, чтобы вокруг родительских цветов всегда оставались свободные клетки.",
    aEn: "Water your flowers every day and invite friends or neighbors to water your beds: visitor watering boosts mutation odds (typically up to 4–5 visitor waterings per flower per day). Also keep empty soil tiles open around your parent pairs."
  },
  {
    qRu: "Нужно ли поливать цветы в дождь или снег?",
    qEn: "Do I need to water during rain or snow?",
    aRu: "Нет, дождь и снег автоматически засчитываются как полив на этот день.",
    aEn: "No, rain and snow count as automatic watering for that day."
  },
  {
    qRu: "Какая схема посадки лучше всего?",
    qEn: "What is the best planting layout?",
    aRu: "Для скрещивания двух разных цветов удобнее два чередующихся ряда со свободными клетками рядом или между ними. Для скрещивания одного и того же цвета (например, бирюзовый × бирюзовый) хорошо подходит квадрат 2×2 со свободными клетками по периметру. В шахматной сетке ряды A и B чередуются по диагонали, чтобы каждая пустая клетка граничила сразу с обоими цветами.",
    aEn: "For crossing two different colors, two alternating rows with empty tiles beside or between them work best. For same-color crosses (e.g. Teal × Teal), use a 2×2 square with empty tiles around the perimeter. In a checkerboard grid, rows A and B alternate diagonally so every empty tile borders both colors.",
    extraFn: isEn => renderFlowerLayoutCardsHtml(isEn)
  },
  {
    qRu: "Почему редкий гибрид вернулся к обычному цвету?",
    qEn: "Why did my rare hybrid revert to a base color?",
    aRu: "Редкие гибриды имеют лимит сборов, после которого они возвращаются к базовому цвету: примерно 7 сборов для синих (2-е поколение), 6 для фиолетовых (редкие) и 5 для золотых (звёздные). Держите отдельные нетронутые родительские пары специально для разведения.",
    aEn: "Rare hybrids revert to a base color after a set number of harvests: roughly 7 harvests for Blue (2nd Gen), 6 for Purple (Rare), and 5 for Gold (Stellar). Keep spare unharvested parent pairs dedicated to breeding."
  },
  {
    qRu: "Можно ли скрещивать разные виды цветов?",
    qEn: "Can I crossbreed different flower species?",
    aRu: "Нет, скрещиваются только два цветка одного и того же вида (например, ромашка × ромашка, лилия × лилия).",
    aEn: "No, only two flowers of the exact same species can crossbreed (e.g. Daisy × Daisy, Lily × Lily)."
  },
  {
    qRu: "Что делать с новым ростком гибрида?",
    qEn: "What should I do with a new hybrid sprout?",
    aRu: "Аккуратно выкопайте его лопатой и пересадите на отдельную грядку — так он не заблокирует появление следующих ростков и не будет случайно сорван.",
    aEn: "Dig it up with a shovel and move it to a separate bed so it does not block future sprouts and is not accidentally harvested."
  },
  {
    qRu: "Где брать базовые цвета цветов?",
    qEn: "Where do I get base-color flowers?",
    aRu: "Покупайте семена и растения в лавке Гленна или собирайте целые дикие растения на планетах и островах. Помните: сорванные бутоны не скрещиваются — для разведения нужно именно целое посаженное растение.",
    aEn: "Buy seeds and plants in Glenn's Goods or gather wild whole plants on planets and islands. Remember: picked blooms cannot breed — you need the live planted flower."
  }
];

function openSectionFaqModal(title, items) {
  const isEn = language === "en";
  let modal = document.getElementById("sectionFaqModal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "sectionFaqModal";
    modal.className = "modal-backdrop hidden";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "sectionFaqTitle");
    document.body.appendChild(modal);
    modal.addEventListener("click", e => {
      if (e.target === modal) modal.classList.add("hidden");
    });
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && !modal.classList.contains("hidden")) {
        modal.classList.add("hidden");
      }
    });
  }
  const closeLbl = isEn ? "Close" : "Закрыть";
  modal.innerHTML = `
    <div class="modal flower-faq-modal">
      <div class="modal-head">
        <h3 id="sectionFaqTitle">${esc(title)}</h3>
        <button type="button" class="btn btn-icon" id="closeSectionFaqBtn" aria-label="${esc(closeLbl)}">
          <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"></path></svg>
        </button>
      </div>
      <div class="flower-faq-list">
        ${items.map((item, idx) => `
          <details class="flower-faq-item"${idx === 0 ? " open" : ""}>
            <summary>${esc(isEn ? item.qEn : item.qRu)}</summary>
            <p>${esc(isEn ? item.aEn : item.aRu)}</p>
            ${typeof item.extraFn === "function" ? item.extraFn(isEn) : ""}
          </details>
        `).join("")}
      </div>
    </div>
  `;
  modal.querySelector("#closeSectionFaqBtn").onclick = () => modal.classList.add("hidden");
  modal.classList.remove("hidden");
}
window.openSectionFaqModal = openSectionFaqModal;

function openFlowerFaqModal() {
  const isEn = language === "en";
  openSectionFaqModal(isEn ? "Flower Breeding FAQ" : "Частые вопросы о цветах", FLOWER_FAQ);
}

function renderPlantGridSvg(grid, colors) {
  const cell = 38;
  const gap = 6;
  const pad = 8;
  const rows = grid.length;
  const cols = grid[0].length;
  const w = pad * 2 + cols * cell + (cols - 1) * gap;
  const h = pad * 2 + rows * cell + (rows - 1) * gap;
  const parts = [];
  const flowerIcon = (cx, cy, petalFill, petalStroke, centerFill, label) => {
    const pr = 6.2;
    const off = 6.2;
    const petals = [
      [cx, cy - off],
      [cx + off * 0.95, cy - off * 0.31],
      [cx + off * 0.59, cy + off * 0.81],
      [cx - off * 0.59, cy + off * 0.81],
      [cx - off * 0.95, cy - off * 0.31]
    ].map(([px, py]) => `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${pr}" fill="${petalFill}" stroke="${petalStroke}" stroke-width="1"/>`).join("");
    return `${petals}<circle cx="${cx}" cy="${cy}" r="4.2" fill="${centerFill}"/><text x="${cx + 12}" y="${cy + 15}" font-size="9" font-weight="700" text-anchor="end" fill="${petalStroke}" font-family="var(--font-mono, monospace)">${label}</text>`;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const ch = grid[r][c];
      const x = pad + c * (cell + gap);
      const y = pad + r * (cell + gap);
      const cx = x + cell / 2;
      const cy = y + cell / 2;
      if (ch === ".") {
        parts.push(`<rect class="fl-cell-empty" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="9"/>`);
        parts.push(`<path class="fl-cell-plus" d="M${cx - 5},${cy} H${cx + 5} M${cx},${cy - 5} V${cy + 5}"/>`);
      } else {
        const pal = colors[ch];
        parts.push(`<rect class="fl-cell-soil" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="9"/>`);
        parts.push(flowerIcon(cx, cy - 1, pal.petal, pal.stroke, pal.center, pal.label));
      }
    }
  }
  return `<svg class="fl-layout-svg" viewBox="0 0 ${w} ${h}" role="img" aria-hidden="true">${parts.join("")}</svg>`;
}

function renderFlowerLayoutCardsHtml(isEn) {
  const palAB = {
    A: { petal: "#f8f3e3", stroke: "#8a7a5c", center: "#f4b942", label: "A" },
    B: { petal: "#ffd766", stroke: "#9c6d0d", center: "#fff4cc", label: "B" }
  };
  const palSelf = {
    A: { petal: "#77c2d6", stroke: "#28647a", center: "#f6e58d", label: "A" }
  };
  const palABC = {
    A: { petal: "#f8f3e3", stroke: "#8a7a5c", center: "#f4b942", label: "A" },
    B: { petal: "#ffd766", stroke: "#9c6d0d", center: "#fff4cc", label: "B" },
    C: { petal: "#77c2d6", stroke: "#28647a", center: "#f6e58d", label: "C" }
  };
  const dualRows = [
    ".....",
    "ABABA",
    "BABAB",
    "....."
  ];
  const block2x2 = [
    "....",
    ".AA.",
    ".AA.",
    "...."
  ];
  const checker = [
    "A.A.A",
    ".B.B.",
    "A.A.A"
  ];
  const tripleColors = [
    ".....",
    "ACBCA",
    "BCACB",
    "....."
  ];
  return `
      <div class="fl-layout-grid">
        <div class="fl-layout-item">
          <div class="fl-layout-title">${esc(isEn ? "Alternating dual rows (A × B)" : "Два чередующихся ряда (A × B)")}</div>
          ${renderPlantGridSvg(dualRows, palAB)}
          <p class="fl-layout-desc">${esc(isEn ? "Best for crossing two different colors. Sprouts appear in the empty top and bottom rows." : "Лучше всего для разных цветов. Новые ростки появляются в верхнем и нижнем пустых рядах.")}</p>
        </div>
        <div class="fl-layout-item">
          <div class="fl-layout-title">${esc(isEn ? "2×2 block (A × A)" : "Квадрат 2×2 (A × A)")}</div>
          ${renderPlantGridSvg(block2x2, palSelf)}
          <p class="fl-layout-desc">${esc(isEn ? "Best for same-color crosses (e.g. Teal × Teal). An open ring gives maximum spawn slots." : "Для скрещивания одного цвета (например, бирюзовый × бирюзовый). Свободный периметр даёт максимум мест.")}</p>
        </div>
        <div class="fl-layout-item">
          <div class="fl-layout-title">${esc(isEn ? "Checkerboard grid (A × B)" : "Шахматная сетка (A × B)")}</div>
          ${renderPlantGridSvg(checker, palAB)}
          <p class="fl-layout-desc">${esc(isEn ? "Alternating A and B rows diagonally — every empty tile touches both colors." : "Ряды A и B чередуются по диагонали: каждая пустая клетка граничит сразу с обоими цветами.")}</p>
        </div>
        <div class="fl-layout-item">
          <div class="fl-layout-title">${esc(isEn ? "3-color layout (A × B × C)" : "Для 3 цветов (A × B × C)")}</div>
          ${renderPlantGridSvg(tripleColors, palABC)}
          <p class="fl-layout-desc">${esc(isEn ? "C sits between A and B so it crossbreeds with both at once (C × A and C × B). Sprouts land in the top and bottom rows." : "C стоит между A и B и скрещивается сразу с обоими (C × A и C × B). Ростки появляются сверху и снизу.")}</p>
        </div>
      </div>
      <div class="fl-layout-legend">
        <span class="fl-leg-item"><span class="fl-leg-swatch fl-leg-a" aria-hidden="true"></span>${esc(isEn ? "Parent A (mature)" : "Родитель A (взрослый)")}</span>
        <span class="fl-leg-item"><span class="fl-leg-swatch fl-leg-b" aria-hidden="true"></span>${esc(isEn ? "Parent B (mature)" : "Родитель B (взрослый)")}</span>
        <span class="fl-leg-item"><span class="fl-leg-swatch fl-leg-c" aria-hidden="true"></span>${esc(isEn ? "Parent C (mature)" : "Родитель C (взрослый)")}</span>
        <span class="fl-leg-item"><span class="fl-leg-swatch fl-leg-empty" aria-hidden="true">+</span>${esc(isEn ? "Empty soil (new sprout)" : "Пустая клетка (для ростка)")}</span>
      </div>
  `;
}

function renderFlowerLayoutsHtml() {
  const isEn = language === "en";
  return `
    <details class="card flower-layouts-card" open>
      <summary class="fl-layout-summary">
        <span class="fl-layout-summary-l">
          <span class="fl-layout-ico" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
          </span>
          <span>
            <span class="fl-layout-heading">${esc(isEn ? "Best planting layouts for breeding" : "Схемы посадки для скрещивания")}</span>
            <span class="fl-layout-sub">${esc(isEn ? "Leave empty soil tiles around parent flowers so new sprouts have room to appear" : "Оставляйте пустые клетки вокруг родительских цветов, чтобы новым росткам было где появиться")}</span>
          </span>
        </span>
      </summary>
      ${renderFlowerLayoutCardsHtml(isEn)}
    </details>
  `;
}

function renderFlowerView() {
  const regions = [...new Set(flowerData.map(f => f[2]))];
  const flowerTotal = flowerData.reduce((n, f) => n + f[3].length, 0);
  const flowerDone = flowerData.reduce((n, f, i) => n + f[3].filter((_, j) => !!state.owned[`fl-${i}-${j}`]).length, 0);
  const flowerRatio = flowerTotal ? flowerDone / flowerTotal : 0;
  const flowerPct = Math.round(flowerRatio * 100);
  const regionCounts = new Map();
  const tierCounts = { 1: 0, 2: 0, 3: 0 };
  flowerData.forEach(f => {
    regionCounts.set(f[2], (regionCounts.get(f[2]) || 0) + f[3].length);
    const { steps } = getRecipeSteps(f[3]);
    steps.forEach(st => { const tNum = Math.min(st, 3); tierCounts[tNum] = (tierCounts[tNum] || 0) + 1; });
  });

  document.getElementById("content").innerHTML = `
    <section class="card breed-planner" id="breedPlanner">
      <div class="section-head">
        <div class="cat-header">
          <div class="cat-icon-box"${catIconBoxStyle("flowers")}>${renderCatIcon("flowers")}</div>
          <div>
            <div class="flower-title-row">
              <h2>${esc(t("Flower breeding"))}</h2>
              <button type="button" class="flower-faq-btn" id="flowerFaqBtn" title="${esc(language === "en" ? "Frequently Asked Questions" : "Частые вопросы")}" aria-label="${esc(language === "en" ? "Frequently Asked Questions" : "Частые вопросы")}">
                <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.2 1-1.2 1.8v.5"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/></svg>
              </button>
            </div>
            <p>${esc(t("Check off obtained hybrids: parent 1 × parent 2 → result"))}</p>
          </div>
        </div>
      </div>

      <div class="cat-view-prog-row">
        <b class="num" id="flowerProgText">${flowerDone} / ${flowerTotal}</b>
        <div class="cat-view-progress" aria-hidden="true"><i id="flowerProgBar" style="transform:scaleX(${flowerRatio})"></i></div>
        <span class="num" id="flowerProgPct">${flowerPct}%</span>
      </div>

      <div class="planner-divider"></div>

      <div class="planner-head">
        <div>
          <h3>${esc(t("Breeding path planner"))}</h3>
          <p>${esc(t("Interactive breeding tree — click any flower to track progress"))}</p>
        </div>
        <button type="button" class="btn btn-sm" id="plannerToggleAllBtn"></button>
      </div>
      <div class="planner-controls">
        <select id="plannerSpeciesSel" class="select" aria-label="${esc(t("Flower species"))}">
          ${flowerData.map((f, idx) => `<option value="${idx}" ${idx === plannerSpeciesIdx ? "selected" : ""}>${esc(language === "en" ? f[1] : f[0])}</option>`).join("")}
        </select>
        <select id="plannerTargetSel" class="select" aria-label="${esc(t("Target hybrid"))}"></select>
      </div>
      <div id="breedPlannerBody"></div>

      <div class="breed-legend" aria-label="Color legend" style="margin-top:8px">
        <span class="breed-legend-item"><span class="breed-legend-dot gen-0" aria-hidden="true"></span>${esc(t("Base@@legendBase"))}</span>
        <span class="breed-legend-item"><span class="breed-legend-dot gen-1" aria-hidden="true"></span>${esc(t("2nd Gen@@legendGen2"))}</span>
        <span class="breed-legend-item"><span class="breed-legend-dot gen-2" aria-hidden="true"></span>${esc(t("Rare@@legendRare"))}</span>
        <span class="breed-legend-item"><span class="breed-legend-dot gen-3" aria-hidden="true"></span>${esc(t("Stellar@@legendSuper"))}</span>
      </div>
    </section>

    ${renderFlowerLayoutsHtml()}

    <div class="card">
      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input id="flowerSearch" class="input" type="search" value="${esc(flowerQuery)}" placeholder="${esc(t("Search flowers"))}">
        </div>
        <button type="button" class="btn filter-toggle-btn${flowerFiltersOpen ? " active" : ""}" id="flowerFiltersToggle" aria-expanded="${flowerFiltersOpen ? "true" : "false"}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          <span>${esc(flowerFiltersOpen ? t("Hide filters") : t("Filters"))}</span>
          <span class="filter-active-dot${(flowerSort !== "species" || flowerStatus !== "all" || flowerRegion !== "") ? "" : " hidden"}" id="flowerFiltersDot"></span>
        </button>
      </div>

      <div class="quick-filter-bar" id="flowerQuickTierBar" role="tablist" aria-label="Tier">
        <button type="button" class="btn quick-filter-pill${flowerTier === 0 ? " active" : ""}" data-quick-tier="0" role="tab" aria-selected="${flowerTier === 0 ? "true" : "false"}"><span>${esc(t("All tiers"))}</span><span class="qf-count">${flowerTotal}</span></button>
        <button type="button" class="btn quick-filter-pill${flowerTier === 1 ? " active" : ""}" data-quick-tier="1" role="tab" aria-selected="${flowerTier === 1 ? "true" : "false"}"><span>${esc(t("2nd Gen@@legendGen2"))}</span><span class="qf-count">${tierCounts[1]}</span></button>
        <button type="button" class="btn quick-filter-pill${flowerTier === 2 ? " active" : ""}" data-quick-tier="2" role="tab" aria-selected="${flowerTier === 2 ? "true" : "false"}"><span>${esc(t("Rare@@legendRare"))}</span><span class="qf-count">${tierCounts[2]}</span></button>
        <button type="button" class="btn quick-filter-pill${flowerTier === 3 ? " active" : ""}" data-quick-tier="3" role="tab" aria-selected="${flowerTier === 3 ? "true" : "false"}"><span>${esc(t("Stellar@@legendSuper"))}</span><span class="qf-count">${tierCounts[3]}</span></button>
      </div>

      <div class="filters-drawer${flowerFiltersOpen ? "" : " hidden"}" id="flowerFiltersDrawer">
        <div class="toolbar toolbar-sub">
          <select id="flowerSortSelect" class="select" aria-label="Sort">
            <option value="species" ${flowerSort === "species" ? "selected" : ""}>${esc(t("By species"))}</option>
            <option value="tierAsc" ${flowerSort === "tierAsc" ? "selected" : ""}>${esc(t("2nd Gen → Stellar"))}</option>
            <option value="tierDesc" ${flowerSort === "tierDesc" ? "selected" : ""}>${esc(t("Stellar → 2nd Gen"))}</option>
            <option value="az" ${flowerSort === "az" ? "selected" : ""}>${esc(t("Alphabetical A→Z"))}</option>
            <option value="todoFirst" ${flowerSort === "todoFirst" ? "selected" : ""}>${esc(t("Missing first"))}</option>
            <option value="doneFirst" ${flowerSort === "doneFirst" ? "selected" : ""}>${esc(t("Collected first"))}</option>
          </select>
          <select id="statusFilter" class="select" aria-label="Status">
            <option value="all" ${flowerStatus === "all" ? "selected" : ""}>${esc(t("All"))}</option>
            <option value="todo" ${flowerStatus === "todo" ? "selected" : ""}>${esc(t("Missing"))}</option>
            <option value="done" ${flowerStatus === "done" ? "selected" : ""}>${esc(t("Collected"))}</option>
          </select>
          <select id="flowerRegionSelect" class="select" aria-label="Region">
            <option value="" ${flowerRegion === "" ? "selected" : ""}>${esc(t("All regions"))} (${flowerTotal})</option>
            ${regions.map(r => `<option value="${esc(r)}" ${flowerRegion === r ? "selected" : ""}>${esc(tr(r))} (${regionCounts.get(r) || 0})</option>`).join("")}
          </select>
        </div>
      </div>
    </div>

    <div id="flowerList">${renderFlowerListHtml()}</div>

    <details class="rules" style="margin-top:16px">
      <summary>${ICONS.info}<span>${esc(t("Planting & wilting notes"))}</span></summary>
      <p>${esc(t("Plant two flowers of the same species side by side, leave adjacent tiles open, and water daily before reset. Friend watering can improve mutation odds. Harvesting too often reverts hybrids to a base color: after 7 harvests for blue, 6 for purple, and 5 for gold — keep spare parent plants."))}</p>
    </details>
  `;

  const updateFlowerList = () => {
    const listEl = document.getElementById("flowerList");
    if (!listEl) return;
    listEl.innerHTML = renderFlowerListHtml();
    bindFlowerCards();
  };
  const debouncedFlowerSearch = debounce(updateFlowerList, 100);
  document.getElementById("flowerSearch").oninput = e => {
    flowerQuery = e.target.value;
    if (!flowerQuery) updateFlowerList();
    else debouncedFlowerSearch();
  };
  const syncFlowerFiltersDot = () => {
    const dot = document.getElementById("flowerFiltersDot");
    const active = flowerSort !== "species" || flowerStatus !== "all" || flowerRegion !== "";
    if (dot) dot.classList.toggle("hidden", !active);
  };
  const flowerQuickTierBar = document.getElementById("flowerQuickTierBar");
  if (flowerQuickTierBar) {
    flowerQuickTierBar.onclick = e => {
      const btn = e.target.closest("[data-quick-tier]");
      if (!btn) return;
      flowerTier = Number(btn.dataset.quickTier) || 0;
      flowerQuickTierBar.querySelectorAll("[data-quick-tier]").forEach(b => {
        const isAct = b === btn;
        b.classList.toggle("active", isAct);
        b.setAttribute("aria-selected", isAct ? "true" : "false");
      });
      syncFlowerFiltersDot();
      updateFlowerList();
    };
  }
  document.getElementById("flowerFiltersToggle").onclick = () => {
    flowerFiltersOpen = !flowerFiltersOpen;
    const btn = document.getElementById("flowerFiltersToggle");
    const drawer = document.getElementById("flowerFiltersDrawer");
    if (drawer) drawer.classList.toggle("hidden", !flowerFiltersOpen);
    if (btn) {
      btn.classList.toggle("active", flowerFiltersOpen);
      btn.setAttribute("aria-expanded", flowerFiltersOpen ? "true" : "false");
      const lbl = btn.querySelector("span");
      if (lbl) lbl.textContent = flowerFiltersOpen ? t("Hide filters") : t("Filters");
    }
  };
  document.getElementById("flowerSortSelect").onchange = e => {
    flowerSort = e.target.value;
    syncFlowerFiltersDot();
    document.getElementById("flowerList").innerHTML = renderFlowerListHtml();
    bindFlowerCards();
  };
  document.getElementById("statusFilter").onchange = e => {
    flowerStatus = e.target.value;
    syncFlowerFiltersDot();
    document.getElementById("flowerList").innerHTML = renderFlowerListHtml();
    bindFlowerCards();
  };
  document.getElementById("flowerRegionSelect").onchange = e => {
    flowerRegion = e.target.value;
    syncFlowerFiltersDot();
    updateFlowerList();
  };

  refreshBreedPlanner();
  document.getElementById("plannerToggleAllBtn").onclick = () => {
    const { allKeys, recipeKeys } = getPlannerSpeciesKeys(plannerSpeciesIdx);
    const allDone = allKeys.length > 0 && allKeys.every(k => !!state.owned[k]);
    const next = !allDone;
    allKeys.forEach(k => { setFlowerOwnedKey(k, next); });
    save();
    refreshFlowerTopProg();
    const spCard = document.querySelector(`[data-species="${plannerSpeciesIdx}"]`);
    if (flowerStatus === "all" && spCard) {
      recipeKeys.forEach(k => {
        const inp = spCard.querySelector(`[data-fl-id="${k}"]`);
        if (inp) {
          inp.checked = next;
          inp.closest("[data-recipe-card]")?.classList.toggle("done", next);
        }
      });
      const doneCount = next ? recipeKeys.length : 0;
      const badge = spCard.querySelector(`[data-species-badge="${plannerSpeciesIdx}"]`);
      if (badge) {
        badge.textContent = `${doneCount} / ${recipeKeys.length}`;
        badge.classList.toggle("complete", next && recipeKeys.length > 0);
      }
      const bar = spCard.querySelector(".mini-bar i");
      if (bar) bar.style.transform = `scaleX(${next && recipeKeys.length ? 1 : 0})`;
      const spBtn = spCard.querySelector(`[data-toggle-species="${plannerSpeciesIdx}"]`);
      if (spBtn) spBtn.textContent = next ? t("Clear") : t("Mark all");
    } else {
      updateFlowerList();
    }
    syncBreedPlannerDoneState();
  };
  document.getElementById("plannerSpeciesSel").onchange = e => {
    plannerSpeciesIdx = Number(e.target.value) || 0;
    plannerTargetColor = "__all__";
    refreshBreedPlanner();
  };
  document.getElementById("plannerTargetSel").onchange = e => {
    plannerTargetColor = e.target.value;
    refreshBreedPlanner();
  };

  const faqBtn = document.getElementById("flowerFaqBtn");
  if (faqBtn) faqBtn.onclick = openFlowerFaqModal;

  bindFlowerCards();
}
