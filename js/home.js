// Home screen composition and event bindings.

function bindHomeHubEvents() {
  const hb = document.getElementById("homeBdayBanner");
  if (hb) hb.onclick = () => switchActiveTab("neighbors");

  const content = document.getElementById("content");
  if (!content) return;

  content.querySelectorAll("[data-tl-banner]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.tlBanner;
      const b = (window.EVENTS_DATA?.banners || []).find(x => x.id === id);
      if (b && homeBannerFilter !== "all" && homeBannerFilter !== b.kind) {
        homeBannerFilter = "all";
        replaceHomePart("homeBannersSec", renderHomeBannersHtml(Date.now()));
      }
      scrollToHomeTarget(`home-banner-${id}`);
    };
  });

  content.querySelectorAll("[data-tl-event]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.tlEvent;
      if (homeEventsTab !== "limited") {
        homeEventsTab = "limited";
        replaceHomePart("homeEventsSec", renderHomeEventsHtml(Date.now()));
      }
      scrollToHomeTarget(`home-event-${id}`);
    };
  });

  content.querySelectorAll("[data-bn-filter]").forEach(btn => {
    btn.onclick = () => {
      const f = btn.dataset.bnFilter;
      if (f === homeBannerFilter) return;
      homeBannerFilter = f;
      replaceHomePart("homeBannersSec", renderHomeBannersHtml(Date.now()));
    };
  });

  content.querySelectorAll("[data-ev-tab]").forEach(btn => {
    btn.onclick = () => {
      const tab = btn.dataset.evTab;
      if (tab === homeEventsTab) return;
      homeEventsTab = tab;
      replaceHomePart("homeEventsSec", renderHomeEventsHtml(Date.now()));
    };
  });

  content.querySelectorAll("[data-banner-expand]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.bannerExpand;
      if (homeExpandedBanners.has(id)) homeExpandedBanners.delete(id);
      else homeExpandedBanners.add(id);
      replaceHomePart("homeBannersSec", renderHomeBannersHtml(Date.now()));
    };
  });

  content.querySelectorAll("[data-home-item]").forEach(btn => {
    btn.onclick = () => openItemModal(btn.dataset.homeCat, "", btn.dataset.homeItem);
  });

  content.querySelectorAll("[data-open-gacha]").forEach(btn => {
    btn.onclick = () => openCatalogGacha(btn.dataset.openGacha);
  });

  const codesToggle = document.getElementById("codesExpandBtn");
  if (codesToggle) {
    codesToggle.onclick = () => {
      homeCodesExpanded = !homeCodesExpanded;
      replaceHomePart("homeCodesSec", renderHomeCodesHtml(Date.now()));
    };
  }
  content.querySelectorAll("[data-copy-code]").forEach(btn => {
    btn.onclick = () => {
      const code = btn.dataset.copyCode;
      navigator.clipboard?.writeText(code).catch(() => {});
      btn.classList.add("copied");
      btn.textContent = t("codeCopied");
      setTimeout(() => {
        if (btn.isConnected) { btn.classList.remove("copied"); btn.textContent = t("codeCopy"); }
      }, 1500);
    };
  });
  content.querySelectorAll("[data-used-code]").forEach(btn => {
    btn.onclick = () => {
      const prev = getHomePromoStats(Date.now());
      const code = btn.dataset.usedCode;
      state.usedCodes = state.usedCodes || {};
      state.usedCodes[code] = !state.usedCodes[code];
      save();
      const next = getHomePromoStats(Date.now());
      if (prev.unredeemedCount > 0 && next.unredeemedCount === 0) {
        homeCodesOpen = false;
      }
      rerenderHomePromoAreas();
    };
  });
  const codesAllBtn = document.getElementById("codesToggleAllBtn");
  if (codesAllBtn) {
    codesAllBtn.onclick = () => {
      const now = Date.now();
      const st = getHomePromoStats(now);
      state.usedCodes = state.usedCodes || {};
      const markAllUsed = st.unredeemedCount > 0;
      st.activeList.forEach(c => { state.usedCodes[c.code] = markAllUsed; });
      save();
      if (markAllUsed) homeCodesOpen = false;
      rerenderHomePromoAreas();
    };
  }

  for (const id of ["homePromoMiniBtn", "quickCodesToggle"]) {
    const btn = document.getElementById(id);
    if (btn) {
      btn.onclick = () => {
        homeCodesOpen = !homeCodesOpen;
        rerenderHomePromoAreas();
      };
    }
  }
  const calcToggleBtn = document.getElementById("homeCalcToggle");
  if (calcToggleBtn) {
    calcToggleBtn.onclick = () => {
      homeCalcOpen = !homeCalcOpen;
      replaceHomePart("homeCalcArea", renderHomeCalcAreaHtml());
    };
  }
  const calcSel = document.getElementById("homeCalcBannerSel");
  if (calcSel) {
    calcSel.onchange = e => {
      homeCalcBannerId = e.target.value;
      replaceHomePart("homeCalcArea", renderHomeCalcAreaHtml());
    };
  }
  const calcTok = document.getElementById("homeCalcTokensInp");
  if (calcTok) {
    calcTok.oninput = e => {
      homeCalcTokens = Math.max(0, Number(e.target.value) || 0);
      updateHomeCalcStats();
    };
  }
  const calcWh = document.getElementById("homeCalcWhistlesInp");
  if (calcWh) {
    calcWh.oninput = e => {
      homeCalcWhistles = Math.max(0, Number(e.target.value) || 0);
      updateHomeCalcStats();
    };
  }
}

function renderHomeView() {
  const nowMs = Date.now();
  _lastHomeCdTick = nowMs;

  document.getElementById("content").innerHTML = `
    <div id="homeTopArea">${renderHomeIntroAndPromoHtml(nowMs)}</div>

    ${renderBirthdayBanner('id="homeBdayBanner" style="margin-bottom:16px;margin-top:0;cursor:pointer"')}
    <div id="homePromoBannerArea">${renderHomePromoBannerHtml(nowMs)}</div>
    ${renderHomeTimelineHtml(nowMs)}
    ${renderHomeCalcAreaHtml()}
    ${renderHomeBannersHtml(nowMs)}
    ${renderHomeEventsHtml(nowMs)}
  `;

  bindHomeHubEvents();
}
