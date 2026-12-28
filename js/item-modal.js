function findFlowerRecipeByEn(enName) {
  const low = (enName || "").toLowerCase();
  for (let i = 0; i < flowerData.length; i++) {
    const [, spEn, , recipes] = flowerData[i];
    const [slug] = FLOWER_META[i];
    if (!low.endsWith(spEn.toLowerCase())) continue;
    for (const r of recipes) {
      const resEn = (slug === "purple-stock" && r[2] === "Звёздный") ? "Nightstar" : (TERMS_EN[r[2]] || r[2]);
      if (low === `${resEn.toLowerCase()} ${spEn.toLowerCase()}`) {
        const p0 = language === "en" ? trColor(slug, r[0]) : r[0];
        const p1 = language === "en" ? trColor(slug, r[1]) : r[1];
        return `${p0} × ${p1}`;
      }
    }
  }
  return "";
}

function renderItemHeroHtml(imgPath, altTitle, title, setText) {
  return `
    <div class="detail-hero">
      <div class="detail-icon">
        <img src="${esc(resolveImg(imgPath))}" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
      </div>
      <div class="detail-titles">
        ${altTitle && altTitle !== title ? `<div class="detail-sub">${esc(altTitle)}</div>` : ""}
        <div class="detail-set">${esc(setText)}</div>
      </div>
    </div>
  `;
}

let _furnByMatCache = null;
function getFurnitureByMaterial(key, enName) {
  if (!_furnByMatCache) {
    const byKey = new Map();
    const byEn = new Map();
    const recipes = window.FURNITURE_RECIPES || {};
    const mats = window.FURNITURE_MATERIALS || {};
    const fSets = (window.OMNIDEX_DATA && window.OMNIDEX_DATA.furniture) || [];
    const furnMap = new Map();
    for (const s of fSets) {
      if (!Array.isArray(s.items)) continue;
      for (const it of s.items) {
        if (!furnMap.has(it[0])) furnMap.set(it[0], { key: it[0], ru: it[1] || "", en: it[2] || it[1] || "", img: it[3] || "" });
      }
    }
    for (const [fKey, rec] of Object.entries(recipes)) {
      if (!rec || !Array.isArray(rec.ings)) continue;
      const fItem = furnMap.get(fKey);
      if (!fItem) continue;
      for (const [mEn] of rec.ings) {
        if (!mEn) continue;
        const mLow = String(mEn).toLowerCase();
        if (!byEn.has(mLow)) byEn.set(mLow, []);
        byEn.get(mLow).push(fItem);
        const mObj = mats[mEn];
        if (mObj && mObj.key) {
          if (!byKey.has(mObj.key)) byKey.set(mObj.key, []);
          byKey.get(mObj.key).push(fItem);
        }
      }
    }
    _furnByMatCache = { byKey, byEn };
  }
  const seen = new Set();
  const out = [];
  const addAll = arr => {
    if (!arr) return;
    for (const f of arr) {
      if (seen.has(f.key)) continue;
      seen.add(f.key);
      out.push(f);
    }
  };
  if (key) addAll(_furnByMatCache.byKey.get(key));
  if (enName) addAll(_furnByMatCache.byEn.get(String(enName).toLowerCase()));
  return out;
}

let activeModalCtx = null;
function openItemModal(catId, setId, key) {
  let sets = getOmnidexSets(catId);
  let setObj = sets ? (sets.find(s => s.id === setId) || sets.find(s => s.items.some(it => it[0] === key))) : null;
  let item = setObj ? setObj.items.find(it => it[0] === key) : null;
  if (!item && window.OMNIDEX_DATA) {
    for (const cId of Object.keys(window.OMNIDEX_DATA)) {
      const cSets = window.OMNIDEX_DATA[cId];
      if (!Array.isArray(cSets)) continue;
      const s = cSets.find(x => Array.isArray(x.items) && x.items.some(it => it[0] === key));
      if (s) {
        catId = cId;
        sets = cSets;
        setObj = s;
        item = s.items.find(it => it[0] === key);
        break;
      }
    }
  }
  if (!item) return;

  const [, ruName, enName, imgPath] = item;
  const base = window.OMNIDEX_BASE || "https://mumu-petitplanet.com";
  const isEn = language === "en";
  const title = isEn ? enName : ruName;
  const altTitle = isEn ? ruName : enName;
  const setTitle = isEn ? setObj.en : setObj.ru;
  const done = !!state.owned[`col-${key}`];
  const rows = [];

  const addRow = (label, value, isHtml) => {
    if (!value) return;
    rows.push(`<span class="detail-k">${esc(label)}</span><span class="detail-v">${isHtml ? value : esc(value)}</span>`);
  };
  const addBannerMetaRows = () => {
    const meta = window.ITEM_META && window.ITEM_META[key];
    if (meta && meta.cx === "event") addRow(t("Status"), t("Event only"));
    if (meta && meta.bn && window.GACHA_BANNERS && window.GACHA_BANNERS[meta.bn]) {
      const b = window.GACHA_BANNERS[meta.bn];
      const modeTxt = pickText(b.modeRu, b.modeEn);
      const bTxt = pickText(b.ru, b.en) + (modeTxt ? ` (${modeTxt})` : "");
      addRow(t("Banner"), bTxt);
    }
  };

  if (catId === "cooking" && window.COOKING_RECIPES && window.COOKING_RECIPES[key]) {
    const rec = window.COOKING_RECIPES[key];
    addRow(t("Utensil"), isEn ? rec.toolEn : rec.toolRu);
    addRow(t("Quality"), isEn ? rec.lvEn : rec.lvRu);
    if (rec.ings && rec.ings.length) {
      const chips = rec.ings.map(ig => renderIngChip(ig, isEn, true)).join("");
      addRow(t("Ingredients"), `<div class="detail-ings">${chips}</div>`, true);
    } else if (rec.noteRu || rec.noteEn) {
      addRow(t("Where to find"), isEn ? rec.noteEn : rec.noteRu);
    }
    if (rec.pwr) addRow(t("Stamina"), String(rec.pwr));
    if (rec.cl) addRow(t("Lv."), String(rec.cl));
    if (rec.buffRu || rec.buffEn) addRow(isEn ? "Buff" : "Бафф", isEn ? rec.buffEn : rec.buffRu);
  } else {
    const det = window.ITEM_DETAILS ? window.ITEM_DETAILS[key] : null;
    const prefix = key.split(":")[0];

    if (catId === "plants" && prefix.startsWith("p") && window.CROP_DETAILS && window.CROP_DETAILS[prefix]) {
      const cd = window.CROP_DETAILS[prefix];
      const arr = isEn ? cd.en : cd.ru;
      addRow(t("Seeds"), arr[0]);
      addRow(t("Seed price"), arr[1]);
      addRow(t("Farming level"), arr[2]);
      addRow(t("Growth"), arr[3]);
      if (key.includes(":瘦小")) addRow(t("Form"), t("Often grows without watering or due to pests"));
      else if (key.includes(":奇异")) addRow(t("Form"), t("Special form from attentive care"));
      else if (key.includes(":丰硕")) addRow(t("Form"), t("Plump form from regular watering and care"));
      else if (key.includes(":梦幻果王")) addRow(t("Form"), t("Rarest Dreamcrown form"));
      else if (key.includes(":")) addRow(t("Form"), t("Grows with regular watering"));
    } else if (det && det.t === "c") {
      const arr = isEn ? det.en : det.ru;
      addRow(t("Region"), arr[0]);
      addRow(t("Habitat"), arr[1]);
      addRow(t("Season"), arr[2]);
      addRow(t("Time"), arr[3]);
      addRow(t("Weather"), arr[4]);
      if (det.pr) addRow(t("Sell price"), `${det.pr} ${t("Dough")}`);
    } else if (det && det.t === "f") {
      const arr = isEn ? det.en : det.ru;
      addBannerMetaRows();
      addRow(t("Where to find"), arr[0]);
      addRow(t("Type"), arr[1]);
      if (det.diy) addRow(t("Craftable (DIY)@@craftable"), t("Yes"));
      addRow(t("Buy price"), arr[2]);
      addRow(t("Sell price"), arr[3]);
    } else if (det && det.t === "o") {
      const arr = isEn ? det.en : det.ru;
      addBannerMetaRows();
      addRow(t("Where to find"), arr[0]);
      addRow(t("Type"), arr[1]);
      addRow(t("Buy price"), arr[2]);
      addRow(t("Style"), arr[3]);
    } else if (det && det.t === "fl") {
      const arr = isEn ? det.en : det.ru;
      const fd = window.FLOWER_PLANT_DETAILS ? window.FLOWER_PLANT_DETAILS[det.fid] : null;
      if (fd) {
        const hints = isEn ? fd.en : fd.ru;
        if (hints && hints.length) addRow(t("Where to find"), hints.join(" "));
      }
      const recipe = findFlowerRecipeByEn(enName);
      if (recipe) addRow(t("Breeding"), recipe);
      addRow(t("Quality"), arr[0]);
      addRow(t("Sell price"), arr[1]);
    } else if (det && det.t === "m") {
      const kvs = isEn ? det.en : det.ru;
      if (Array.isArray(kvs)) {
        for (const pair of kvs) addRow(pair[0], pair[1]);
      }
      const desc = isEn ? det.descEn : det.descRu;
      if (desc) addRow(t("Description"), desc);
    } else if (det && det.t === "a") {
      const arr = isEn ? det.en : det.ru;
      addRow(t("Task"), arr[0]);
      if (det.hid) addRow(isEn ? "Type" : "Тип", t("Hidden"));
    }
  }

  addRow(t("Group"), setTitle);

  if (catId === "achievements") {
    const stArr = getAchStagesArr(key);
    const renderAchModalBody = () => {
      const tot = getAchItemTotals(key);
      const isMax = tot.lv >= tot.max;
      const stageRows = stArr.map((s, idx) => {
        const lv = idx + 1;
        const on = lv <= tot.lv;
        const goal = isEn ? s[4] : s[3];
        return `<button type="button" class="ach-stage-row${on ? " on" : ""}" data-modal-ach-lv="${lv}">
          <span class="ach-st-paw">${PAW_SVG}</span>
          <span class="ach-st-lv">${esc(t("Lv. {n}", { n: lv }))}</span>
          <span class="ach-st-goal">${esc(goal)}</span>
          <span class="ach-st-rew"><span>+${fmtSp(s[1])}</span><span class="lc">${LUCA_BOTTLE_SVG}+${s[2]}</span></span>
        </button>`;
      }).join("");
      document.getElementById("itemModalBody").innerHTML = `
        ${renderItemHeroHtml(imgPath, altTitle, title, `${setTitle} · ${tot.lv}/${tot.max}`)}
        <div class="detail-list">
          ${rows.join("")}
          <span class="detail-k">${esc(t("Luca bottles@@achLucaLabel"))}</span><span class="detail-v"><span class="ach-luca-pill">${LUCA_BOTTLE_SVG}<span>${tot.doneLuca} / ${tot.maxLuca}</span></span></span>
          <span class="detail-k">${esc(t("Footprints"))}</span><span class="detail-v num">${fmtSp(tot.doneFp)} / ${fmtSp(tot.maxFp)}</span>
        </div>
        <div class="ach-stage-table">${stageRows}</div>
        <div class="actions">
          <button type="button" class="btn ${isMax ? "" : "btn-primary"}" style="flex:1" id="itemModalToggle">
            ${esc(isMax ? t("Reset stages") : t("Complete all stages"))}
          </button>
        </div>
      `;
      const syncAch = () => {
        save();
        updateAchCardUi(key);
        for (const s of getEffectiveSets(catId, sets)) {
          if (s.items.some(it => it[0] === key)) updateSetCardUi(s, catId);
        }
        updateOmnidexKpis(sets);
        if (colStatus !== "all") renderOmnidexList(catId, sets);
        renderAchModalBody();
      };
      document.querySelectorAll("[data-modal-ach-lv]").forEach(btn => {
        btn.onclick = () => {
          const clicked = Number(btn.dataset.modalAchLv);
          const cur = getAchStage(key);
          setAchStage(key, clicked === cur ? clicked - 1 : clicked);
          syncAch();
        };
      });
      document.getElementById("itemModalToggle").onclick = () => {
        setAchStage(key, isMax ? 0 : getAchMaxStage(key));
        syncAch();
      };
    };
    activeModalCtx = { catId, sets, key };
    document.getElementById("itemModalTitle").textContent = title;
    renderAchModalBody();
    itemModal.classList.remove("hidden");
    return;
  }

  const wished = !!(state.wish && state.wish[`col-${key}`]);
  const isCreature = catId === "creatures";
  const isDiyFurn = catId === "furniture" && !!(window.ITEM_META?.[key]?.diy || window.ITEM_DETAILS?.[key]?.diy);
  const donated = !!(state.donated && state.donated[`col-${key}`]);
  const starVal = (state.stars && state.stars[`col-${key}`]) || 0;
  const diyDone = !!(state.diyLearned && state.diyLearned[`col-${key}`]);

  const extBarHtml = isCreature
    ? `<div class="modal-ext-bar">
        <button type="button" class="btn btn-sm${donated ? " btn-primary" : ""}" id="itemModalDonated">${donated ? "✓ " : ""}${esc(t("Donated to Ecohouse"))}</button>
        <div class="star-picker" role="group" aria-label="${esc(t("Best star"))}">
          ${[0, 1, 2, 3].map(sv => `<button type="button" class="star-btn${starVal === sv ? " active" : ""}" data-modal-star="${sv}">${sv === 0 ? "—" : "★".repeat(sv)}</button>`).join("")}
        </div>
      </div>`
    : (isDiyFurn
      ? `<div class="modal-ext-bar">
          <button type="button" class="btn btn-sm${diyDone ? " btn-primary" : ""}" id="itemModalDiy">${diyDone ? "✓ " : ""}${esc(t("Inspo Card learned"))}</button>
        </div>`
      : "");

  const relNb = getNeighborGiftMatches(catId, key, ruName, enName, setObj);
  const relLoved = relNb.filter(r => r.lv === "loved");
  const relLiked = relNb.filter(r => r.lv === "liked");
  const relBad = relNb.filter(r => r.lv === "disliked");
  const renderRelChip = (r) => {
    const cls = r.lv === "loved" ? "loved" : (r.lv === "disliked" ? "disliked" : "liked");
    const ico = r.lv === "loved" ? `<span class="lv-heart">♥</span>` : (r.lv === "disliked" ? `<span class="lv-bad">✕</span>` : `<span class="lv-ok">★</span>`);
    const reason = r.tag ? `<span class="rel-reason">· ${esc(r.tag)}</span>` : "";
    return `<button type="button" class="rel-chip ${cls}" data-rel-nb="${esc(r.n.id)}"><img src="${esc(r.n.img)}" alt=""><span>${esc(isEn ? r.n.en : r.n.ru)}</span>${ico}${reason}</button>`;
  };
  const relNbHtml = relNb.length
    ? `<div class="modal-rel-sec">
        <div class="modal-rel-title">${esc(t("Neighbor gifts"))}</div>
        ${relLoved.length ? `<div class="rel-group-lbl">${esc(t("Loved by"))}</div><div class="modal-rel-chips">${relLoved.map(renderRelChip).join("")}</div>` : ""}
        ${relLiked.length ? `<div class="rel-group-lbl">${esc(t("Liked by"))}</div><div class="modal-rel-chips">${relLiked.map(renderRelChip).join("")}</div>` : ""}
        ${relBad.length ? `<div class="rel-group-lbl">${esc(t("Disliked by"))}</div><div class="modal-rel-chips">${relBad.map(renderRelChip).join("")}</div>` : ""}
      </div>`
    : "";

  const relDishes = (catId === "creatures" || catId === "plants" || catId === "other") ? getRecipeMatches(ruName, enName) : [];
  const relDishHtml = relDishes.length
    ? `<div class="modal-rel-sec">
        <div class="modal-rel-title">${esc(t("Used in recipes"))} (${relDishes.length})</div>
        <div class="modal-rel-chips">
          ${relDishes.slice(0, 10).map(d => `<button type="button" class="rel-chip dish" data-rel-dish="${esc(d.key)}"><img src="${esc(resolveImg(d.img))}" alt="" onerror="this.remove()"><span>${esc(isEn ? d.en : d.ru)}</span></button>`).join("")}
          ${relDishes.length > 10 ? `<span class="rel-chip" style="cursor:default;opacity:.7">+${relDishes.length - 10}</span>` : ""}
        </div>
      </div>`
    : "";

  const relFurn = (catId === "creatures" || catId === "plants" || catId === "other") ? getFurnitureByMaterial(key, enName) : [];
  const relFurnHtml = relFurn.length
    ? `<div class="modal-rel-sec">
        <div class="modal-rel-title">${esc(t("Used in furniture crafting"))} (${relFurn.length})</div>
        <div class="modal-rel-chips">
          ${relFurn.slice(0, 24).map(f => `<button type="button" class="rel-chip furn" data-rel-furn="${esc(f.key)}"><img src="${esc(resolveImg(f.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()"><span>${esc(isEn ? f.en : f.ru)}</span></button>`).join("")}
          ${relFurn.length > 24 ? `<span class="rel-chip" style="cursor:default;opacity:.7">+${relFurn.length - 24}</span>` : ""}
        </div>
      </div>`
    : "";

  const relIslets = (window.PPT_VOYAGE && (catId === "creatures" || catId === "plants" || catId === "other" || catId === "flowers"))
    ? window.PPT_VOYAGE.findIsletsForItem(enName, catId)
    : [];
  let relVoyageZones = [];
  if (relIslets.length === 0 && window.PPT_VOYAGE) {
    const det = window.ITEM_DETAILS && window.ITEM_DETAILS[key];
    const hintParts = [];
    if (det && Array.isArray(det.ru) && det.ru[0]) hintParts.push(String(det.ru[0]));
    if (det && det.t === "fl" && window.FLOWER_PLANT_DETAILS && window.FLOWER_PLANT_DETAILS[det.fid]?.ru) {
      hintParts.push(window.FLOWER_PLANT_DETAILS[det.fid].ru.join(" "));
    }
    const hintText = hintParts.join(" ").toLowerCase();
    if (/астровояж|остров|снежный сезон|хэся|тафис/.test(hintText)) {
      const matchedIds = new Set();
      if (hintText.includes("снежный сезон")) matchedIds.add("h84");
      if (hintText.includes("хэся")) matchedIds.add("h83");
      if (hintText.includes("тафис")) matchedIds.add("t31");
      if (matchedIds.size > 0) {
        relVoyageZones = window.PPT_VOYAGE.ZONES.filter(z => matchedIds.has(z.id));
      } else {
        relVoyageZones = window.PPT_VOYAGE.ZONES.slice();
      }
    }
  }
  const relIsletHtml = relIslets.length
    ? `<div class="modal-rel-sec">
        <div class="modal-rel-title">${esc(isEn ? "Starsea Voyage islets" : "Островки Астровояжа")} (${relIslets.length})</div>
        <div class="modal-rel-chips">
          ${relIslets.map(m => {
            const tm = m.timeFlag === "day" ? (isEn ? "Day" : "День") : (m.timeFlag === "night" ? (isEn ? "Night" : "Ночь") : "");
            return `<button type="button" class="rel-chip voyage" data-rel-islet="${esc(m.islet.id)}"><img src="assets/voyage/pin-${esc(m.islet.type)}.webp" alt="" onerror="this.remove()"><span class="vy-rc-zone">${esc(m.zone ? m.zone.code : m.islet.zone)}</span><span>${esc(isEn ? m.islet.en : m.islet.ru)}</span>${tm ? `<span class="vy-rc-time">· ${tm}</span>` : ""}</button>`;
          }).join("")}
        </div>
      </div>`
    : (relVoyageZones.length
      ? `<div class="modal-rel-sec">
          <div class="modal-rel-title">${esc(isEn ? "Starsea Voyage" : "Астровояж")}</div>
          <div class="modal-rel-chips">
            ${relVoyageZones.map(z => `<button type="button" class="rel-chip voyage" data-rel-voyage-zone="${esc(z.id)}"><span class="vy-rc-zone">${esc(z.code)}</span><span>${esc(isEn ? z.en : z.ru)}</span></button>`).join("")}
          </div>
        </div>`
      : "");

  const itemBn = (catId === "furniture" || catId === "clothing") ? (window.ITEM_META?.[key]?.bn || "") : "";
  const bnObj = itemBn && window.GACHA_BANNERS?.[itemBn] ? window.GACHA_BANNERS[itemBn] : null;
  const relItems = bnObj ? getBannerItems(itemBn, catId) : ((catId === "furniture" || catId === "clothing") ? setObj.items : []);
  const relTitleBase = bnObj ? `${t("Banner")}: ${isEn ? bnObj.en : bnObj.ru}` : t("In this set");
  const relSetHtml = (relItems.length > 1 && relItems.length <= 32)
    ? `<div class="modal-rel-sec">
        <div class="modal-rel-title" id="modalRelSetTitle">${esc(relTitleBase)} (${relItems.filter(it => !!state.owned[`col-${it[0]}`]).length} / ${relItems.length})</div>
        <div class="modal-set-strip">
          ${relItems.map(it => {
            const k = it[0];
            const d = !!state.owned[`col-${k}`];
            return `<button type="button" class="set-strip-tile${d ? " done" : ""}${k === key ? " current" : ""}" data-rel-sibling="${esc(k)}" title="${esc(isEn ? it[2] : it[1])}"><img src="${esc(resolveImg(it[3]))}" alt="" loading="lazy" onerror="this.remove()"></button>`;
          }).join("")}
        </div>
      </div>`
    : "";

  const furnRecipe = (catId === "furniture" && window.FURNITURE_RECIPES) ? window.FURNITURE_RECIPES[key] : null;
  const furnCraftHtml = (furnRecipe && Array.isArray(furnRecipe.ings) && furnRecipe.ings.length)
    ? `<div class="modal-rel-sec modal-craft-sec">
        <div class="modal-rel-title">${esc(t("Crafting materials"))} · ${esc(t("DIY Bench"))}${furnRecipe.srcRu || furnRecipe.srcEn ? ` · ${esc(t("Inspo Card"))}: ${esc(isEn ? (furnRecipe.srcEn || furnRecipe.srcRu) : (furnRecipe.srcRu || furnRecipe.srcEn))}` : ""}</div>
        <div class="modal-craft-chips">
          ${furnRecipe.ings.map(([mEn, qty]) => {
            const mat = window.FURNITURE_MATERIALS?.[mEn] || { ru: mEn, en: mEn, img: "" };
            const mName = isEn ? mat.en : mat.ru;
            const clickable = mat.key && mat.cat;
            if (clickable) {
              return `<button type="button" class="craft-mat-chip is-link" data-craft-cat="${esc(mat.cat)}" data-craft-key="${esc(mat.key)}">${mat.img ? `<img src="${esc(mat.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<span>${esc(mName)}</span><b>×${qty}</b></button>`;
            }
            return `<span class="craft-mat-chip">${mat.img ? `<img src="${esc(mat.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}<span>${esc(mName)}</span><b>×${qty}</b></span>`;
          }).join("")}
        </div>
      </div>`
    : "";

  document.getElementById("itemModalTitle").textContent = title;
  document.getElementById("itemModalBody").innerHTML = `
    ${renderItemHeroHtml(imgPath, altTitle, title, setTitle)}
    <div class="detail-list">${rows.join("")}</div>
    ${extBarHtml}
    <div class="actions">
      <button type="button" class="btn ${done ? "" : "btn-primary"}" style="flex:1" id="itemModalToggle">
        ${esc(done ? t("Remove from collected") : t("Mark as collected"))}
      </button>
      <button type="button" class="btn${wished ? " btn-primary" : ""}" id="itemModalWish" title="${esc(wished ? t("Wishlisted") : t("Wishlist"))}">
        ${wished ? "♥" : "♡"}
      </button>
    </div>
    ${typeof renderItemModalBoardAction === "function" ? renderItemModalBoardAction(catId, key) : ""}
    ${furnCraftHtml}
    ${relIsletHtml}
    ${relNbHtml}
    ${relDishHtml}
    ${relFurnHtml}
    ${relSetHtml}
  `;

  activeModalCtx = { catId, sets, key };
  document.getElementById("itemModalToggle").onclick = () => {
    const next = !state.owned[`col-${key}`];
    state.owned[`col-${key}`] = next;
    if (typeof syncPlantOwnedToFlowers === "function") syncPlantOwnedToFlowers(key, next);
    save();
    document.querySelectorAll(`[data-col-item="${key}"]`).forEach(el => {
      el.classList.toggle("done", next);
      const inp = el.querySelector("input");
      if (inp) inp.checked = next;
    });
    for (const s of getEffectiveSets(catId, sets)) {
      if (s.items.some(it => it[0] === key)) updateSetCardUi(s);
    }
    updateOmnidexKpis(sets);
    if (active === "home") {
      updateHomeBannerOwnedUi(key, next);
    } else if (active === "voyage") {
      document.querySelectorAll(`[data-vy-cre="${key}"]`).forEach(el => {
        el.classList.toggle("done", next);
        const inp = el.querySelector(`input[data-vy-col-key="${key}"]`);
        if (inp) inp.checked = next;
      });
      document.querySelectorAll(`[data-vy-spec-key="${key}"]`).forEach(b => {
        b.setAttribute("aria-pressed", next ? "true" : "false");
        b.closest(".vy-spec-chip")?.classList.toggle("is-done", next);
      });
    } else if (colStatus !== "all") {
      renderOmnidexList(catId, sets);
    }
    const btn = document.getElementById("itemModalToggle");
    if (btn) {
      btn.textContent = next ? t("Remove from collected") : t("Mark as collected");
      btn.classList.toggle("btn-primary", !next);
    }
    const sibTile = document.querySelector(`[data-rel-sibling="${key}"]`);
    if (sibTile) sibTile.classList.toggle("done", next);
    const relTitleEl = document.getElementById("modalRelSetTitle");
    if (relTitleEl && relItems.length) {
      relTitleEl.textContent = `${relTitleBase} (${relItems.filter(it => !!state.owned[`col-${it[0]}`]).length} / ${relItems.length})`;
    }
  };
  document.getElementById("itemModalWish").onclick = () => {
    state.wish = state.wish || {};
    const next = !state.wish[`col-${key}`];
    state.wish[`col-${key}`] = next;
    save();
    const wb = document.getElementById("itemModalWish");
    if (wb) { wb.textContent = next ? "♥" : "♡"; wb.classList.toggle("btn-primary", next); }
    document.querySelectorAll(`[data-wish-key="${key}"]`).forEach(b => b.classList.toggle("active", next));
    if (active === "voyage") {
      document.querySelectorAll(`[data-vy-wish="${key}"]`).forEach(b => b.classList.toggle("active", next));
    }
    if (active === catId && colStatus === "wish") renderOmnidexList(catId, sets);
  };
  const donBtn = document.getElementById("itemModalDonated");
  if (donBtn) {
    donBtn.onclick = () => {
      state.donated = state.donated || {};
      const next = !state.donated[`col-${key}`];
      state.donated[`col-${key}`] = next;
      save();
      donBtn.textContent = (next ? "✓ " : "") + t("Donated to Ecohouse");
      donBtn.classList.toggle("btn-primary", next);
      if (active === catId) renderOmnidexList(catId, sets);
    };
  }
  document.querySelectorAll("[data-modal-star]").forEach(sb => {
    sb.onclick = () => {
      const sv = Number(sb.dataset.modalStar);
      state.stars = state.stars || {};
      if (sv === 0) delete state.stars[`col-${key}`];
      else state.stars[`col-${key}`] = sv;
      save();
      document.querySelectorAll("[data-modal-star]").forEach(b => b.classList.toggle("active", Number(b.dataset.modalStar) === sv));
      if (active === catId) renderOmnidexList(catId, sets);
    };
  });
  const diyBtn = document.getElementById("itemModalDiy");
  if (diyBtn) {
    diyBtn.onclick = () => {
      state.diyLearned = state.diyLearned || {};
      const next = !state.diyLearned[`col-${key}`];
      state.diyLearned[`col-${key}`] = next;
      save();
      diyBtn.textContent = (next ? "✓ " : "") + t("Inspo Card learned");
      diyBtn.classList.toggle("btn-primary", next);
      if (active === catId) renderOmnidexList(catId, sets);
    };
  }
  document.querySelectorAll("[data-rel-islet]").forEach(b => {
    b.onclick = () => openVoyageIslet(b.dataset.relIslet);
  });
  document.querySelectorAll("[data-rel-voyage-zone]").forEach(b => {
    b.onclick = () => openVoyageZone(b.dataset.relVoyageZone);
  });
  document.querySelectorAll("[data-rel-nb]").forEach(b => {
    b.onclick = () => {
      itemModal.classList.add("hidden");
      activeNeighborId = b.dataset.relNb;
      switchActiveTab("neighbors");
    };
  });
  document.querySelectorAll("[data-rel-dish]").forEach(b => {
    b.onclick = () => openItemModal("cooking", "", b.dataset.relDish);
  });
  document.querySelectorAll("[data-rel-furn]").forEach(b => {
    b.onclick = () => openItemModal("furniture", "", b.dataset.relFurn);
  });
  document.querySelectorAll("[data-ing-key]").forEach(b => {
    b.onclick = () => openItemModal(b.dataset.ingCat, b.dataset.ingSet, b.dataset.ingKey);
  });
  document.querySelectorAll("[data-rel-sibling]").forEach(b => {
    b.onclick = () => openItemModal(catId, bnObj ? "" : setObj.id, b.dataset.relSibling);
  });
  document.querySelectorAll("[data-craft-key]").forEach(b => {
    b.onclick = () => openItemModal(b.dataset.craftCat, "", b.dataset.craftKey);
  });
  if (typeof bindItemModalBoardAction === "function") bindItemModalBoardAction(catId, key);

  itemModal.classList.remove("hidden");
}

const itemModal = document.getElementById("itemModal");
document.getElementById("closeItemBtn").onclick = () => itemModal.classList.add("hidden");
itemModal.addEventListener("click", e => { if (e.target === itemModal) itemModal.classList.add("hidden"); });
