function hasActiveCatFilters(catId) {
  if (itemQuery.trim() || colStatus !== "all" || getColSort(catId) !== "default") return true;
  if (catId === "clothing") return !!(clothGroup || clothSlot || clothStyle);
  if (catId === "furniture") return !!(furnGroup || furnType);
  if (catId === "cooking") return !!(cookTool || cookLevel || cookBuff);
  if (catId === "creatures") return !!(creaNow || creaKind || creaTime || creaWeather || creaSeason || creaRegion || creaHabitat);
  if (catId === "plants") return !!(plantKind || plantTier);
  if (catId === "achievements") return !!achPath;
  return false;
}

function renderCategoryHeader(iconId, title, desc) {
  return `
    <div class="section-head">
      <div class="cat-header">
        <div class="cat-icon-box"${catIconBoxStyle(iconId)}>${renderCatIcon(iconId)}</div>
        <div>
          <h2>${esc(title)}</h2>
          <p>${esc(desc)}</p>
        </div>
      </div>
    </div>
  `;
}

function renderOmnidexCategoryView(c, sets) {
  const st = getOmnidexCatStats(sets);
  const isEn = language === "en";
  const loc = isEn ? "en" : "ru";
  const isCooking = c.id === "cooking" && !!window.COOKING_RECIPES;
  const isClothing = c.id === "clothing";
  const isFurniture = c.id === "furniture";
  const isCreatures = c.id === "creatures" && !!window.ITEM_DETAILS;
  const isPlants = c.id === "plants";
  const isAch = c.id === "achievements";
  const achStats = isAch ? getAchCatStats(sets) : null;
  const metaMap = window.ITEM_META || {};
  const colSort = getColSort(c.id);
  const sortOpts = getSortOptionsForCat(c.id);
  const allItems = getAllUniqueItems(sets);
  const origGrpMap = (isClothing || isFurniture) ? getItemOrigGrpMap(sets) : null;
  const legacyList = state.custom[c.id] || [];
  const legacyHtml = legacyList.length ? `
    <details class="rules" style="margin-top:16px">
      <summary>${ICONS.info}<span>${esc(t("Your custom entries"))} (${legacyList.length})</span></summary>
      <div id="items" class="item-grid" style="margin-top:12px">${renderItemGridHtml(c.id)}</div>
    </details>
  ` : "";

  let subBarHtml = "";
  let quickBarHtml = "";
  if (isCooking) {
    const toolMap = new Map();
    const buffMap = new Map();
    const lvCounts = new Map(COOK_LEVELS.map(lv => [lv.ru, 0]));
    for (const r of Object.values(window.COOKING_RECIPES)) {
      if (r.toolRu) {
        if (!toolMap.has(r.toolRu)) toolMap.set(r.toolRu, { en: r.toolEn || r.toolRu, count: 0 });
        toolMap.get(r.toolRu).count++;
      }
      if (r.buffRu) {
        if (!buffMap.has(r.buffRu)) buffMap.set(r.buffRu, { en: r.buffEn || r.buffRu, count: 0 });
        buffMap.get(r.buffRu).count++;
      }
      if (r.lvRu && lvCounts.has(r.lvRu)) lvCounts.set(r.lvRu, lvCounts.get(r.lvRu) + 1);
    }
    const tools = [...toolMap.entries()].sort((a, b) => (isEn ? a[1].en : a[0]).localeCompare(isEn ? b[1].en : b[0], loc));
    const buffs = [...buffMap.entries()].sort((a, b) => (isEn ? a[1].en : a[0]).localeCompare(isEn ? b[1].en : b[0], loc));
    subBarHtml = `
      <div class="toolbar toolbar-sub">
        <select id="cookToolSelect" class="select" aria-label="Tool">
          <option value="" ${cookTool === "" ? "selected" : ""}>${esc(t("All utensils"))} (${st.totalItems})</option>
          ${tools.map(([ruT, info]) => `<option value="${esc(ruT)}" ${cookTool === ruT ? "selected" : ""}>${esc(isEn ? info.en : ruT)} (${info.count})</option>`).join("")}
        </select>
        <select id="cookLevelSelect" class="select" aria-label="Level">
          <option value="" ${cookLevel === "" ? "selected" : ""}>${esc(t("All levels"))} (${st.totalItems})</option>
          ${COOK_LEVELS.map(lv => `<option value="${esc(lv.ru)}" ${cookLevel === lv.ru ? "selected" : ""}>${esc(isEn ? lv.en : lv.ru)} (${lvCounts.get(lv.ru) || 0})</option>`).join("")}
        </select>
        ${buffs.length ? `<select id="cookBuffSelect" class="select" aria-label="Buff">
          <option value="" ${cookBuff === "" ? "selected" : ""}>${esc(t("All buffs"))}</option>
          ${buffs.map(([ruB, info]) => `<option value="${esc(ruB)}" ${cookBuff === ruB ? "selected" : ""}>${esc(isEn ? info.en : ruB)} (${info.count})</option>`).join("")}
        </select>` : ""}
      </div>
    `;
  } else if (isCreatures) {
    const clk = getServerClock();
    const curS = clk.season === "winter" ? t("Winter") : (clk.season === "summer" ? t("Summer") : t("Spring"));
    const curP = clk.isDay ? t("Day") : t("Night");
    const regMap = new Map();
    const habMap = new Map();
    const kindCounts = { water: 0, land: 0, shore: 0 };
    for (const it of allItems) {
      const det = window.ITEM_DETAILS[it[0]];
      if (!det || det.t !== "c") continue;
      const kd = getCreatureKind(det, it[0]);
      if (kd) kindCounts[kd]++;
      if (det.ru[0]) {
        if (!regMap.has(det.ru[0])) regMap.set(det.ru[0], { en: det.en[0] || det.ru[0], count: 0 });
        regMap.get(det.ru[0]).count++;
      }
      if (det.ru[1]) {
        if (!habMap.has(det.ru[1])) habMap.set(det.ru[1], { en: det.en[1] || det.ru[1], count: 0 });
        habMap.get(det.ru[1]).count++;
      }
    }
    const regs = [...regMap.entries()].sort((a, b) => (isEn ? a[1].en : a[0]).localeCompare(isEn ? b[1].en : b[0], loc));
    const habs = [...habMap.entries()].sort((a, b) => (isEn ? a[1].en : a[0]).localeCompare(isEn ? b[1].en : b[0], loc));
    quickBarHtml = `
      <div class="quick-filter-bar" id="quickFilterBar" role="tablist" aria-label="Creature type">
        <button type="button" class="btn quick-filter-pill${creaKind === "" ? " active" : ""}" data-quick-val="" role="tab" aria-selected="${creaKind === "" ? "true" : "false"}"><span>${esc(t("All creatures"))}</span><span class="qf-count">${allItems.length}</span></button>
        <button type="button" class="btn quick-filter-pill${creaKind === "water" ? " active" : ""}" data-quick-val="water" role="tab" aria-selected="${creaKind === "water" ? "true" : "false"}"><span>${esc(t("Aquatic creatures"))}</span><span class="qf-count">${kindCounts.water}</span></button>
        <button type="button" class="btn quick-filter-pill${creaKind === "land" ? " active" : ""}" data-quick-val="land" role="tab" aria-selected="${creaKind === "land" ? "true" : "false"}"><span>${esc(t("Land creatures"))}</span><span class="qf-count">${kindCounts.land}</span></button>
        <button type="button" class="btn quick-filter-pill${creaKind === "shore" ? " active" : ""}" data-quick-val="shore" role="tab" aria-selected="${creaKind === "shore" ? "true" : "false"}"><span>${esc(t("Shore dwellers"))}</span><span class="qf-count">${kindCounts.shore}</span></button>
      </div>
    `;
    subBarHtml = `
      <div class="toolbar toolbar-sub">
        <button type="button" class="btn catch-now-btn${creaNow ? " active" : ""}" id="catchNowBtn">
          <span>${esc(t("Catch now"))}</span>
          <span class="tab-count" style="opacity:0.8">· ${esc(curP)}, ${esc(curS)}</span>
        </button>
        <select id="creaTimeSelect" class="select" aria-label="Time" ${creaNow ? "disabled" : ""}>
          <option value="" ${creaTime === "" ? "selected" : ""}>${esc(t("Any time"))}</option>
          <option value="day" ${creaTime === "day" ? "selected" : ""}>${esc(t("Day"))}</option>
          <option value="night" ${creaTime === "night" ? "selected" : ""}>${esc(t("Night"))}</option>
          <option value="24h" ${creaTime === "24h" ? "selected" : ""}>${esc(t("All Day"))}</option>
        </select>
        <select id="creaWeatherSelect" class="select" aria-label="Weather">
          <option value="" ${creaWeather === "" ? "selected" : ""}>${esc(t("Any weather"))}</option>
          <option value="clear" ${creaWeather === "clear" ? "selected" : ""}>${esc(t("Clear / any"))}</option>
          <option value="rain" ${creaWeather === "rain" ? "selected" : ""}>${esc(t("Rain"))}</option>
          <option value="snow" ${creaWeather === "snow" ? "selected" : ""}>${esc(t("Snow"))}</option>
        </select>
        <select id="creaSeasonSelect" class="select" aria-label="Season" ${creaNow ? "disabled" : ""}>
          <option value="" ${creaSeason === "" ? "selected" : ""}>${esc(t("All seasons"))}</option>
          <option value="spring" ${creaSeason === "spring" ? "selected" : ""}>${esc(t("Spring"))}</option>
          <option value="summer" ${creaSeason === "summer" ? "selected" : ""}>${esc(t("Summer"))}</option>
          <option value="winter" ${creaSeason === "winter" ? "selected" : ""}>${esc(t("Winter"))}</option>
        </select>
        <select id="creaRegionSelect" class="select" aria-label="Region">
          <option value="" ${creaRegion === "" ? "selected" : ""}>${esc(t("All regions"))}</option>
          ${regs.map(([ruR, info]) => `<option value="${esc(ruR)}" ${creaRegion === ruR ? "selected" : ""}>${esc(isEn ? info.en : ruR)} (${info.count})</option>`).join("")}
        </select>
        <select id="creaHabitatSelect" class="select" aria-label="Habitat">
          <option value="" ${creaHabitat === "" ? "selected" : ""}>${esc(t("All habitats"))}</option>
          ${habs.map(([ruH, info]) => `<option value="${esc(ruH)}" ${creaHabitat === ruH ? "selected" : ""}>${esc(isEn ? info.en : ruH)} (${info.count})</option>`).join("")}
        </select>
      </div>
    `;
  } else if (isClothing) {
    const grpCounts = { sets: 0, event: 0, gacha: 0, glenn: 0, dorjelang: 0, other: 0 };
    const slotCounts = new Map();
    const styleMap = new Map();
    for (const it of allItems) {
      const k = it[0];
      const g = origGrpMap.get(k) || "sets";
      if (g === "sets" || g === "glenn" || g === "dorjelang" || g === "other") grpCounts[g]++;
      const m = metaMap[k];
      if (!m) continue;
      if (m.cx === "event") grpCounts.event++;
      if (m.bn || m.cx === "gacha") grpCounts.gacha++;
      if (m.sl) slotCounts.set(m.sl, (slotCounts.get(m.sl) || 0) + 1);
      if (m.stRu) {
        if (!styleMap.has(m.stRu)) styleMap.set(m.stRu, { en: m.stEn || m.stRu, count: 0 });
        styleMap.get(m.stRu).count++;
      }
    }
    const grpOpts = [
      ["", t("All clothing"), allItems.length],
      ["sets", t("Sets"), grpCounts.sets],
      ["event", t("Event"), grpCounts.event],
      ["gacha", t("Banners (Gacha)"), grpCounts.gacha],
      ["glenn", t("Glenn's Goods"), grpCounts.glenn],
      ["dorjelang", t("Dorjelang's Hats"), grpCounts.dorjelang],
      ["other", t("Other"), grpCounts.other]
    ].filter(([k, , cnt]) => k === "" || cnt > 0);
    const styles = [...styleMap.entries()].sort((a, b) => (isEn ? a[1].en : a[0]).localeCompare(isEn ? b[1].en : b[0], loc));
    quickBarHtml = `
      <div class="quick-filter-bar" id="quickFilterBar" role="tablist" aria-label="Clothing type">
        <button type="button" class="btn quick-filter-pill${clothSlot === "" ? " active" : ""}" data-quick-val="" role="tab" aria-selected="${clothSlot === "" ? "true" : "false"}"><span>${esc(t("All types"))}</span><span class="qf-count">${allItems.length}</span></button>
        ${CLOTH_SLOTS.filter(sl => slotCounts.get(sl.id) > 0).map(sl => `<button type="button" class="btn quick-filter-pill${clothSlot === sl.id ? " active" : ""}" data-quick-val="${esc(sl.id)}" role="tab" aria-selected="${clothSlot === sl.id ? "true" : "false"}"><span>${esc(isEn ? sl.en : sl.ru)}</span><span class="qf-count">${slotCounts.get(sl.id)}</span></button>`).join("")}
      </div>
    `;
    subBarHtml = `
      <div class="toolbar toolbar-sub">
        <select id="clothGrpSelect" class="select" aria-label="Clothing section">
          ${grpOpts.map(([k, label, cnt]) => `<option value="${esc(k)}" ${clothGroup === k ? "selected" : ""}>${esc(label)} (${cnt})</option>`).join("")}
        </select>
        <select id="clothStyleSelect" class="select" aria-label="Clothing style">
          <option value="" ${clothStyle === "" ? "selected" : ""}>${esc(t("All styles"))}</option>
          ${styles.map(([ruS, info]) => `<option value="${esc(ruS)}" ${clothStyle === ruS ? "selected" : ""}>${esc(isEn ? info.en : ruS)} (${info.count})</option>`).join("")}
        </select>
      </div>
    `;
  } else if (isFurniture) {
    const grpCounts = { sets: 0, event: 0, gacha: 0, glenn: 0, diy: 0, neighbors: 0, other: 0 };
    const typeCounts = new Map();
    for (const it of allItems) {
      const k = it[0];
      const g = origGrpMap.get(k) || "sets";
      if (g === "sets" || g === "glenn" || g === "neighbors" || g === "other") grpCounts[g]++;
      const m = metaMap[k];
      if (!m) continue;
      if (m.cx === "event") grpCounts.event++;
      if (m.bn || m.cx === "gacha") grpCounts.gacha++;
      if (m.diy) grpCounts.diy++;
      if (m.fg) typeCounts.set(m.fg, (typeCounts.get(m.fg) || 0) + 1);
    }
    const seasonGiftIds = Array.isArray(window.EVENTS_DATA?.season?.giftSets) ? window.EVENTS_DATA.season.giftSets : [];
    const seasonGiftCnt = seasonGiftIds.length
      ? sets.filter(st => seasonGiftIds.includes(st.id)).reduce((n, st) => n + (st.items ? st.items.length : 0), 0)
      : 0;
    const grpOpts = [
      ["", t("All furniture"), allItems.length],
      ["seasonGifts", t("Seasonal keepsake gifts"), seasonGiftCnt],
      ["sets", t("Sets"), grpCounts.sets],
      ["event", t("Event furniture"), grpCounts.event],
      ["gacha", t("Banners (Gacha)"), grpCounts.gacha],
      ["glenn", t("Glenn's Goods"), grpCounts.glenn],
      ["diy", t("Craftable (DIY)"), grpCounts.diy],
      ["neighbors", t("Neighbors"), grpCounts.neighbors],
      ["other", t("Lumix-Store & other"), grpCounts.other]
    ].filter(([k, , cnt]) => k === "" || cnt > 0);
    quickBarHtml = `
      <div class="quick-filter-bar" id="quickFilterBar" role="tablist" aria-label="Furniture type">
        <button type="button" class="btn quick-filter-pill${furnType === "" ? " active" : ""}" data-quick-val="" role="tab" aria-selected="${furnType === "" ? "true" : "false"}"><span>${esc(t("All furniture types"))}</span><span class="qf-count">${allItems.length}</span></button>
        ${FURN_GROUPS.filter(fg => typeCounts.get(fg.id) > 0).map(fg => `<button type="button" class="btn quick-filter-pill${furnType === fg.id ? " active" : ""}" data-quick-val="${esc(fg.id)}" role="tab" aria-selected="${furnType === fg.id ? "true" : "false"}"><span>${esc(isEn ? fg.en : fg.ru)}</span><span class="qf-count">${typeCounts.get(fg.id)}</span></button>`).join("")}
      </div>
    `;
    subBarHtml = `
      <div class="toolbar toolbar-sub">
        <select id="furnGrpSelect" class="select" aria-label="Furniture section">
          ${grpOpts.map(([k, label, cnt]) => `<option value="${esc(k)}" ${furnGroup === k ? "selected" : ""}>${esc(label)} (${cnt})</option>`).join("")}
        </select>
      </div>
    `;
  } else if (isPlants) {
    const PLANT_TIERS = [
      { ru: "Обычный", en: "Common" },
      { ru: "Синий", en: "Blue" },
      { ru: "Фиолетовый", en: "Purple" },
      { ru: "Золотой", en: "Gold" }
    ];
    let cropCnt = 0;
    let flCnt = 0;
    let floraCnt = 0;
    const tierCounts = new Map(PLANT_TIERS.map(tr => [tr.ru, 0]));
    for (const it of allItems) {
      const det = window.ITEM_DETAILS && window.ITEM_DETAILS[it[0]];
      const kind = getPlantItemKind(it[0], det);
      if (kind === "flora") {
        floraCnt++;
      } else if (kind === "flower") {
        flCnt++;
        const trRu = det.ru && det.ru[0];
        if (trRu && tierCounts.has(trRu)) tierCounts.set(trRu, tierCounts.get(trRu) + 1);
      } else {
        cropCnt++;
      }
    }
    quickBarHtml = `
      <div class="quick-filter-bar" id="quickFilterBar" role="tablist" aria-label="Plant kind">
        <button type="button" class="btn quick-filter-pill${plantKind === "" ? " active" : ""}" data-quick-val="" role="tab" aria-selected="${plantKind === "" ? "true" : "false"}"><span>${esc(t("All plants"))}</span><span class="qf-count">${allItems.length}</span></button>
        <button type="button" class="btn quick-filter-pill${plantKind === "crop" ? " active" : ""}" data-quick-val="crop" role="tab" aria-selected="${plantKind === "crop" ? "true" : "false"}"><span>${esc(t("Crops"))}</span><span class="qf-count">${cropCnt}</span></button>
        <button type="button" class="btn quick-filter-pill${plantKind === "flower" ? " active" : ""}" data-quick-val="flower" role="tab" aria-selected="${plantKind === "flower" ? "true" : "false"}"><span>${esc(t("Flowers"))}</span><span class="qf-count">${flCnt}</span></button>
        <button type="button" class="btn quick-filter-pill${plantKind === "flora" ? " active" : ""}" data-quick-val="flora" role="tab" aria-selected="${plantKind === "flora" ? "true" : "false"}"><span>${esc(t("Trees, bushes & mushrooms"))}</span><span class="qf-count">${floraCnt}</span></button>
      </div>
    `;
    subBarHtml = `
      <div class="toolbar toolbar-sub">
        <select id="plantTierSelect" class="select" aria-label="Tier">
          <option value="" ${plantTier === "" ? "selected" : ""}>${esc(t("All tiers"))} (${flCnt})</option>
          ${PLANT_TIERS.map(tr => `<option value="${esc(tr.ru)}" ${plantTier === tr.ru ? "selected" : ""}>${esc(isEn ? tr.en : tr.ru)} (${tierCounts.get(tr.ru)})</option>`).join("")}
        </select>
      </div>
    `;
  } else if (isAch) {
    const pathMap = new Map();
    for (const s of sets) {
      if (s.pathRu && !pathMap.has(s.pathRu)) pathMap.set(s.pathRu, s.pathEn || s.pathRu);
    }
    subBarHtml = `
      <div class="toolbar toolbar-sub">
        <select id="achPathSelect" class="select" aria-label="Path">
          <option value="" ${achPath === "" ? "selected" : ""}>${esc(t("All paths"))} (${sets.length})</option>
          ${[...pathMap.entries()].map(([pRu, pEn]) => `<option value="${esc(pRu)}" ${achPath === pRu ? "selected" : ""}>${esc(isEn ? pEn : pRu)}</option>`).join("")}
        </select>
      </div>
    `;
  }

  const statsHtml = isAch
    ? `<div class="cat-view-prog-row">
        <b class="num" id="colAchStagesKpi">${achStats.doneStages} / ${achStats.totalStages}</b>
        <span class="prog-meta num" id="colAchLucaKpi" title="${esc(t("Luca bottles@@achLucaLabel"))}">${LUCA_BOTTLE_SVG}<span>${achStats.doneLuca} / ${achStats.totalLuca}</span></span>
        <div class="cat-view-progress" aria-hidden="true"><i id="colProgBar" style="transform:scaleX(${achStats.totalStages ? achStats.doneStages / achStats.totalStages : 0})"></i></div>
        <span class="num" id="colPctKpi">${achStats.pct}%</span>
      </div>`
    : `<div class="cat-view-prog-row">
        <b class="num" id="colItemsKpi">${st.doneItems} / ${st.totalItems}</b>
        <span class="prog-meta num" id="colSetsKpi">${st.doneSets} / ${st.totalSets} ${esc(t("sets"))}</span>
        <div class="cat-view-progress" aria-hidden="true"><i id="colProgBar" style="transform:scaleX(${st.totalItems ? st.doneItems / st.totalItems : 0})"></i></div>
        <span class="num" id="colPctKpi">${st.pct}%</span>
      </div>`;

  const statusOptionsHtml = isAch
    ? `<option value="all" ${colStatus === "all" ? "selected" : ""}>${esc(t("All"))}</option>
       <option value="todo" ${colStatus === "todo" ? "selected" : ""}>${esc(t("Missing"))}</option>
       <option value="partial" ${colStatus === "partial" ? "selected" : ""}>${esc(t("In progress"))}</option>
       <option value="done" ${colStatus === "done" ? "selected" : ""}>${esc(t("Collected"))}</option>
       <option value="hidden" ${colStatus === "hidden" ? "selected" : ""}>${esc(t("Hidden@@achHiddenOnly"))}</option>`
    : `<option value="all" ${colStatus === "all" ? "selected" : ""}>${esc(t("All"))}</option>
       <option value="todo" ${colStatus === "todo" ? "selected" : ""}>${esc(t("Missing"))}</option>
       <option value="done" ${colStatus === "done" ? "selected" : ""}>${esc(t("Collected"))}</option>
       <option value="wish" ${colStatus === "wish" ? "selected" : ""}>${esc(t("Wishlist ♥"))}</option>
       ${isCreatures ? `<option value="notDonated" ${colStatus === "notDonated" ? "selected" : ""}>${esc(t("Not donated"))}</option>` : ""}
       ${isFurniture ? `<option value="noDiy" ${colStatus === "noDiy" ? "selected" : ""}>${esc(t("Recipe not learned"))}</option>` : ""}`;

  const showReset = hasActiveCatFilters(c.id);

  const rewardDone = isAch ? achStats.doneStages : st.doneItems;
  const rewardTotal = isAch ? achStats.totalStages : st.totalItems;
  const rewardChipHtml = (typeof renderCollectionRewardHtml === "function")
    ? renderCollectionRewardHtml(c.id, rewardDone, rewardTotal, isAch)
    : "";

  document.getElementById("content").innerHTML = `
    <div class="card">
      <div class="section-head cat-head-with-reward">
        <div class="cat-header">
          <div class="cat-icon-box"${catIconBoxStyle(c.id)}>${renderCatIcon(c.id)}</div>
          <div>
            <h2>${esc(tr(c.name))}</h2>
            <p>${esc(tr(c.desc))}</p>
          </div>
        </div>
        ${rewardChipHtml}
      </div>

      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input id="colSearch" class="input" type="search" value="${esc(itemQuery)}" placeholder="${esc(isCooking ? t("Search dish, ingredient, or utensil") : t("Search set or item"))}">
        </div>
        <button type="button" class="btn filter-toggle-btn${colFiltersOpen ? " active" : ""}" id="colFiltersToggle" aria-expanded="${colFiltersOpen ? "true" : "false"}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
          <span>${esc(colFiltersOpen ? t("Hide filters") : t("Filters"))}</span>
          <span class="filter-active-dot${showReset ? "" : " hidden"}" id="colFiltersDot"></span>
        </button>
        ${((isClothing || isFurniture) && typeof renderPlannerToggleBtnHtml === "function") ? renderPlannerToggleBtnHtml(c.id) : ""}
        ${!isAch ? `
          <div class="view-toggle" role="group" aria-label="View mode">
            <button type="button" class="view-btn${colViewMode === "cards" ? " active" : ""}" id="viewCardsBtn" title="${esc(t("Cards"))}" aria-label="${esc(t("Cards"))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
            </button>
            <button type="button" class="view-btn${colViewMode === "rows" ? " active" : ""}" id="viewRowsBtn" title="${esc(t("Rows"))}" aria-label="${esc(t("Rows"))}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            </button>
          </div>
        ` : ""}
      </div>
      ${quickBarHtml}
      <div class="filters-drawer${colFiltersOpen ? "" : " hidden"}" id="colFiltersDrawer">
        <div class="toolbar toolbar-sub">
          <select id="colSortSelect" class="select" aria-label="Sort">
            ${sortOpts.map(([v, label]) => `<option value="${esc(v)}" ${colSort === v ? "selected" : ""}>${esc(label)}</option>`).join("")}
          </select>
          <select id="colStatusFilter" class="select" aria-label="Status">
            ${statusOptionsHtml}
          </select>
          <button type="button" class="btn${showReset ? "" : " hidden"}" id="colResetFilters">${esc(t("Reset"))}</button>
        </div>
        ${subBarHtml}
      </div>
    </div>

    <div id="plannerPanelHost">${((isClothing || isFurniture) && typeof renderPlannerPanelHtml === "function") ? renderPlannerPanelHtml(c.id) : ""}</div>
    ${(isCreatures && typeof renderHomeCatchNowHtml === "function") ? renderHomeCatchNowHtml() : ""}
    <div id="colList"></div>
    ${legacyHtml}
  `;

  const refreshList = () => {
    renderOmnidexList(c.id, sets);
    const hasAct = hasActiveCatFilters(c.id);
    const rb = document.getElementById("colResetFilters");
    if (rb) rb.classList.toggle("hidden", !hasAct);
    const dot = document.getElementById("colFiltersDot");
    if (dot) dot.classList.toggle("hidden", !hasAct);
  };
  document.getElementById("colFiltersToggle").onclick = () => {
    colFiltersOpen = !colFiltersOpen;
    const btn = document.getElementById("colFiltersToggle");
    const drawer = document.getElementById("colFiltersDrawer");
    if (drawer) drawer.classList.toggle("hidden", !colFiltersOpen);
    if (btn) {
      btn.classList.toggle("active", colFiltersOpen);
      btn.setAttribute("aria-expanded", colFiltersOpen ? "true" : "false");
      const lbl = btn.querySelector("span");
      if (lbl) lbl.textContent = colFiltersOpen ? t("Hide filters") : t("Filters");
    }
  };
  const debouncedColRefresh = debounce(refreshList, 130);

  document.getElementById("colSearch").oninput = e => {
    itemQuery = e.target.value;
    if (!itemQuery) refreshList();
    else debouncedColRefresh();
  };
  document.getElementById("colSortSelect").onchange = e => {
    setColSort(c.id, e.target.value);
    refreshList();
  };
  document.getElementById("colStatusFilter").onchange = e => {
    colStatus = e.target.value;
    refreshList();
  };
  const vcBtn = document.getElementById("viewCardsBtn");
  const vrBtn = document.getElementById("viewRowsBtn");
  if (vcBtn && vrBtn) {
    const setMode = (m) => {
      if (colViewMode === m) return;
      colViewMode = m;
      localStorage.setItem("ppt_view_mode", m);
      vcBtn.classList.toggle("active", m === "cards");
      vrBtn.classList.toggle("active", m === "rows");
      refreshList();
    };
    vcBtn.onclick = () => setMode("cards");
    vrBtn.onclick = () => setMode("rows");
  }
  document.getElementById("colResetFilters").onclick = () => {
    itemQuery = "";
    colStatus = "all";
    setColSort(c.id, "default");
    if (isCooking) { cookTool = ""; cookLevel = ""; cookBuff = ""; }
    if (isClothing) { clothGroup = ""; clothSlot = ""; clothStyle = ""; }
    if (isFurniture) { furnGroup = ""; furnType = ""; }
    if (isCreatures) { creaNow = false; creaKind = ""; creaTime = ""; creaWeather = ""; creaSeason = ""; creaRegion = ""; creaHabitat = ""; }
    if (isPlants) { plantKind = ""; plantTier = ""; }
    if (isAch) { achPath = ""; }
    renderOmnidexCategoryView(c, sets);
  };

  if (isCooking) {
    const toolSel = document.getElementById("cookToolSelect");
    const lvSel = document.getElementById("cookLevelSelect");
    const buffSel = document.getElementById("cookBuffSelect");
    if (toolSel) toolSel.onchange = e => { cookTool = e.target.value; refreshList(); };
    if (lvSel) lvSel.onchange = e => { cookLevel = e.target.value; refreshList(); };
    if (buffSel) buffSel.onchange = e => { cookBuff = e.target.value; refreshList(); };
  }
  const quickBar = document.getElementById("quickFilterBar");
  if (quickBar) {
    quickBar.onclick = e => {
      const btn = e.target.closest("[data-quick-val]");
      if (!btn) return;
      const val = btn.dataset.quickVal;
      if (isCreatures) creaKind = val;
      else if (isPlants) plantKind = val;
      else if (isClothing) {
        clothSlot = val;
        const nextSort = val ? "bySlot" : "default";
        setColSort(c.id, nextSort);
        const sortSel = document.getElementById("colSortSelect");
        if (sortSel) sortSel.value = nextSort;
      } else if (isFurniture) {
        furnType = val;
        const nextSort = val ? "byType" : "default";
        setColSort(c.id, nextSort);
        const sortSel = document.getElementById("colSortSelect");
        if (sortSel) sortSel.value = nextSort;
      }
      quickBar.querySelectorAll("[data-quick-val]").forEach(b => {
        const isAct = b === btn;
        b.classList.toggle("active", isAct);
        b.setAttribute("aria-selected", isAct ? "true" : "false");
      });
      refreshList();
    };
  }
  if (isCreatures) {
    document.getElementById("catchNowBtn").onclick = () => {
      creaNow = !creaNow;
      renderOmnidexCategoryView(c, sets);
    };
    document.getElementById("creaTimeSelect").onchange = e => { creaTime = e.target.value; refreshList(); };
    document.getElementById("creaWeatherSelect").onchange = e => { creaWeather = e.target.value; refreshList(); };
    document.getElementById("creaSeasonSelect").onchange = e => { creaSeason = e.target.value; refreshList(); };
    document.getElementById("creaRegionSelect").onchange = e => { creaRegion = e.target.value; refreshList(); };
    document.getElementById("creaHabitatSelect").onchange = e => { creaHabitat = e.target.value; refreshList(); };
  }
  if (isClothing) {
    document.getElementById("clothGrpSelect").onchange = e => { clothGroup = e.target.value; refreshList(); };
    document.getElementById("clothStyleSelect").onchange = e => { clothStyle = e.target.value; refreshList(); };
  }
  if (isFurniture) {
    document.getElementById("furnGrpSelect").onchange = e => { furnGroup = e.target.value; refreshList(); };
  }
  if (isPlants) {
    document.getElementById("plantTierSelect").onchange = e => { plantTier = e.target.value; refreshList(); };
  }
  if (isAch) {
    const pSel = document.getElementById("achPathSelect");
    if (pSel) pSel.onchange = e => { achPath = e.target.value; refreshList(); };
  }

  bindOmnidexDelegation();
  if ((isClothing || isFurniture) && typeof bindPlannerEvents === "function") bindPlannerEvents(c.id);
  if (isCreatures && typeof bindHomeCatchNowEvents === "function") bindHomeCatchNowEvents();
  renderOmnidexList(c.id, sets);
  if (legacyList.length) bindCategoryItems(c.id);
}

function renderCategoryView(c) {
  const sets = getOmnidexSets(c.id);
  if (sets) return renderOmnidexCategoryView(c, sets);
  const list = state.custom[c.id] || [];
  const doneCnt = list.filter(x => x.done).length;
  const ratio = list.length ? doneCnt / list.length : 0;
  const pct = Math.round(ratio * 100);
  document.getElementById("content").innerHTML = `
    <div class="card">
      ${renderCategoryHeader(c.id, tr(c.name), tr(c.desc))}

      <div class="cat-view-prog-row">
        <b class="num"><span id="catDoneCount">${doneCnt}</span> / <span id="catAddedCount">${list.length}</span></b>
        <div class="cat-view-progress" aria-hidden="true"><i id="catProgBar" style="transform:scaleX(${ratio})"></i></div>
        <span class="num" id="catProgPct">${pct}%</span>
      </div>

      <div class="toolbar">
        <div class="search-box">
          ${ICONS.search}
          <input id="itemSearch" class="input" type="search" value="${esc(itemQuery)}" placeholder="${esc(t("Search"))}">
        </div>
        <select id="subFilter" class="select">
          <option value="">${esc(t("All subcategories"))}</option>
          ${c.sub.map(s => `<option value="${esc(s)}" ${itemSub === s ? "selected" : ""}>${esc(tr(s))}</option>`).join("")}
        </select>
      </div>

      <form class="add-form" id="addItemForm">
        <input id="newItem" class="input" type="text" placeholder="${esc(t("Item name"))}">
        <select id="newSub" class="select">
          <option value="">${esc(t("Subcategory"))}</option>
          ${c.sub.map(s => `<option value="${esc(s)}">${esc(tr(s))}</option>`).join("")}
        </select>
        <button type="submit" class="btn btn-primary">${ICONS.plus}<span>${esc(t("Add"))}</span></button>
      </form>

      <div id="items" class="item-grid" style="margin-top:16px">${renderItemGridHtml(c.id)}</div>
    </div>
  `;

  document.getElementById("addItemForm").onsubmit = e => {
    e.preventDefault();
    const input = document.getElementById("newItem");
    const name = input.value.trim();
    const sub = document.getElementById("newSub").value;
    if (!name) return;
    if (!Array.isArray(state.custom[c.id])) state.custom[c.id] = [];
    state.custom[c.id].push({ name, sub, done: false });
    save();
    input.value = "";
    updateCustomCatProg(c.id);
    document.getElementById("items").innerHTML = renderItemGridHtml(c.id);
    bindCategoryItems(c.id);
  };
  const updateCatItems = () => {
    const itemsEl = document.getElementById("items");
    if (!itemsEl) return;
    itemsEl.innerHTML = renderItemGridHtml(c.id);
    bindCategoryItems(c.id);
  };
  const debouncedCatSearch = debounce(updateCatItems, 100);
  document.getElementById("itemSearch").oninput = e => {
    itemQuery = e.target.value;
    if (!itemQuery) updateCatItems();
    else debouncedCatSearch();
  };
  document.getElementById("subFilter").onchange = e => {
    itemSub = e.target.value;
    document.getElementById("items").innerHTML = renderItemGridHtml(c.id);
    bindCategoryItems(c.id);
  };

  bindCategoryItems(c.id);
}

function renderSourcesView() {
  document.getElementById("content").innerHTML = `
    <div class="card">
      ${renderCategoryHeader("sources", t("External sources"), t("Community databases for verifying your collection"))}

      <div class="source-grid">
        ${sources.map(([title, url, desc, domain]) => {
          const href = (language === "en" && domain === "mumu-petitplanet.com") ? url.replace("/ru/", "/en/") : url;
          return `
          <a class="source-card" href="${href}" target="_blank" rel="noopener noreferrer">
            <div>
              <div class="source-title">
                <span>${esc(tr(title))}</span>
                ${ICONS.external}
              </div>
              <div class="source-desc">${esc(tr(desc))}</div>
            </div>
            <div class="source-domain">${esc(domain)}</div>
          </a>
        `;
        }).join("")}
      </div>
    </div>

    <div class="card">
      <div class="section-head">
        <div>
          <h2>${esc(t("Backup & reset"))}</h2>
          <p>${esc(t("Autosave is active. Export JSON for manual transfer"))}</p>
        </div>
      </div>
      <div class="actions">
        <button type="button" class="btn" id="export">${ICONS.download}<span>${esc(t("Export JSON"))}</span></button>
        <button type="button" class="btn" id="import">${ICONS.upload}<span>${esc(t("Import JSON"))}</span></button>
        <input type="file" id="importFile" accept="application/json" class="hidden">
        <button type="button" class="btn btn-danger" id="reset">${ICONS.trash}<span>${esc(t("Reset progress"))}</span></button>
      </div>
    </div>
  `;

  document.getElementById("export").onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "petit-diary-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  document.getElementById("import").onclick = () => document.getElementById("importFile").click();
  document.getElementById("importFile").onchange = async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== "object" || !parsed.owned || !parsed.custom) throw new Error("bad");
      state = normalizeState(parsed);
      save();
      render();
      alert(t("Backup restored"));
    } catch {
      alert(t("Could not read the backup file"));
    }
  };
  document.getElementById("reset").onclick = () => {
    if (confirm(t("Delete all saved progress on this device?"))) {
      state = normalizeState({ profile: state.profile });
      active = "flowers";
      save();
      render();
    }
  };
}
