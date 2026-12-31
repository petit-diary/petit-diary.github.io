/* ----------------------------------------------------------
   Topbar Daily Checklist Popover, Catch Right Now (Creatures),
   and Collection Full-Completion Rewards
---------------------------------------------------------- */

const DAILY_DEFAULT_TASKS = [
  { id: "galactic_bazaar", labelKey: "Visit Galactic Bazaar" },
  { id: "daily_footprints", labelKey: "Complete Daily Footprints" },
  { id: "snowfall_daily_milestones", labelKey: "Season of Snowfall Daily Footprints" },
  { id: "star_anchors", labelKey: "Buy 3 Star Anchors" },
  { id: "water_flowers", labelKey: "Water flowers & crops" },
  { id: "glenn_shops", labelKey: "Check Glenn's Greenmarket & shops" },
  { id: "stardash", labelKey: "Complete StarDash deliveries" },
  { id: "talk_neighbors", labelKey: "Talk to neighbors & give gifts" },
  { id: "mors_trivia", labelKey: "Mors's daily trivia" },
  { id: "starsea_voyage", labelKey: "Go on a Starsea Voyage" }
];

const COLLECTION_REWARDS = {
  plants:       { titleKey: "Botanist Crown",         descKey: "Complete the Plants collection" },
  creatures:    { titleKey: "Naturalist Emblem",      descKey: "Catch every Creature" },
  cooking:      { titleKey: "Master Chef Star",       descKey: "Discover all Cooking recipes" },
  clothing:     { titleKey: "Fashion Icon Badge",     descKey: "Collect every Clothing item" },
  furniture:    { titleKey: "Interior Architect",     descKey: "Collect every Furniture piece" },
  other:        { titleKey: "Treasure Keeper",        descKey: "Gather all Materials & Keepsakes" },
  achievements: { titleKey: "Grand Achievement Seal", descKey: "Finish all Loomix stages" }
};

const COL_REWARD_SVG = '<svg viewBox="0 0 24 24" class="icon-chunky" fill="currentColor" aria-hidden="true"><path d="M20 7h-2.18A3 3 0 0 0 15 3c-1.36 0-2.46.9-2.85 2.13L12 5.6l-.15-.47A3 3 0 0 0 9 3a3 3 0 0 0-2.82 4H4a2 2 0 0 0-2 2v2a1 1 0 0 0 1 1h1v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7h1a1 1 0 0 0 1-1V9a2 2 0 0 0-2-2M9 5a1 1 0 0 1 1 1v1H9a1 1 0 0 1 0-2m6 0a1 1 0 0 1 0 2h-1V6a1 1 0 0 1 1-1M4 9h7v2H4zm2 3h5v7H6zm7 7v-7h5v7zm7-8h-7V9h7z"/></svg>';

let topbarDailyOpen = false;
let _topbarDailyGlobalBound = false;

let homeCatchOpen = localStorage.getItem("ppt_home_catch_open") !== "0";
let homeCatchWeather = "any";
let homeCatchOnlyMissing = true;
let homeCatchOnlyLimited = false;

function getServerResetDayKey() {
  const clk = getServerClock();
  const dt = new Date(clk.date.getTime());
  if (clk.hour < 6) dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function ensureDailyStateCurrent() {
  if (!state.daily || typeof state.daily !== "object") {
    state.daily = { dateKey: "", checked: {}, custom: [], hidden: {} };
  }
  if (!state.daily.checked || typeof state.daily.checked !== "object") state.daily.checked = {};
  if (!Array.isArray(state.daily.custom)) state.daily.custom = [];
  if (!state.daily.hidden || typeof state.daily.hidden !== "object") state.daily.hidden = {};
  const todayKey = getServerResetDayKey();
  if (state.daily.dateKey !== todayKey) {
    state.daily.dateKey = todayKey;
    state.daily.checked = {};
    try { localStorage.setItem("ppt_state", JSON.stringify(state)); } catch {}
  }
  return state.daily;
}

function getDailyTaskList() {
  const d = ensureDailyStateCurrent();
  const list = [];
  for (const task of DAILY_DEFAULT_TASKS) {
    if (d.hidden && d.hidden[task.id]) continue;
    list.push({ id: task.id, text: t(task.labelKey), isCustom: false });
  }
  for (const item of d.custom) {
    if (!item || !item.id || !item.text) continue;
    list.push({ id: item.id, text: item.text, isCustom: true });
  }
  return list;
}

function getDailyStats() {
  const d = ensureDailyStateCurrent();
  const tasks = getDailyTaskList();
  const done = tasks.filter(x => !!d.checked[x.id]).length;
  return { tasks, done, total: tasks.length, ratio: tasks.length ? done / tasks.length : 0 };
}

function syncDailyEverywhere() {
  renderTopbarDailyUi();
  if (typeof renderPhoneNotifs === "function") renderPhoneNotifs();
}

function bindTopbarDailyGlobals() {
  if (_topbarDailyGlobalBound) return;
  _topbarDailyGlobalBound = true;
  document.addEventListener("click", e => {
    if (!topbarDailyOpen) return;
    const wrap = document.getElementById("topbarDailyWrap");
    if (wrap && !wrap.contains(e.target)) {
      openTopbarDaily(false);
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && topbarDailyOpen) {
      openTopbarDaily(false);
    }
  });
}

function openTopbarDaily(forceOpen) {
  topbarDailyOpen = typeof forceOpen === "boolean" ? forceOpen : !topbarDailyOpen;
  renderTopbarDailyUi();
}

function renderTopbarDailyUi() {
  bindTopbarDailyGlobals();
  const btn = document.getElementById("topbarDailyBtn");
  const drop = document.getElementById("topbarDailyDrop");
  const lbl = document.getElementById("topbarDailyLbl");
  const cnt = document.getElementById("topbarDailyCount");
  const dot = document.getElementById("topbarDailyDot");
  if (!btn || !drop) return;

  const { tasks, done, total, ratio } = getDailyStats();
  const allDone = total > 0 && done === total;
  const pending = total > 0 && done < total;
  const dayKey = getServerResetDayKey();

  if (lbl) lbl.textContent = t("Checklist");
  if (cnt) cnt.textContent = `${done}/${total}`;
  btn.classList.toggle("is-pending", pending);
  btn.classList.toggle("is-done", allDone);
  btn.classList.toggle("open", topbarDailyOpen);
  btn.setAttribute("aria-expanded", topbarDailyOpen ? "true" : "false");
  btn.setAttribute("title", `${t("Daily checklist")} (${done}/${total})`);
  if (dot) dot.classList.toggle("hidden", !pending);

  btn.onclick = e => {
    e.stopPropagation();
    openTopbarDaily();
  };

  drop.classList.toggle("hidden", !topbarDailyOpen);
  if (!topbarDailyOpen) {
    drop.innerHTML = "";
    drop.style.top = "";
    return;
  }
  if (window.matchMedia?.("(max-width: 720px)")?.matches) {
    const r = btn.getBoundingClientRect();
    const bar = btn.closest(".topbar")?.getBoundingClientRect();
    const topBase = Math.max(r.bottom, bar ? bar.bottom : 0);
    drop.style.top = `${Math.round(topBase + 8)}px`;
  } else {
    drop.style.top = "";
  }

  const prevList = drop.querySelector(".tbd-list");
  const prevScrollTop = prevList ? prevList.scrollTop : 0;

  drop.innerHTML = `
    <div class="tbd-head">
      <div class="tbd-title-wrap">
        <span class="tbd-title">${esc(t("Daily checklist"))}</span>
        <span class="hw-pill${allDone ? " is-done" : ""} num">${done} / ${total}</span>
      </div>
      <button type="button" class="btn btn-sm" id="tbdToggleAllBtn">${esc(allDone ? t("Reset all") : t("Mark all"))}</button>
    </div>
    <div class="tbd-prog-row">
      <div class="hw-prog-bar" aria-hidden="true"><i style="transform:scaleX(${ratio})"></i></div>
      <span class="hw-sub num">${esc(dayKey)}</span>
    </div>
    <div class="tbd-list">
      ${tasks.length ? tasks.map(tk => {
        const checked = !!state.daily.checked[tk.id];
        return `
          <div class="daily-item${checked ? " is-done" : ""}">
            <label class="daily-check-lbl">
              <input type="checkbox" data-daily-chk="${esc(tk.id)}" ${checked ? "checked" : ""}>
              <span class="daily-txt">${esc(tk.text)}</span>
            </label>
          </div>
        `;
      }).join("") : `<div class="hw-empty">${esc(t("No daily tasks yet"))}</div>`}
    </div>
    <div class="tbd-foot">
      <button type="button" class="btn btn-sm tbd-edit-btn" id="tbdEditBtn">${esc(t("Edit"))}</button>
    </div>
  `;

  const nextList = drop.querySelector(".tbd-list");
  if (nextList && prevScrollTop) nextList.scrollTop = prevScrollTop;

  const allBtn = document.getElementById("tbdToggleAllBtn");
  if (allBtn) {
    allBtn.onclick = () => {
      const st = getDailyStats();
      const mark = st.done < st.total;
      st.tasks.forEach(tk => {
        if (mark) state.daily.checked[tk.id] = true;
        else delete state.daily.checked[tk.id];
      });
      save();
      syncDailyEverywhere();
    };
  }
  drop.querySelectorAll("[data-daily-chk]").forEach(inp => {
    inp.onchange = () => {
      const id = inp.dataset.dailyChk;
      ensureDailyStateCurrent();
      if (inp.checked) state.daily.checked[id] = true;
      else delete state.daily.checked[id];
      save();
      syncDailyEverywhere();
    };
  });
  const editBtn = document.getElementById("tbdEditBtn");
  if (editBtn) {
    editBtn.onclick = () => {
      openTopbarDaily(false);
      switchActiveTab("daily");
      window.scrollTo({ top: 0, behavior: "instant" });
    };
  }
}

/* ---------------- Dedicated #daily Edit Page ---------------- */

function renderDailyEditView() {
  const d = ensureDailyStateCurrent();
  const hiddenMap = d.hidden || {};
  const hasHidden = DAILY_DEFAULT_TASKS.some(tk => !!hiddenMap[tk.id]);
  const content = document.getElementById("content");
  if (!content) return;

  content.innerHTML = `
    <div class="card daily-edit-card">
      <div class="daily-edit-head">
        <div>
          <h2 class="hw-title" style="font-size:20px">${esc(t("Edit daily checklist"))}</h2>
          <p class="daily-edit-sub">${esc(t("Daily checklist"))} · ${esc(getServerResetDayKey())}</p>
        </div>
        <button type="button" class="btn btn-sm" id="dailyEditBackBtn">← ${esc(t("Back"))}</button>
      </div>

      <div class="daily-edit-sec">
        <div class="daily-edit-sec-head">
          <h3>${esc(t("Standard tasks"))}</h3>
          ${hasHidden ? `<button type="button" class="btn btn-sm" id="dailyRestoreDefaultsBtn">${esc(t("Restore defaults"))}</button>` : ""}
        </div>
        <div class="daily-edit-list">
          ${DAILY_DEFAULT_TASKS.map(tk => {
            const isHidden = !!hiddenMap[tk.id];
            return `
              <div class="daily-edit-row${isHidden ? " is-hidden" : ""}">
                <span class="daily-edit-txt">${esc(t(tk.labelKey))}</span>
                <button type="button" class="btn btn-sm${isHidden ? "" : " btn-primary"}" data-daily-std-toggle="${esc(tk.id)}">${esc(isHidden ? t("Hidden@@dailyHidden") : t("Shown"))}</button>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="daily-edit-sec">
        <div class="daily-edit-sec-head">
          <h3>${esc(t("Custom tasks"))} (${d.custom.length}/20)</h3>
        </div>
        <div class="daily-edit-list">
          ${d.custom.length ? d.custom.map(item => `
            <div class="daily-edit-row">
              <span class="daily-edit-txt">${esc(item.text)}</span>
              <button type="button" class="daily-del-btn" data-daily-edit-del="${esc(item.id)}" title="${esc(t("Delete"))}" aria-label="${esc(t("Delete"))}">×</button>
            </div>
          `).join("") : `<div class="hw-empty">${esc(t("No daily tasks yet"))}</div>`}
        </div>
        <form class="daily-add-form" id="dailyEditAddForm">
          <input type="text" class="input" id="dailyEditAddInput" maxlength="60" placeholder="${esc(t("Add custom task…"))}">
          <button type="submit" class="btn btn-sm btn-primary">${esc(t("Add"))}</button>
        </form>
      </div>
    </div>
  `;

  const backBtn = document.getElementById("dailyEditBackBtn");
  if (backBtn) {
    backBtn.onclick = () => {
      if (typeof tabHistory !== "undefined" && tabHistory.length > 0) {
        const prev = tabHistory.pop();
        if (prev && prev !== "daily") { switchActiveTab(prev); return; }
      }
      switchActiveTab("home");
    };
  }
  const restoreBtn = document.getElementById("dailyRestoreDefaultsBtn");
  if (restoreBtn) {
    restoreBtn.onclick = () => {
      ensureDailyStateCurrent();
      state.daily.hidden = {};
      save();
      syncDailyEverywhere();
      renderDailyEditView();
    };
  }
  content.querySelectorAll("[data-daily-std-toggle]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.dailyStdToggle;
      ensureDailyStateCurrent();
      if (state.daily.hidden[id]) delete state.daily.hidden[id];
      else {
        state.daily.hidden[id] = true;
        delete state.daily.checked[id];
      }
      save();
      syncDailyEverywhere();
      renderDailyEditView();
    };
  });
  content.querySelectorAll("[data-daily-edit-del]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.dailyEditDel;
      ensureDailyStateCurrent();
      state.daily.custom = state.daily.custom.filter(x => x.id !== id);
      delete state.daily.checked[id];
      save();
      syncDailyEverywhere();
      renderDailyEditView();
    };
  });
  const form = document.getElementById("dailyEditAddForm");
  if (form) {
    form.onsubmit = e => {
      e.preventDefault();
      const inp = document.getElementById("dailyEditAddInput");
      const text = (inp?.value || "").trim().slice(0, 60);
      if (!text) return;
      ensureDailyStateCurrent();
      if (state.daily.custom.length >= 20) return;
      const id = "c-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
      state.daily.custom.push({ id, text });
      save();
      syncDailyEverywhere();
      renderDailyEditView();
    };
  }
}

/* ---------------- Catch Right Now (Creatures tab) ---------------- */

function replaceHomeWidget(id, html, bindFn) {
  const el = document.getElementById(id);
  if (!el) return;
  const tmp = document.createElement("div");
  tmp.innerHTML = html.trim();
  const next = tmp.firstElementChild;
  if (next) el.replaceWith(next);
  if (typeof bindFn === "function") bindFn();
}

function getCatchableNowCreatures(opts) {
  const sets = getOmnidexSets("creatures");
  if (!sets || !window.ITEM_DETAILS) return { list: [], totalAvailable: 0, clk: getServerClock() };
  const clk = getServerClock();
  const weather = (opts && opts.weather) || "any";
  const onlyMissing = !!(opts && opts.onlyMissing);
  const onlyLimited = !!(opts && opts.onlyLimited);
  const isEn = language === "en";
  const unique = getAllUniqueItems(sets);
  const list = [];
  let totalAvailable = 0;

  for (const it of unique) {
    const key = it[0];
    const det = window.ITEM_DETAILS[key];
    if (!det || det.t !== "c") continue;
    const seasonRu = (det.ru[2] || "").toLowerCase();
    const timeRu = det.ru[3] || "";
    const weatherRu = det.ru[4] || "";
    const okTime = timeRu === "Круглосуточно" || !timeRu || timeRu === (clk.isDay ? "День" : "Ночь");
    const okSeason = !seasonRu || seasonRu.includes("весь год") || seasonRu.includes("нет данных") || seasonRu.includes(clk.seasonRu);
    const okWeather = !weatherRu || weatherRu === "Любая" || (weather === "rain" && weatherRu === "Дождь") || (weather === "snow" && weatherRu === "Снег");
    if (!okTime || !okSeason || !okWeather) continue;

    const isLimited = (timeRu === "День" || timeRu === "Ночь") || (seasonRu && !seasonRu.includes("весь год") && !seasonRu.includes("нет данных")) || (weatherRu === "Дождь" || weatherRu === "Снег");
    const owned = !!state.owned[`col-${key}`];
    totalAvailable++;
    if (onlyMissing && owned) continue;
    if (onlyLimited && !isLimited) continue;

    list.push({
      key,
      name: isEn ? (it[2] || it[1]) : (it[1] || it[2]),
      img: it[3] || "",
      owned,
      isLimited,
      region: isEn ? (det.en[0] || det.ru[0] || "") : (det.ru[0] || ""),
      habitat: isEn ? (det.en[1] || det.ru[1] || "") : (det.ru[1] || ""),
      time: isEn ? (det.en[3] || det.ru[3] || "") : (det.ru[3] || ""),
      season: isEn ? (det.en[2] || det.ru[2] || "") : (det.ru[2] || ""),
      weather: isEn ? (det.en[4] || det.ru[4] || "") : (det.ru[4] || ""),
      pr: det.pr || 0
    });
  }
  list.sort((a, b) => Number(b.isLimited) - Number(a.isLimited) || Number(a.owned) - Number(b.owned) || b.pr - a.pr || a.name.localeCompare(b.name, isEn ? "en" : "ru"));
  return { list, totalAvailable, clk };
}

function renderHomeCatchNowHtml() {
  const { list, totalAvailable, clk } = getCatchableNowCreatures({
    weather: homeCatchWeather,
    onlyMissing: homeCatchOnlyMissing,
    onlyLimited: homeCatchOnlyLimited
  });
  const seasonTxt = clk.season === "winter" ? t("Winter") : (clk.season === "summer" ? t("Summer") : t("Spring"));
  const phaseTxt = clk.isDay ? t("Day") : t("Night");
  const shown = list.slice(0, 12);
  const chev = `<span class="hw-chev${homeCatchOpen ? " open" : ""}" aria-hidden="true">▾</span>`;

  return `
    <section class="card home-widget catch-now-widget" id="homeCatchNowSec">
      <div class="hw-head">
        <button type="button" class="hw-toggle" id="homeCatchToggle" aria-expanded="${homeCatchOpen ? "true" : "false"}">
          <span class="hw-title-wrap">
            <span class="hw-ico" aria-hidden="true">⌖</span>
            <h2 class="hw-title">${esc(t("Catch right now"))}</h2>
          </span>
          <span class="hw-meta">
            <span class="hw-pill">${esc(phaseTxt)} · ${esc(seasonTxt)}</span>
            <span class="hw-pill num">${list.length} / ${totalAvailable}</span>
            ${chev}
          </span>
        </button>
      </div>
      ${homeCatchOpen ? `
        <div class="hw-body">
          <div class="catch-toolbar">
            <select class="select" id="homeCatchWeatherSel" aria-label="${esc(t("Weather"))}">
              <option value="any" ${homeCatchWeather === "any" ? "selected" : ""}>${esc(t("Any weather"))}</option>
              <option value="rain" ${homeCatchWeather === "rain" ? "selected" : ""}>${esc(t("Rain"))}</option>
              <option value="snow" ${homeCatchWeather === "snow" ? "selected" : ""}>${esc(t("Snow"))}</option>
            </select>
            <label class="hw-chip-chk${homeCatchOnlyMissing ? " is-on" : ""}">
              <input type="checkbox" id="homeCatchMissingChk" ${homeCatchOnlyMissing ? "checked" : ""}>
              <span>${esc(t("Only uncaught"))}</span>
            </label>
            <label class="hw-chip-chk${homeCatchOnlyLimited ? " is-on" : ""}">
              <input type="checkbox" id="homeCatchLimitedChk" ${homeCatchOnlyLimited ? "checked" : ""}>
              <span>${esc(t("Time/season rare"))}</span>
            </label>
          </div>
          ${shown.length ? `
            <div class="catch-grid">
              ${shown.map(it => `
                <div class="catch-card${it.owned ? " is-owned" : ""}${it.isLimited ? " is-rare" : ""}">
                  <button type="button" class="catch-card-main" data-catch-open="${esc(it.key)}">
                    <img class="catch-ico" src="${esc(resolveImg(it.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">
                    <div class="catch-info">
                      <div class="catch-name">${esc(it.name)}</div>
                      <div class="catch-sub">${esc(it.habitat || it.region)}${it.time ? ` · ${esc(it.time)}` : ""}</div>
                    </div>
                  </button>
                  <label class="catch-chk" title="${esc(t("Mark as collected"))}">
                    <input type="checkbox" data-catch-chk="${esc(it.key)}" ${it.owned ? "checked" : ""}>
                  </label>
                </div>
              `).join("")}
            </div>
            ${list.length > shown.length ? `<div class="hw-more-note">${esc(t("Showing {a} of {b}. Use filters below for full list.", { a: shown.length, b: list.length }))}</div>` : ""}
          ` : `<div class="hw-empty">${esc(t("No creatures match these filters right now"))}</div>`}
        </div>
      ` : ""}
    </section>
  `;
}

function bindHomeCatchNowEvents() {
  const sec = document.getElementById("homeCatchNowSec");
  if (!sec) return;
  const toggleBtn = document.getElementById("homeCatchToggle");
  if (toggleBtn) {
    toggleBtn.onclick = () => {
      homeCatchOpen = !homeCatchOpen;
      try { localStorage.setItem("ppt_home_catch_open", homeCatchOpen ? "1" : "0"); } catch {}
      replaceHomeWidget("homeCatchNowSec", renderHomeCatchNowHtml(), bindHomeCatchNowEvents);
    };
  }
  const wSel = document.getElementById("homeCatchWeatherSel");
  if (wSel) {
    wSel.onchange = e => {
      homeCatchWeather = e.target.value;
      replaceHomeWidget("homeCatchNowSec", renderHomeCatchNowHtml(), bindHomeCatchNowEvents);
    };
  }
  const mChk = document.getElementById("homeCatchMissingChk");
  if (mChk) {
    mChk.onchange = e => {
      homeCatchOnlyMissing = e.target.checked;
      replaceHomeWidget("homeCatchNowSec", renderHomeCatchNowHtml(), bindHomeCatchNowEvents);
    };
  }
  const lChk = document.getElementById("homeCatchLimitedChk");
  if (lChk) {
    lChk.onchange = e => {
      homeCatchOnlyLimited = e.target.checked;
      replaceHomeWidget("homeCatchNowSec", renderHomeCatchNowHtml(), bindHomeCatchNowEvents);
    };
  }
  sec.querySelectorAll("[data-catch-open]").forEach(btn => {
    btn.onclick = () => openItemModal("creatures", "", btn.dataset.catchOpen);
  });
  sec.querySelectorAll("[data-catch-chk]").forEach(inp => {
    inp.onchange = () => {
      const key = inp.dataset.catchChk;
      const checked = !!inp.checked;
      if (checked) state.owned[`col-${key}`] = true;
      else delete state.owned[`col-${key}`];
      save();
      document.querySelectorAll(`[data-col-item="${key}"]`).forEach(el => {
        el.classList.toggle("done", checked);
        const ci = el.querySelector("input");
        if (ci) ci.checked = checked;
      });
      const sets = getOmnidexSets("creatures");
      if (sets) {
        if (typeof updateOmnidexKpis === "function") updateOmnidexKpis(sets);
        const st = getOmnidexCatStats(sets);
        updateCollectionRewardBar("creatures", st.doneItems, st.totalItems);
      }
      replaceHomeWidget("homeCatchNowSec", renderHomeCatchNowHtml(), bindHomeCatchNowEvents);
    };
  });
}

/* ---------------- Full Collection Reward Banner ---------------- */

function renderCollectionRewardHtml(catId, done, total, isAch) {
  const cfg = COLLECTION_REWARDS[catId] || { titleKey: "Collection Champion", descKey: "Complete 100% of this collection" };
  const unlocked = total > 0 && done >= total;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const ratio = total ? done / total : 0;
  const countId = isAch ? "colAchStagesKpi" : "colItemsKpi";
  const icoHtml = typeof renderCatIcon === "function" ? renderCatIcon("gifts") : COL_REWARD_SVG;
  return `
    <div class="col-reward-chip${unlocked ? " is-unlocked" : ""}" id="colRewardBar" title="${esc(t(cfg.descKey))}">
      <span class="col-rew-ico" aria-hidden="true">${icoHtml}</span>
      <div class="col-rew-chip-body">
        <div class="col-rew-chip-top">
          <b class="col-rew-title">${esc(t(cfg.titleKey))}</b>
          <span class="col-rew-chip-pct num" id="colPctKpi">${pct}%</span>
        </div>
        <div class="col-rew-prog" aria-hidden="true"><i id="colProgBar" style="transform:scaleX(${ratio})"></i></div>
        <div class="col-rew-chip-meta num">
          <span id="${countId}">${done} / ${total}</span>
          ${unlocked ? `<span class="col-rew-chip-done">${esc(t("Unlocked"))}</span>` : ""}
        </div>
      </div>
    </div>
  `;
}

function updateCollectionRewardBar(catId, done, total) {
  const el = document.getElementById("colRewardBar");
  if (!el) return;
  const tmp = document.createElement("div");
  tmp.innerHTML = renderCollectionRewardHtml(catId, done, total, catId === "achievements").trim();
  const next = tmp.firstElementChild;
  if (next) el.replaceWith(next);
}
