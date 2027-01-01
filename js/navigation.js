let phoneEditMode = false;
let phonePickedId = "";
let phoneDragId = "";
function setPhoneEditMode(on) {
  phoneEditMode = on;
  phonePickedId = "";
  phoneDragId = "";
  renderTabs();
}
const PHONE_PENCIL_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const PHONE_CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7"/></svg>';

function catIconBoxStyle(id) {
  const c = typeof PHONE_APP_COLORS !== "undefined" && PHONE_APP_COLORS[id];
  return c ? ` style="--app-bg:${c[0]};--app-fg:${c[1]}"` : "";
}

function getPhoneOrder() {
  return normalizePhoneOrder(state.phoneOrder);
}
function setPhoneOrder(nextArr) {
  const norm = normalizePhoneOrder(nextArr);
  state.phoneOrder = norm;
  try { localStorage.setItem("ppt_phone_order", JSON.stringify(norm)); } catch {}
  save();
}
function swapPhoneIcons(a, b) {
  if (!a || !b || a === b) return;
  const order = getPhoneOrder();
  const ia = order.indexOf(a);
  const ib = order.indexOf(b);
  if (ia < 0 || ib < 0) return;
  const tmp = order[ia];
  order[ia] = order[ib];
  order[ib] = tmp;
  setPhoneOrder(order);
}

let sidebarSavedScrollY = 0;

function openMobileSidebar() {
  const sb = document.getElementById("sidebar");
  const bd = document.getElementById("sidebarBackdrop");
  if (!sb || sb.classList.contains("open")) return;
  sidebarSavedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  document.documentElement.classList.add("sidebar-open");
  document.body.classList.add("sidebar-open");
  document.body.style.top = `-${sidebarSavedScrollY}px`;
  sb.classList.add("open");
  if (bd) bd.classList.remove("hidden");
}

function closeMobileSidebar() {
  const sb = document.getElementById("sidebar");
  const bd = document.getElementById("sidebarBackdrop");
  const wasLocked = document.body.classList.contains("sidebar-open");
  if (sb) sb.classList.remove("open");
  if (bd) bd.classList.add("hidden");
  document.documentElement.classList.remove("sidebar-open");
  document.body.classList.remove("sidebar-open");
  document.body.style.top = "";
  if (wasLocked) {
    window.scrollTo({ top: sidebarSavedScrollY, behavior: "instant" });
  }
  if (phoneEditMode) setPhoneEditMode(false);
}

const tabHistory = [];
let _handlingPopstate = false;
let _appHistoryDepth = 0;

const VALID_TABS = new Set(["home", "flowers", "plants", "creatures", "cooking", "furniture", "clothing", "neighbors", "gifts", "other", "achievements", "voyage", "games", "sources", "changelog", "daily"]);

function getTabHash(tab, neighborId) {
  if (!tab || tab === "home") return "#home";
  if (tab === "neighbors" && neighborId) return "#neighbors/" + encodeURIComponent(neighborId);
  return "#" + tab;
}

function parseLocationHash() {
  const raw = (location.hash || "").replace(/^#\/?/, "");
  const parts = raw.split("/").filter(Boolean);
  if (parts.length && VALID_TABS.has(parts[0])) {
    let neighborId = "";
    if (parts[0] === "neighbors" && parts[1]) {
      try { neighborId = decodeURIComponent(parts[1]); } catch { neighborId = parts[1]; }
    }
    return { tab: parts[0], neighborId };
  }
  return { tab: "home", neighborId: "" };
}

function isNewTabClick(e) {
  return Boolean(e && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0));
}

function pushAppHistory(tab, neighborId) {
  if (_handlingPopstate) return;
  try {
    history.pushState({ pptApp: true, tab: tab || "home", neighborId: neighborId || "" }, "", getTabHash(tab, neighborId));
    _appHistoryDepth++;
  } catch {}
}

function replaceAppHistory(tab, neighborId) {
  try {
    history.replaceState({ pptApp: true, tab: tab || "home", neighborId: neighborId || "" }, "", getTabHash(tab, neighborId));
  } catch {}
}

function isMobileDevice() {
  return /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || "") || Boolean(window.matchMedia?.("(max-width: 900px)")?.matches);
}
function getInstallHintText() {
  const ua = navigator.userAgent || "";
  if (/iphone|ipad|ipod/i.test(ua)) return t("In Safari tap Share (□↑) → \"Add to Home Screen\"");
  if (isMobileDevice()) {
    if (/firefox|fxios/i.test(ua)) return t("In Firefox tap the menu (⋮) → \"Install\" or \"Add to Home screen\"");
    return t("Open browser menu (⋮) → \"Install app\" or \"Add to Home screen\"");
  }
  if (/firefox/i.test(ua)) return t("In Firefox drag the padlock from the address bar to your desktop — or download a shortcut:");
  if (/safari/i.test(ua) && !/chrome|chromium|edg|opr/i.test(ua)) return t("In Safari open File → \"Add to Dock\"");
  return t("Click the install icon in the address bar or browser menu (⋮) → \"Install app\"");
}
function renderInstallHint() {
  const instHint = document.getElementById("installHint");
  if (!instHint) return;
  instHint.innerHTML = `<span>${esc(getInstallHintText())}</span>`;
}
function updateInstallCardText() {
  const instWrap = document.getElementById("sidebarInstall");
  const instTitle = document.getElementById("installTitle");
  const instSub = document.getElementById("installSub");
  const instHint = document.getElementById("installHint");
  if (instWrap) instWrap.classList.toggle("hidden", !isMobileDevice() || isStandaloneApp());
  if (instTitle) instTitle.textContent = t("Add to Home Screen");
  if (instSub) instSub.textContent = t("Install as app");
  if (instHint && !instHint.classList.contains("hidden")) {
    renderInstallHint();
  }
}

function updatePhoneNavButtons() {
  const backBtn = document.getElementById("phoneBackBtn");
  const homeBtn = document.getElementById("phoneHomeBtn");
  const editBtn = document.getElementById("phoneEditBtn");
  const backLbl = document.getElementById("phoneBackLbl");
  const homeLbl = document.getElementById("phoneHomeLbl");
  const crLbl = document.getElementById("creditsCreatorLbl");
  const thLbl = document.getElementById("creditsThanksLbl");
  const crBox = document.getElementById("sidebarCredits");
  if (backLbl) backLbl.textContent = t("Back");
  if (homeLbl) homeLbl.textContent = t("Home");
  updateInstallCardText();
  if (editBtn) {
    const lbl = phoneEditMode ? t("Done") : t("Rearrange icons");
    editBtn.classList.toggle("active", phoneEditMode);
    editBtn.setAttribute("aria-pressed", phoneEditMode ? "true" : "false");
    editBtn.title = lbl;
    editBtn.setAttribute("aria-label", lbl);
    const nextIco = phoneEditMode ? PHONE_CHECK_SVG : PHONE_PENCIL_SVG;
    if (editBtn.dataset.icoMode !== (phoneEditMode ? "done" : "edit")) {
      editBtn.innerHTML = nextIco;
      editBtn.dataset.icoMode = phoneEditMode ? "done" : "edit";
    }
  }
  if (crLbl) crLbl.textContent = t("Creator");
  if (thLbl) thLbl.textContent = t("Special thanks to");
  if (crBox) {
    crBox.setAttribute("aria-label", t("Credits"));
    crBox.querySelectorAll("[data-alt-ru]").forEach(el => {
      el.alt = language === "en" ? el.dataset.altEn : el.dataset.altRu;
    });
    const mobCr = document.getElementById("mobileCreditsWrap");
    if (mobCr) {
      const clone = crBox.cloneNode(true);
      clone.removeAttribute("id");
      clone.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      mobCr.innerHTML = "";
      mobCr.appendChild(clone);
    }
  }
  if (backBtn) {
    backBtn.title = t("Back");
    backBtn.setAttribute("aria-label", t("Back"));
    backBtn.disabled = tabHistory.length === 0 && active === "home" && !activeNeighborId;
  }
  if (homeBtn) {
    homeBtn.title = t("Main menu");
    homeBtn.setAttribute("aria-label", t("Main menu"));
    homeBtn.classList.toggle("is-active", active === "home");
  }
}

function goBackPhone() {
  if (_appHistoryDepth > 0) {
    history.back();
    return;
  }
  if (active === "neighbors" && activeNeighborId) {
    activeNeighborId = "";
    renderContent();
    updatePhoneNavButtons();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  while (tabHistory.length) {
    const prev = tabHistory.pop();
    if (prev.tab !== active || prev.neighborId !== activeNeighborId) {
      activeNeighborId = prev.neighborId || "";
      switchActiveTab(prev.tab, true);
      return;
    }
  }
  if (active !== "home") switchActiveTab("home", true);
}

const tabSharedFilters = {};
const tabScrollY = {};

function switchActiveTab(tabId, skipHistory) {
  if (active === "games" && tabId !== "games" && window.PPT_GAMES) {
    window.PPT_GAMES.unmount();
  }
  colRenderToken++;
  const prevTab = active;
  const prevNb = activeNeighborId;
  tabScrollY[prevTab] = window.scrollY || document.documentElement.scrollTop || 0;
  active = tabId;
  state.tab = active;
  if (tabId !== prevTab) {
    tabSharedFilters[prevTab] = { itemQuery, itemSub, colStatus };
    const savedShared = tabSharedFilters[tabId];
    itemQuery = savedShared ? savedShared.itemQuery : "";
    itemSub = savedShared ? savedShared.itemSub : "";
    colStatus = savedShared ? savedShared.colStatus : "all";
  }
  if (tabId !== "neighbors") activeNeighborId = "";
  if (!skipHistory && (active !== prevTab || activeNeighborId !== prevNb)) {
    tabHistory.push({ tab: prevTab, neighborId: prevNb });
    if (tabHistory.length > 25) tabHistory.shift();
    pushAppHistory(active, activeNeighborId);
  }
  localStorage.setItem("ppt_state", JSON.stringify(state));
  closeMobileSidebar();
  renderContent();
  renderTabs();
  renderCategoryProgressGrid();
  updatePhoneNavButtons();
  const targetY = tabId === prevTab ? (window.scrollY || document.documentElement.scrollTop || 0) : (tabScrollY[tabId] || 0);
  window.scrollTo({ top: targetY, behavior: "instant" });
  if (targetY > 0) {
    requestAnimationFrame(() => window.scrollTo({ top: targetY, behavior: "instant" }));
  }
  queueCloudSave();
}

function renderCategoryProgressGrid() {
  const el = document.getElementById("catProgressGrid");
  if (!el) return;
  const list = getHomeCategoryCards();
  el.innerHTML = list.map(it => {
    const ratio = it.total ? it.done / it.total : 0;
    const pct = Math.round(ratio * 100);
    const complete = it.total > 0 && it.done === it.total;
    return `
      <a class="cat-prog-card${active === it.id ? " active" : ""}${complete ? " complete" : ""}" href="${esc(getTabHash(it.id))}" data-prog-tab="${esc(it.id)}">
        <div class="cat-prog-top">
          <span class="cat-prog-name">${it.icon}<span>${esc(it.label)}</span></span>
          <span class="cat-prog-pct">${pct}%</span>
        </div>
        <div class="cat-prog-bar"><i style="transform:scaleX(${ratio})"></i></div>
        <div class="cat-prog-sub">${it.done} / ${it.total}</div>
      </a>
    `;
  }).join("");
  el.querySelectorAll("[data-prog-tab]").forEach(btn => {
    btn.onclick = e => {
      if (isNewTabClick(e)) return;
      e.preventDefault();
      switchActiveTab(btn.dataset.progTab);
    };
  });
}

function renderStats() {
  const { flowerTotal, flowerDone, tracked, collected, ratio, pct } = getOverallStats();
  const tEl = document.getElementById("total"); if (tEl) tEl.textContent = `${collected} / ${tracked}`;
  const pEl = document.getElementById("percent"); if (pEl) pEl.textContent = `${pct}%`;
  const bEl = document.getElementById("totalbar"); if (bEl) bEl.style.transform = `scaleX(${ratio})`;
  const fEl = document.getElementById("flowerstat"); if (fEl) fEl.textContent = `${flowerDone} / ${flowerTotal}`;
  renderCategoryProgressGrid();

  const flBar = document.getElementById("flowerProgBar");
  const flTxt = document.getElementById("flowerProgText");
  const flPct = document.getElementById("flowerProgPct");
  if (flBar) flBar.style.transform = `scaleX(${flowerTotal ? flowerDone / flowerTotal : 0})`;
  if (flTxt) flTxt.textContent = `${flowerDone} / ${flowerTotal}`;
  if (flPct) flPct.textContent = `${flowerTotal ? Math.round((flowerDone / flowerTotal) * 100) : 0}%`;
}

const PHONE_ICONS = {
  home: "assets/phone/home.svg?v=3",
  flowers: "assets/phone/flowers.svg?v=3",
  creatures: "assets/phone/creatures.svg?v=3",
  plants: "assets/phone/plants.svg?v=3",
  cooking: "assets/phone/cooking.svg?v=3",
  furniture: "assets/phone/furniture.svg?v=3",
  clothing: "assets/phone/clothing.svg?v=3",
  neighbors: "assets/phone/neighbors.svg?v=3",
  other: "assets/phone/other.svg?v=3",
  achievements: "assets/phone/achievements.svg?v=3",
  sources: "assets/phone/sources.svg?v=3",
  gifts: "assets/phone/gifts.svg?v=1",
  share: "assets/phone/share.svg?v=3"
};
const GAME_ICONS = {
  flowers: "assets/ui/flowers.png",
  creatures: "assets/ui/creatures.png",
  plants: "assets/ui/plants.png",
  cooking: "assets/ui/cooking.png",
  furniture: "assets/ui/furniture.png",
  clothing: "assets/ui/clothing.png",
  neighbors: "assets/ui/neighbors.png",
  other: "assets/ui/other.png",
  voyage: "assets/ui/voyage.png",
  sources: "assets/ui/sources.png",
  gifts: "assets/ui/gifts.png"
};
const PHONE_APP_COLORS = {
  flowers: ["#b5a6d4", "#2d243c"],
  creatures: ["#83adb0", "#183336"],
  plants: ["#9ec27a", "#223418"],
  cooking: ["#e2b96f", "#3e2e14"],
  furniture: ["#d9a977", "#3c2716"],
  clothing: ["#df9fb5", "#401e2b"],
  neighbors: ["#e5cb72", "#3d3213"],
  other: ["#9eb9cd", "#1c2d3a"],
  achievements: ["#d7bd68", "#3a2f12"],
  sources: ["#99a7d6", "#1f2642"],
  gifts: ["#e69db2", "#4a192c"],
  voyage: ["#7c9cd8", "#182746"],
  games: ["#8ec5b0", "#17332a"]
};
function renderCatIcon(id) {
  const url = GAME_ICONS[id];
  if (url) {
    const absUrl = new URL(url, document.baseURI).href;
    return `<span class="game-ic" style="--ic:url('${absUrl}')" aria-hidden="true"></span>`;
  }
  return ICONS[id] || ICONS.other;
}

function renderTabs() {
  const nav = document.getElementById("sidebarNav");
  if (!nav) return;
  const catList = getHomeCategoryCards();
  const byId = new Map(catList.map(it => [it.id, it]));
  const order = getPhoneOrder();
  const orderKey = order.join(",");

  const voyageVisited = window.PPT_VOYAGE ? window.PPT_VOYAGE.ISLETS.filter(x => !!state.owned[`vy-visit-${x.id}`]).length : 0;
  const giftStats = typeof getNeighborGiftStats === "function" ? getNeighborGiftStats() : { done: 0, total: 0 };
  const appById = {
    sources: { id: "sources", label: t("Sources"), showBadge: false },
    gifts: { id: "gifts", label: t("Keepsakes"), done: giftStats.done, total: giftStats.total, pct: giftStats.total ? Math.round((giftStats.done / giftStats.total) * 100) : 0, showBadge: true },
    voyage: { id: "voyage", label: t("Starsea"), done: voyageVisited, total: 36, pct: Math.round((voyageVisited / 36) * 100), showBadge: true },
    games: { id: "games", label: t("Games"), showBadge: false }
  };
  for (const id of ["flowers", "creatures", "plants", "cooking", "furniture", "clothing", "neighbors", "other", "achievements"]) {
    const it = byId.get(id);
    if (!it) continue;
    const pct = it.total ? Math.round((it.done / it.total) * 100) : 0;
    appById[id] = { id, label: it.label, done: it.done, total: it.total, pct, showBadge: true };
  }
  const apps = order.map(id => appById[id]).filter(Boolean);

  updatePhoneNavButtons();

  if (!phoneEditMode && nav.dataset.builtMode !== "edit" && nav.dataset.builtLang === language && nav.dataset.builtOrder === orderKey && nav.querySelector(".phone-grid")) {
    for (const app of apps) {
      const btn = nav.querySelector(`[data-tab="${app.id}"]`);
      if (!btn) continue;
      const isActive = !app.isAction && active === app.id;
      const tip = app.showBadge ? `${app.label} · ${app.done} / ${app.total} (${app.pct}%)` : app.label;
      btn.classList.toggle("active", isActive);
      if (btn.title !== tip) btn.title = tip;
      if (btn.getAttribute("aria-label") !== tip) btn.setAttribute("aria-label", tip);
    }
    return;
  }

  nav.dataset.builtLang = language;
  nav.dataset.builtOrder = orderKey;
  nav.dataset.builtMode = phoneEditMode ? "edit" : "view";

  const editBarHtml = phoneEditMode
    ? `<div class="phone-edit-bar">
         <span id="phoneEditHintText">${esc(phonePickedId ? t("Now tap a second icon") : t("Drag or tap 2 icons"))}</span>
         <button type="button" class="phone-edit-reset" id="phoneResetOrderBtn">${esc(t("Reset@@phoneEditReset"))}</button>
       </div>`
    : "";

  nav.innerHTML = `${editBarHtml}<div class="phone-grid${phoneEditMode ? " is-editing" : ""}">${apps.map(app => {
    const isActive = !phoneEditMode && !app.isAction && active === app.id;
    const isPicked = phoneEditMode && phonePickedId === app.id;
    const tip = app.showBadge ? `${app.label} · ${app.done} / ${app.total} (${app.pct}%)` : app.label;
    const appColors = PHONE_APP_COLORS[app.id];
    const icoHtml = appColors
      ? `<span class="phone-app-ico has-game-ic" style="--app-bg:${appColors[0]};--app-fg:${appColors[1]}">${renderCatIcon(app.id)}</span>`
      : `<span class="phone-app-ico"><img src="${esc(PHONE_ICONS[app.id] || PHONE_ICONS.other)}" alt="" loading="lazy" decoding="async" draggable="false"></span>`;
    return `
      <a class="phone-app${isActive ? " active" : ""}${isPicked ? " is-picked" : ""}" href="${esc(getTabHash(app.id))}" data-tab="${esc(app.id)}" draggable="${phoneEditMode ? "true" : "false"}" title="${esc(tip)}" aria-label="${esc(tip)}">
        ${icoHtml}
        <span class="phone-app-lbl">${esc(app.label)}</span>
      </a>
    `;
  }).join("")}</div>`;

  const resetBtn = document.getElementById("phoneResetOrderBtn");
  if (resetBtn) {
    resetBtn.onclick = () => {
      phonePickedId = "";
      setPhoneOrder(DEFAULT_PHONE_ORDER);
      renderTabs();
    };
  }

  nav.querySelectorAll("[data-tab]").forEach(btn => {
    const id = btn.dataset.tab;
    btn.onclick = e => {
      if (phoneEditMode) {
        e.preventDefault();
        if (!phonePickedId) {
          phonePickedId = id;
        } else if (phonePickedId === id) {
          phonePickedId = "";
        } else {
          const from = phonePickedId;
          phonePickedId = "";
          swapPhoneIcons(from, id);
        }
        renderTabs();
        return;
      }
      if (isNewTabClick(e)) return;
      e.preventDefault();
      if (id === "neighbors" && active === "neighbors") {
        activeNeighborId = "";
      }
      switchActiveTab(id);
    };
    if (phoneEditMode) {
      btn.addEventListener("dragstart", e => {
        phoneDragId = id;
        phonePickedId = "";
        btn.classList.add("dragging");
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", id);
        }
      });
      btn.addEventListener("dragover", e => {
        if (!phoneDragId || phoneDragId === id) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
        btn.classList.add("drag-over");
      });
      btn.addEventListener("dragleave", () => {
        btn.classList.remove("drag-over");
      });
      btn.addEventListener("drop", e => {
        e.preventDefault();
        btn.classList.remove("drag-over");
        const fromId = phoneDragId || (e.dataTransfer ? e.dataTransfer.getData("text/plain") : "");
        phoneDragId = "";
        if (fromId && fromId !== id) {
          swapPhoneIcons(fromId, id);
          renderTabs();
        }
      });
      btn.addEventListener("dragend", () => {
        phoneDragId = "";
        nav.querySelectorAll(".dragging,.drag-over").forEach(el => el.classList.remove("dragging", "drag-over"));
      });
    }
  });
}
