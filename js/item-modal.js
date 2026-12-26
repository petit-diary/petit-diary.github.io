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

let activeModalCtx = null;
function openItemModal(catId, setId, key) {
  const sets = getOmnidexSets(catId);
  if (!sets) return;
  const setObj = sets.find(s => s.id === setId) || sets.find(s => s.items.some(it => it[0] === key));
  const item = setObj ? setObj.items.find(it => it[0] === key) : null;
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

  if (catId === "cooking" && window.COOKING_RECIPES && window.COOKING_RECIPES[key]) {
    const rec = window.COOKING_RECIPES[key];
    addRow(t("utensil"), isEn ? rec.toolEn : rec.toolRu);
    addRow(t("quality"), isEn ? rec.lvEn : rec.lvRu);
    if (rec.ings && rec.ings.length) {
      const chips = rec.ings.map(ig => renderIngChip(ig, isEn)).join("");
      addRow(t("ingredients"), `<div class="detail-ings">${chips}</div>`, true);
    } else if (rec.noteRu || rec.noteEn) {
      addRow(t("whereToFind"), isEn ? rec.noteEn : rec.noteRu);
    }
    if (rec.pwr) addRow(t("staminaShort"), String(rec.pwr));
    if (rec.cl) addRow(t("levelShort"), String(rec.cl));
    if (rec.buffRu || rec.buffEn) addRow(isEn ? "Buff" : "Бафф", isEn ? rec.buffEn : rec.buffRu);
  } else {
    const det = window.ITEM_DETAILS ? window.ITEM_DETAILS[key] : null;
    const prefix = key.split(":")[0];

    if (catId === "plants" && prefix.startsWith("p") && window.CROP_DETAILS && window.CROP_DETAILS[prefix]) {
      const cd = window.CROP_DETAILS[prefix];
      const arr = isEn ? cd.en : cd.ru;
      addRow(t("seeds"), arr[0]);
      addRow(t("seedPrice"), arr[1]);
      addRow(t("farmLevel"), arr[2]);
      addRow(t("growth"), arr[3]);
      if (key.includes(":瘦小")) addRow(t("formLabel"), t("formStunted"));
      else if (key.includes(":奇异")) addRow(t("formLabel"), t("formStrange"));
      else if (key.includes(":丰硕")) addRow(t("formLabel"), t("formPlump"));
      else if (key.includes(":梦幻果王")) addRow(t("formLabel"), t("formDream"));
      else if (key.includes(":")) addRow(t("formLabel"), t("formNormal"));
    } else if (det && det.t === "c") {
      const arr = isEn ? det.en : det.ru;
      addRow(t("region"), arr[0]);
      addRow(t("habitat"), arr[1]);
      addRow(t("season"), arr[2]);
      addRow(t("time"), arr[3]);
      addRow(t("weather"), arr[4]);
      if (det.pr) addRow(t("sellPrice"), `${det.pr} ${t("doughUnit")}`);
    } else if (det && det.t === "f") {
      const arr = isEn ? det.en : det.ru;
      const meta = window.ITEM_META && window.ITEM_META[key];
      if (meta && meta.cx === "event") addRow(t("eventStatusLabel"), t("eventOnlyLabel"));
      if (meta && meta.bn && window.GACHA_BANNERS && window.GACHA_BANNERS[meta.bn]) {
        const b = window.GACHA_BANNERS[meta.bn];
        const bTxt = (isEn ? b.en : b.ru) + ((isEn ? b.modeEn : b.modeRu) ? ` (${isEn ? b.modeEn : b.modeRu})` : "");
        addRow(t("bannerLabel"), bTxt);
      }
      addRow(t("whereToFind"), arr[0]);
      addRow(t("itemType"), arr[1]);
      if (det.diy) addRow(t("craftable"), t("yes"));
      addRow(t("buyPrice"), arr[2]);
      addRow(t("sellPrice"), arr[3]);
    } else if (det && det.t === "o") {
      const arr = isEn ? det.en : det.ru;
      const meta = window.ITEM_META && window.ITEM_META[key];
      if (meta && meta.cx === "event") addRow(t("eventStatusLabel"), t("eventOnlyLabel"));
      if (meta && meta.bn && window.GACHA_BANNERS && window.GACHA_BANNERS[meta.bn]) {
        const b = window.GACHA_BANNERS[meta.bn];
        const bTxt = (isEn ? b.en : b.ru) + ((isEn ? b.modeEn : b.modeRu) ? ` (${isEn ? b.modeEn : b.modeRu})` : "");
        addRow(t("bannerLabel"), bTxt);
      }
      addRow(t("whereToFind"), arr[0]);
      addRow(t("itemType"), arr[1]);
      addRow(t("buyPrice"), arr[2]);
      addRow(t("itemStyle"), arr[3]);
    } else if (det && det.t === "fl") {
      const arr = isEn ? det.en : det.ru;
      const fd = window.FLOWER_PLANT_DETAILS ? window.FLOWER_PLANT_DETAILS[det.fid] : null;
      if (fd) {
        const hints = isEn ? fd.en : fd.ru;
        if (hints && hints.length) addRow(t("whereToFind"), hints.join(" "));
      }
      const recipe = findFlowerRecipeByEn(enName);
      if (recipe) addRow(t("breeding"), recipe);
      addRow(t("quality"), arr[0]);
      addRow(t("sellPrice"), arr[1]);
    } else if (det && det.t === "m") {
      const kvs = isEn ? det.en : det.ru;
      if (Array.isArray(kvs)) {
        for (const pair of kvs) addRow(pair[0], pair[1]);
      }
      const desc = isEn ? det.descEn : det.descRu;
      if (desc) addRow(t("descLabel"), desc);
    } else if (det && det.t === "a") {
      const arr = isEn ? det.en : det.ru;
      addRow(t("taskLabel"), arr[0]);
      if (det.hid) addRow(isEn ? "Type" : "Тип", t("achHiddenTag"));
    }
  }

  addRow(t("inSet"), setTitle);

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
          <span class="ach-st-lv">${esc(t("achStageN", { n: lv }))}</span>
          <span class="ach-st-goal">${esc(goal)}</span>
          <span class="ach-st-rew"><span>+${fmtSp(s[1])}</span><span class="lc">${LUCA_BOTTLE_SVG}+${s[2]}</span></span>
        </button>`;
      }).join("");
      document.getElementById("itemModalBody").innerHTML = `
        <div class="detail-hero">
          <div class="detail-icon">
            <img src="${esc(resolveImg(imgPath))}" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
          </div>
          <div class="detail-titles">
            ${altTitle && altTitle !== title ? `<div class="detail-sub">${esc(altTitle)}</div>` : ""}
            <div class="detail-set">${esc(setTitle)} · ${tot.lv}/${tot.max}</div>
          </div>
        </div>
        <div class="detail-list">
          ${rows.join("")}
          <span class="detail-k">${esc(t("achLucaLabel"))}</span><span class="detail-v"><span class="ach-luca-pill">${LUCA_BOTTLE_SVG}<span>${tot.doneLuca} / ${tot.maxLuca}</span></span></span>
          <span class="detail-k">${esc(t("achFpLabel"))}</span><span class="detail-v num">${fmtSp(tot.doneFp)} / ${fmtSp(tot.maxFp)}</span>
        </div>
        <div class="ach-stage-table">${stageRows}</div>
        <div class="actions">
          <button type="button" class="btn ${isMax ? "" : "btn-primary"}" style="flex:1" id="itemModalToggle">
            ${esc(isMax ? t("achResetStage") : t("achMaxStage"))}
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
        <button type="button" class="btn btn-sm${donated ? " btn-primary" : ""}" id="itemModalDonated">${donated ? "🏛 ✓ " : "🏛 "}${esc(t("donatedLabel"))}</button>
        <div class="star-picker" role="group" aria-label="${esc(t("bestStarLabel"))}">
          ${[0, 1, 2, 3].map(sv => `<button type="button" class="star-btn${starVal === sv ? " active" : ""}" data-modal-star="${sv}">${sv === 0 ? "—" : "★".repeat(sv)}</button>`).join("")}
        </div>
      </div>`
    : (isDiyFurn
      ? `<div class="modal-ext-bar">
          <button type="button" class="btn btn-sm${diyDone ? " btn-primary" : ""}" id="itemModalDiy">${diyDone ? "✓ " : ""}${esc(t("diyLearnedLabel"))}</button>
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
        <div class="modal-rel-title">${esc(t("relNeighbors"))}</div>
        ${relLoved.length ? `<div class="rel-group-lbl">${esc(t("relLovedTitle"))}</div><div class="modal-rel-chips">${relLoved.map(renderRelChip).join("")}</div>` : ""}
        ${relLiked.length ? `<div class="rel-group-lbl">${esc(t("relLikedTitle"))}</div><div class="modal-rel-chips">${relLiked.map(renderRelChip).join("")}</div>` : ""}
        ${relBad.length ? `<div class="rel-group-lbl">${esc(t("relDislikedTitle"))}</div><div class="modal-rel-chips">${relBad.map(renderRelChip).join("")}</div>` : ""}
      </div>`
    : "";

  const relDishes = (catId === "creatures" || catId === "plants" || catId === "other") ? getRecipeMatches(ruName, enName) : [];
  const relDishHtml = relDishes.length
    ? `<div class="modal-rel-sec">
        <div class="modal-rel-title">${esc(t("relRecipes"))} (${relDishes.length})</div>
        <div class="modal-rel-chips">
          ${relDishes.slice(0, 10).map(d => `<button type="button" class="rel-chip dish" data-rel-dish="${esc(d.key)}"><img src="${esc(resolveImg(d.img))}" alt="" onerror="this.remove()"><span>${esc(isEn ? d.en : d.ru)}</span></button>`).join("")}
          ${relDishes.length > 10 ? `<span class="rel-chip" style="cursor:default;opacity:.7">+${relDishes.length - 10}</span>` : ""}
        </div>
      </div>`
    : "";

  const relIslets = (window.PPT_VOYAGE && (catId === "creatures" || catId === "plants" || catId === "other" || catId === "flowers"))
    ? window.PPT_VOYAGE.findIsletsForItem(enName, catId)
    : [];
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
    : "";

  const itemBn = (catId === "furniture" || catId === "clothing") ? (window.ITEM_META?.[key]?.bn || "") : "";
  const bnObj = itemBn && window.GACHA_BANNERS?.[itemBn] ? window.GACHA_BANNERS[itemBn] : null;
  const relItems = bnObj ? getBannerItems(itemBn, catId) : ((catId === "furniture" || catId === "clothing") ? setObj.items : []);
  const relTitleBase = bnObj ? `${t("bannerLabel")}: ${isEn ? bnObj.en : bnObj.ru}` : t("relSetItems");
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

  document.getElementById("itemModalTitle").textContent = title;
  document.getElementById("itemModalBody").innerHTML = `
    <div class="detail-hero">
      <div class="detail-icon">
        <img src="${esc(resolveImg(imgPath))}" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
      </div>
      <div class="detail-titles">
        ${altTitle && altTitle !== title ? `<div class="detail-sub">${esc(altTitle)}</div>` : ""}
        <div class="detail-set">${esc(setTitle)}</div>
      </div>
    </div>
    <div class="detail-list">${rows.join("")}</div>
    ${extBarHtml}
    <div class="actions">
      <button type="button" class="btn ${done ? "" : "btn-primary"}" style="flex:1" id="itemModalToggle">
        ${esc(done ? t("unmarkCollected") : t("markCollected"))}
      </button>
      <button type="button" class="btn${wished ? " btn-primary" : ""}" id="itemModalWish" title="${esc(wished ? t("wishRemove") : t("wishAdd"))}">
        ${wished ? "♥" : "♡"}
      </button>
    </div>
    ${relIsletHtml}
    ${relNbHtml}
    ${relDishHtml}
    ${relSetHtml}
  `;

  activeModalCtx = { catId, sets, key };
  document.getElementById("itemModalToggle").onclick = () => {
    const next = !state.owned[`col-${key}`];
    state.owned[`col-${key}`] = next;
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
    } else if (colStatus !== "all") {
      renderOmnidexList(catId, sets);
    }
    const btn = document.getElementById("itemModalToggle");
    if (btn) {
      btn.textContent = next ? t("unmarkCollected") : t("markCollected");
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
    if (active === catId && colStatus === "wish") renderOmnidexList(catId, sets);
  };
  const donBtn = document.getElementById("itemModalDonated");
  if (donBtn) {
    donBtn.onclick = () => {
      state.donated = state.donated || {};
      const next = !state.donated[`col-${key}`];
      state.donated[`col-${key}`] = next;
      save();
      donBtn.textContent = (next ? "🏛 ✓ " : "🏛 ") + t("donatedLabel");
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
      diyBtn.textContent = (next ? "✓ " : "") + t("diyLearnedLabel");
      diyBtn.classList.toggle("btn-primary", next);
      if (active === catId) renderOmnidexList(catId, sets);
    };
  }
  document.querySelectorAll("[data-rel-islet]").forEach(b => {
    b.onclick = () => openVoyageIslet(b.dataset.relIslet);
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
  document.querySelectorAll("[data-rel-sibling]").forEach(b => {
    b.onclick = () => openItemModal(catId, bnObj ? "" : setObj.id, b.dataset.relSibling);
  });

  itemModal.classList.remove("hidden");
}

const itemModal = document.getElementById("itemModal");
document.getElementById("closeItemBtn").onclick = () => itemModal.classList.add("hidden");
itemModal.addEventListener("click", e => { if (e.target === itemModal) itemModal.classList.add("hidden"); });
