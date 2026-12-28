function openVoyageIslet(isletId) {
  if (!isletId || !window.PPT_VOYAGE) return;
  const m = document.getElementById("itemModal");
  if (m) m.classList.add("hidden");
  window.PPT_VOYAGE.selectIslet(isletId);
  switchActiveTab("voyage");
  requestAnimationFrame(() => {
    document.getElementById("vyInspector")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function openVoyageZone(zoneId) {
  if (!window.PPT_VOYAGE) return;
  const m = document.getElementById("itemModal");
  if (m) m.classList.add("hidden");
  if (zoneId && window.PPT_VOYAGE.selectZone) {
    window.PPT_VOYAGE.selectZone(zoneId);
  }
  switchActiveTab("voyage");
  requestAnimationFrame(() => {
    document.getElementById("vyInspector")?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function renderVoyageView() {
  const host = document.getElementById("content");
  if (!host || !window.PPT_VOYAGE) return;
  window.PPT_VOYAGE.mount(host, {
    getState: () => state,
    save,
    getLang: () => language,
    esc,
    resolveImg,
    renderCatIcon,
    openItemModal,
    getServerClock,
    flowerData,
    FLOWER_META,
    flowerIconUrl,
    trColor,
    getBaseFlowerKey: (si, colRu) => {
      const meta = FLOWER_META[si];
      const slug = meta ? meta[0] : "";
      const cs = COLOR_SLUG[`${slug}:${colRu}`] || COLOR_SLUG[colRu] || colRu;
      return `flb-${si}-${cs}`;
    },
    setFlowerOwnedKey,
    getOmnidex: () => window.OMNIDEX_DATA,
    getNeighbors: () => window.NEIGHBORS_DATA,
    refreshStats: () => { renderStats(); renderTabs(); },
    openFlowerSpecies: si => {
      plannerSpeciesIdx = si;
      plannerTargetColor = "__all__";
      switchActiveTab("flowers");
    },
    openNeighbor: nbId => {
      activeNeighborId = nbId;
      switchActiveTab("neighbors");
    }
  });
}

function renderContent() {
  if (active !== "games" && window.PPT_GAMES) window.PPT_GAMES.unmount();
  const cat = categories.find(c => c.id === active);
  if (active === "home") renderHomeView();
  else if (active === "flowers") renderFlowerView();
  else if (active === "neighbors") renderNeighborsView();
  else if (active === "gifts") renderGiftsView();
  else if (active === "voyage") renderVoyageView();
  else if (active === "games") renderGamesView();
  else if (cat) renderCategoryView(cat);
  else if (active === "sources") renderSourcesView();
  else if (active === "changelog") renderChangelogView();
  else if (active === "daily" && typeof renderDailyEditView === "function") renderDailyEditView();
  else { active = "home"; renderHomeView(); }
}

function render() {
  applyChromeText();
  renderStats();
  renderTabs();
  renderContent();
}
