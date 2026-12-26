let homeBannerFilter = "all";
let homeEventsTab = "limited";
const homeExpandedBanners = new Set();
let _lastHomeCdTick = 0;

function formatRemaining(isoEnd, nowMs) {
  if (!isoEnd) return { text: t("homeStatusPermanent"), short: t("homeStatusPermanent"), urgent: false, ended: false, permanent: true };
  const endMs = Date.parse(isoEnd);
  if (!Number.isFinite(endMs)) return { text: "", short: "", urgent: false, ended: false };
  const diff = endMs - nowMs;
  if (diff <= 0) {
    return { text: t("homeStatusEnded"), short: t("homeStatusEnded"), urgent: false, ended: true };
  }
  const mins = Math.floor(diff / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  const remH = hours % 24;
  const remM = mins % 60;
  const dS = t("cdDaysShort"), hS = t("cdHoursShort"), mS = t("cdMinsShort");
  if (days >= 1) {
    return {
      text: `${days}${dS} ${remH}${hS}`,
      short: `${days}${dS}`,
      urgent: diff < 72 * 3600000,
      ended: false
    };
  }
  if (hours >= 1) {
    return {
      text: `${hours}${hS} ${remM}${mS}`,
      short: `${hours}${hS}`,
      urgent: true,
      ended: false
    };
  }
  return {
    text: remM > 0 ? `${remM}${mS}` : t("cdLessMin"),
    short: remM > 0 ? `${remM}${mS}` : t("cdLessMin"),
    urgent: true,
    ended: false
  };
}

function fmtShortDate(iso) {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const dt = new Date(ms);
  const ruMonths = ["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"];
  const enMonths = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const m = language === "en" ? enMonths[dt.getMonth()] : ruMonths[dt.getMonth()];
  return language === "en" ? `${m} ${dt.getDate()}` : `${dt.getDate()} ${m}`;
}

function getBannerItems(poolId, kind) {
  const sets = getOmnidexSets(kind);
  if (!sets) return [];
  const metaMap = window.ITEM_META || {};
  const all = getAllUniqueItems(sets);
  const loc = language === "en" ? "en" : "ru";
  const arr = all.filter(it => metaMap[it[0]] && metaMap[it[0]].bn === poolId);
  arr.sort((a, b) => ((language === "en" ? a[2] : a[1]) || "").localeCompare((language === "en" ? b[2] : b[1]) || "", loc));
  return arr;
}

function updateHomeCountdowns(force) {
  if (active !== "home") return;
  const nowMs = Date.now();
  if (!force && nowMs - _lastHomeCdTick < 15000) return;
  _lastHomeCdTick = nowMs;
  const nodes = document.querySelectorAll("#content [data-countdown-end]");
  nodes.forEach(el => {
    const endIso = el.dataset.countdownEnd;
    const isShort = el.dataset.countdownStyle === "short";
    const r = formatRemaining(endIso, nowMs);
    const nextTxt = isShort ? r.short : r.text;
    if (el.textContent !== nextTxt) el.textContent = nextTxt;
    if (el.classList.contains("cd-pill")) {
      el.classList.toggle("cd-urgent", !!r.urgent);
      el.classList.toggle("cd-ended", !!r.ended);
    }
    const bar = el.closest(".tl-bar");
    if (bar) bar.classList.toggle("is-urgent", !!r.urgent);
  });
}

function updateHomeBannerOwnedUi(key, owned) {
  const tiles = document.querySelectorAll(`#content [data-home-item="${key}"]`);
  tiles.forEach(tile => {
    tile.classList.toggle("done", !!owned);
    const card = tile.closest(".banner-card");
    if (!card) return;
    const poolId = card.dataset.bannerId;
    const kind = card.dataset.bannerKind;
    const items = getBannerItems(poolId, kind);
    const done = items.filter(it => !!state.owned[`col-${it[0]}`]).length;
    const total = items.length;
    const ratio = total ? done / total : 0;
    const cntEl = card.querySelector("[data-banner-cnt]");
    if (cntEl) cntEl.textContent = `${done} / ${total}`;
    const barEl = card.querySelector(".banner-prog-bar i");
    if (barEl) barEl.style.transform = `scaleX(${ratio})`;
  });
}

function openCatalogGacha(kind) {
  switchActiveTab(kind);
  if (kind === "clothing") clothGroup = "gacha";
  else if (kind === "furniture") furnGroup = "gacha";
  renderContent();
}

function scrollToHomeTarget(domId) {
  const el = document.getElementById(domId);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.remove("tl-flash");
  void el.offsetWidth;
  el.classList.add("tl-flash");
}

function renderHomeTimelineHtml(nowMs) {
  const data = window.EVENTS_DATA;
  if (!data) return "";
  const isEn = language === "en";
  const DAY = 86400000;
  const activeBanners = (data.banners || []).filter(b => Date.parse(b.end) > nowMs);
  const activeEvents = (data.events || []).filter(e => e.type === "limited" && Date.parse(e.end) > nowMs);
  const all = [...activeBanners, ...activeEvents];
  if (!all.length) {
    return `
      <div class="card home-hub-sec" id="homeTimelineCard">
        <div class="home-sec-head">
          <div class="home-sec-head-left">
            <h2 class="home-sec-title">${esc(t("homeTlTitle"))}</h2>
          </div>
        </div>
        <p style="margin:0;font-size:13px;color:var(--ink-muted)">${esc(t("homeTlEmpty"))}</p>
      </div>
    `;
  }

  const startMs = nowMs - 2 * DAY;
  const maxEnd = Math.max(...all.map(x => Date.parse(x.end)));
  const endMs = Math.max(startMs + 14 * DAY, maxEnd + 2 * DAY);
  const span = endMs - startMs;
  const pctOf = ms => Math.max(0, Math.min(100, ((ms - startMs) / span) * 100));
  const nowPct = pctOf(nowMs);

  // Build smart non-overlapping ticks
  const tickSet = [startMs];
  const d = new Date(startMs);
  d.setHours(0, 0, 0, 0);
  const cursor = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  while (cursor.getTime() < endMs) {
    tickSet.push(cursor.getTime());
    const mid = new Date(cursor.getFullYear(), cursor.getMonth(), 15).getTime();
    if (mid > startMs && mid < endMs) tickSet.push(mid);
    cursor.setMonth(cursor.getMonth() + 1);
  }
  all.forEach(x => {
    const eMs = Date.parse(x.end);
    if (eMs > startMs && eMs < endMs) tickSet.push(eMs);
  });
  tickSet.push(endMs);
  tickSet.sort((a, b) => a - b);

  const ticks = [];
  for (const ts of tickSet) {
    const p = pctOf(ts);
    if (ticks.length && p - ticks[ticks.length - 1].p < 9) continue;
    if (Math.abs(p - nowPct) < 5.5 && ts !== startMs && ts !== endMs) continue;
    ticks.push({ ts, p, label: fmtShortDate(new Date(ts).toISOString()) });
  }

  const renderRow = (item, kind) => {
    const iStart = Date.parse(item.start);
    const iEnd = Date.parse(item.end);
    const hasPrev = iStart < startMs;
    const leftPct = pctOf(Math.max(iStart, startMs));
    const rightPct = pctOf(iEnd);
    const widthPct = Math.max(4, rightPct - leftPct);
    const rem = formatRemaining(item.end, nowMs);
    const title = isEn ? item.en : item.ru;
    const imgPath = isEn ? item.imgEn : item.imgRu;
    const targetAttr = kind === "banner" ? `data-tl-banner="${esc(item.id)}"` : `data-tl-event="${esc(item.id)}"`;
    return `
      <div class="tl-row">
        <button type="button" class="tl-bar${hasPrev ? " has-prev" : ""}${rem.urgent ? " is-urgent" : ""}" ${targetAttr}
          style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%;--tl-c:${esc(item.color || "var(--accent)")}"
          title="${esc(title)} · ${esc(fmtShortDate(item.end))} (${esc(rem.text)})">
          <img class="tl-bar-bg${item.containImg ? " is-contain" : ""}" src="${esc(resolveImg(imgPath))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
          <span class="tl-bar-title">${esc(title)}</span>
          <span class="tl-bar-cd" data-countdown-end="${esc(item.end)}" data-countdown-style="short">${esc(rem.short)}</span>
        </button>
      </div>
    `;
  };

  const bSorted = [...activeBanners].sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
  const eSorted = [...activeEvents].sort((a, b) => Date.parse(a.end) - Date.parse(b.end));

  return `
    <div class="card home-hub-sec" id="homeTimelineCard">
      <div class="home-sec-head">
        <div class="home-sec-head-left">
          <h2 class="home-sec-title">${esc(t("homeTlTitle"))}</h2>
          <p class="home-sec-sub">${esc(t("homeTlUpdated").replace("{d}", data.updatedAt))}</p>
        </div>
        <div class="tl-legend-items" style="font-size:11.5px;color:var(--ink-muted)">
          <span class="tl-legend-dot"><i style="background:#a78bfa"></i>${esc(t("homeTlBanners"))} (${bSorted.length})</span>
          <span class="tl-legend-dot"><i style="background:#f59e0b"></i>${esc(t("homeTlEvents"))} (${eSorted.length})</span>
        </div>
      </div>
      <div class="tl-scroll">
        <div class="tl-canvas">
          <div class="tl-now-pill" style="left:${nowPct.toFixed(2)}%">${esc(t("homeTlToday"))}</div>
          <div class="tl-now-line" style="left:${nowPct.toFixed(2)}%"></div>
          <div class="tl-axis">
            ${ticks.map((tk, i) => `
              <span class="tl-tick${i === 0 ? " is-edge-start" : ""}${i === ticks.length - 1 ? " is-edge-end" : ""}" style="left:${tk.p.toFixed(2)}%">${esc(tk.label)}</span>
            `).join("")}
          </div>
          <div class="tl-gridlines">
            ${ticks.map(tk => `<span class="tl-gridline" style="left:${tk.p.toFixed(2)}%"></span>`).join("")}
          </div>
          ${bSorted.length ? `<div class="tl-group-lbl">${esc(t("homeTlBanners"))}</div>${bSorted.map(b => renderRow(b, "banner")).join("")}` : ""}
          ${eSorted.length ? `<div class="tl-group-lbl">${esc(t("homeTlEvents"))}</div>${eSorted.map(e => renderRow(e, "event")).join("")}` : ""}
        </div>
      </div>
    </div>
  `;
}

function renderHomeBannersHtml(nowMs) {
  const data = window.EVENTS_DATA;
  if (!data || !data.banners) return "";
  const isEn = language === "en";
  const allB = data.banners.filter(b => !b.end || Date.parse(b.end) > nowMs);
  if (!allB.length) return "";
  const clothCnt = allB.filter(b => b.kind === "clothing").length;
  const furnCnt = allB.filter(b => b.kind === "furniture").length;
  const filtered = homeBannerFilter === "all" ? allB : allB.filter(b => b.kind === homeBannerFilter);

  const cards = filtered.map(b => {
    const title = isEn ? b.en : b.ru;
    const modeLbl = isEn ? b.modeEn : b.modeRu;
    const kindLbl = b.kind === "clothing" ? t("homeFilterClothing") : t("homeFilterFurniture");
    const currLbl = isEn ? b.currEn : b.currRu;
    const fullLbl = isEn ? b.fullEn : b.fullRu;
    const imgPath = isEn ? b.imgEn : b.imgRu;
    const postUrl = isEn ? b.urlEn : b.urlRu;
    const rem = formatRemaining(b.end, nowMs);
    const items = getBannerItems(b.id, b.kind);
    const done = items.filter(it => !!state.owned[`col-${it[0]}`]).length;
    const total = items.length;
    const ratio = total ? done / total : 0;
    const isExpanded = homeExpandedBanners.has(b.id);
    const limit = 8;
    const shown = isExpanded ? items : items.slice(0, limit);
    const hiddenCnt = Math.max(0, total - limit);

    return `
      <article class="banner-card" id="home-banner-${esc(b.id)}" data-banner-id="${esc(b.id)}" data-banner-kind="${esc(b.kind)}" style="--bn-c:${esc(b.color || "var(--accent)")}">
        <div class="banner-cover">
          <img src="${esc(resolveImg(imgPath))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
          <div class="banner-cover-top">
            <div class="banner-badges">
              <span class="banner-chip">${esc(modeLbl)}</span>
              <span class="banner-chip">${esc(kindLbl)}</span>
            </div>
            <span class="cd-pill${rem.urgent ? " cd-urgent" : ""}${rem.ended ? " cd-ended" : ""}" data-countdown-end="${esc(b.end)}">${esc(rem.text)}</span>
          </div>
          <h3 class="banner-cover-title">${esc(title)}</h3>
        </div>
        <div class="banner-body">
          <div class="banner-meta">
            <span>${esc(currLbl)}</span>
            <span>${esc(t("homeBannerFull"))}: <b>${esc(fullLbl)}</b></span>
            <span>${esc(t("homeEventUntil").replace("{d}", fmtShortDate(b.end)))}</span>
          </div>
          ${total ? `
            <div class="banner-prog-wrap">
              <div class="banner-prog-top">
                <span>${esc(t("homeBannerOwned"))}</span>
                <b data-banner-cnt>${done} / ${total}</b>
              </div>
              <div class="banner-prog-bar"><i style="transform:scaleX(${ratio})"></i></div>
            </div>
            <div class="banner-items">
              ${shown.map(it => {
                const itKey = it[0];
                const itName = isEn ? it[2] : it[1];
                const itDone = !!state.owned[`col-${itKey}`];
                return `
                  <button type="button" class="banner-item-tile${itDone ? " done" : ""}" data-home-item="${esc(itKey)}" data-home-cat="${esc(b.kind)}" title="${esc(itName)}" aria-label="${esc(itName)}">
                    <img src="${esc(resolveImg(it[3]))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
                  </button>
                `;
              }).join("")}
            </div>
            ${hiddenCnt > 0 ? `
              <button type="button" class="banner-expand-btn" data-banner-expand="${esc(b.id)}">
                ${esc(isExpanded ? t("homeBannerCollapse") : t("homeBannerShowAll").replace("{n}", String(hiddenCnt)))}
              </button>
            ` : ""}
          ` : ""}
          <div class="banner-foot">
            <button type="button" class="banner-foot-btn" data-open-gacha="${esc(b.kind)}">${esc(t("homeOpenCatalog"))}</button>
            <a class="banner-foot-link" href="${esc(postUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("homeOfficialLink"))}</a>
          </div>
        </div>
      </article>
    `;
  }).join("");

  return `
    <section class="card home-hub-sec" id="homeBannersSec">
      <div class="home-sec-head">
        <div class="home-sec-head-left">
          <h2 class="home-sec-title">${esc(t("homeBannersTitle"))}</h2>
          <p class="home-sec-sub">${esc(t("homeBannersSub"))}</p>
        </div>
        <div class="home-pills" role="tablist" aria-label="Banner filter">
          <button type="button" class="home-pill${homeBannerFilter === "all" ? " active" : ""}" data-bn-filter="all">${esc(t("homeFilterAll"))}<span class="cnt">${allB.length}</span></button>
          <button type="button" class="home-pill${homeBannerFilter === "clothing" ? " active" : ""}" data-bn-filter="clothing">${esc(t("homeFilterClothing"))}<span class="cnt">${clothCnt}</span></button>
          <button type="button" class="home-pill${homeBannerFilter === "furniture" ? " active" : ""}" data-bn-filter="furniture">${esc(t("homeFilterFurniture"))}<span class="cnt">${furnCnt}</span></button>
        </div>
      </div>
      <div class="banner-grid">${cards}</div>
    </section>
  `;
}

function renderHomeEventsHtml(nowMs) {
  const data = window.EVENTS_DATA;
  if (!data) return "";
  const isEn = language === "en";
  const lim = (data.events || [])
    .filter(e => e.type === "limited" && (!e.end || Date.parse(e.end) > nowMs))
    .sort((a, b) => Date.parse(a.end) - Date.parse(b.end));
  const perm = (data.events || []).filter(e => e.type === "permanent");
  const news = data.news || [];

  let bodyHtml = "";
  if (homeEventsTab === "news") {
    bodyHtml = `
      <div class="news-list">
        ${news.map(n => `
          <a class="news-row" href="${esc(isEn ? n.urlEn : n.urlRu)}" target="_blank" rel="noopener noreferrer">
            <span class="news-date">${esc(n.date)}</span>
            <span class="news-tag">${esc(isEn ? n.tagEn : n.tagRu)}</span>
            <span class="news-title">${esc(isEn ? n.en : n.ru)}</span>
            <span class="news-arrow" aria-hidden="true">↗</span>
          </a>
        `).join("")}
      </div>
    `;
  } else {
    const list = homeEventsTab === "permanent" ? perm : lim;
    bodyHtml = `
      <div class="ev-grid">
        ${list.map(ev => {
          const title = isEn ? ev.en : ev.ru;
          const desc = isEn ? ev.descEn : ev.descRu;
          const tags = (isEn ? ev.tagsEn : ev.tagsRu) || [];
          const imgPath = isEn ? ev.imgEn : ev.imgRu;
          const href = ev.url || (isEn ? ev.urlEn : ev.urlRu) || "#";
          const rem = formatRemaining(ev.end, nowMs);
          const pillCls = rem.permanent ? "cd-pill cd-perm" : `cd-pill${rem.urgent ? " cd-urgent" : ""}${rem.ended ? " cd-ended" : ""}`;
          return `
            <article class="ev-card${rem.ended ? " is-ended" : ""}" id="home-event-${esc(ev.id)}" style="--ev-c:${esc(ev.color || "var(--accent)")}">
              <div class="ev-cover${ev.containImg ? " contain" : ""}">
                <img src="${esc(resolveImg(imgPath))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">
                <span class="${pillCls} ev-cover-cd"${ev.end ? ` data-countdown-end="${esc(ev.end)}"` : ""}>${esc(rem.text)}</span>
              </div>
              <div class="ev-body">
                ${tags.length ? `<div class="ev-tags">${tags.map(tg => `<span class="ev-tag">${esc(tg)}</span>`).join("")}</div>` : ""}
                <h3 class="ev-title">${esc(title)}</h3>
                <p class="ev-desc">${esc(desc)}</p>
                <div class="ev-foot">
                  <span>${esc(ev.end ? t("homeEventUntil").replace("{d}", fmtShortDate(ev.end)) : t("homeStatusPermanent"))}</span>
                  <a class="ev-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(t("homeOfficialLink"))}</a>
                </div>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;
  }

  const hub = data.hubLinks || {};
  return `
    <section class="card home-hub-sec" id="homeEventsSec">
      <div class="home-sec-head">
        <div class="home-sec-head-left">
          <h2 class="home-sec-title">${esc(t("homeEventsTitle"))}</h2>
        </div>
        <div class="home-pills" role="tablist" aria-label="Events tabs">
          <button type="button" class="home-pill${homeEventsTab === "limited" ? " active" : ""}" data-ev-tab="limited">${esc(t("homeTabLimited"))}<span class="cnt">${lim.length}</span></button>
          <button type="button" class="home-pill${homeEventsTab === "permanent" ? " active" : ""}" data-ev-tab="permanent">${esc(t("homeTabPermanent"))}<span class="cnt">${perm.length}</span></button>
          <button type="button" class="home-pill${homeEventsTab === "news" ? " active" : ""}" data-ev-tab="news">${esc(t("homeTabNews"))}<span class="cnt">${news.length}</span></button>
        </div>
      </div>
      ${bodyHtml}
      <div class="home-ext-links">
        ${hub.hoyolab ? `<a class="home-ext-btn" href="${esc(hub.hoyolab)}" target="_blank" rel="noopener noreferrer">${esc(t("homeOpenHoyolab"))}</a>` : ""}
        <a class="home-ext-btn" href="${esc(isEn ? hub.siteEn : hub.siteRu)}" target="_blank" rel="noopener noreferrer">${esc(t("homeOpenSite"))}</a>
      </div>
    </section>
  `;
}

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
        const sec = document.getElementById("homeBannersSec");
        if (sec) {
          sec.outerHTML = renderHomeBannersHtml(Date.now());
          bindHomeHubEvents();
        }
      }
      scrollToHomeTarget(`home-banner-${id}`);
    };
  });

  content.querySelectorAll("[data-tl-event]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.tlEvent;
      if (homeEventsTab !== "limited") {
        homeEventsTab = "limited";
        const sec = document.getElementById("homeEventsSec");
        if (sec) {
          sec.outerHTML = renderHomeEventsHtml(Date.now());
          bindHomeHubEvents();
        }
      }
      scrollToHomeTarget(`home-event-${id}`);
    };
  });

  content.querySelectorAll("[data-bn-filter]").forEach(btn => {
    btn.onclick = () => {
      const f = btn.dataset.bnFilter;
      if (f === homeBannerFilter) return;
      homeBannerFilter = f;
      const sec = document.getElementById("homeBannersSec");
      if (sec) {
        sec.outerHTML = renderHomeBannersHtml(Date.now());
        bindHomeHubEvents();
      }
    };
  });

  content.querySelectorAll("[data-ev-tab]").forEach(btn => {
    btn.onclick = () => {
      const tab = btn.dataset.evTab;
      if (tab === homeEventsTab) return;
      homeEventsTab = tab;
      const sec = document.getElementById("homeEventsSec");
      if (sec) {
        sec.outerHTML = renderHomeEventsHtml(Date.now());
        bindHomeHubEvents();
      }
    };
  });

  content.querySelectorAll("[data-banner-expand]").forEach(btn => {
    btn.onclick = () => {
      const id = btn.dataset.bannerExpand;
      if (homeExpandedBanners.has(id)) homeExpandedBanners.delete(id);
      else homeExpandedBanners.add(id);
      const sec = document.getElementById("homeBannersSec");
      if (sec) {
        sec.outerHTML = renderHomeBannersHtml(Date.now());
        bindHomeHubEvents();
      }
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
      const sec = document.getElementById("homeCodesSec");
      if (sec) { sec.outerHTML = renderHomeCodesHtml(Date.now()); bindHomeHubEvents(); }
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

  const miniPromoBtn = document.getElementById("homePromoMiniBtn");
  if (miniPromoBtn) {
    miniPromoBtn.onclick = () => {
      homeCodesOpen = !homeCodesOpen;
      rerenderHomePromoAreas();
    };
  }
  const qCodesBtn = document.getElementById("quickCodesToggle");
  if (qCodesBtn) {
    qCodesBtn.onclick = () => {
      homeCodesOpen = !homeCodesOpen;
      rerenderHomePromoAreas();
    };
  }
  const calcToggleBtn = document.getElementById("homeCalcToggle");
  if (calcToggleBtn) {
    calcToggleBtn.onclick = () => {
      homeCalcOpen = !homeCalcOpen;
      const area = document.getElementById("homeCalcArea");
      if (area) {
        area.outerHTML = `<div id="homeCalcArea">${renderHomeCalcAreaHtml()}</div>`;
        bindHomeHubEvents();
      }
    };
  }
  const calcSel = document.getElementById("homeCalcBannerSel");
  if (calcSel) {
    calcSel.onchange = e => {
      homeCalcBannerId = e.target.value;
      const area = document.getElementById("homeCalcArea");
      if (area) {
        area.outerHTML = `<div id="homeCalcArea">${renderHomeCalcAreaHtml()}</div>`;
        bindHomeHubEvents();
      }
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

let colViewMode = localStorage.getItem("ppt_view_mode") === "rows" ? "rows" : "cards";
let homeCodesExpanded = false;
let homeCodesOpen = false;
let homeCalcOpen = false;
let homeCalcBannerId = "";

function getHomePromoStats(nowMs) {
  const codes = (window.EVENTS_DATA && window.EVENTS_DATA.codes) || [];
  const used = state.usedCodes || {};
  const activeList = codes.filter(c => !c.end || Date.parse(c.end) > nowMs);
  const unredeemedCount = activeList.filter(c => !used[c.code]).length;
  return { activeList, totalActive: activeList.length, unredeemedCount };
}

function rerenderHomePromoAreas() {
  const now = Date.now();
  const top = document.getElementById("homeTopArea");
  if (top) top.innerHTML = renderHomeIntroAndPromoHtml(now);
  const ban = document.getElementById("homePromoBannerArea");
  if (ban) ban.innerHTML = renderHomePromoBannerHtml(now);
  bindHomeHubEvents();
}

function renderHomeIntroAndPromoHtml(nowMs) {
  const { totalActive, unredeemedCount } = getHomePromoStats(nowMs);
  const allCollected = totalActive > 0 && unredeemedCount === 0;
  const miniPillHtml = allCollected
    ? `<button type="button" class="promo-mini-pill${homeCodesOpen ? " open" : ""}" id="homePromoMiniBtn" aria-expanded="${homeCodesOpen}">
         <span>🎟</span>
         <span>${esc(t("codesTitle"))} · ${totalActive}/${totalActive} ✓</span>
         <span class="quick-strip-chev" aria-hidden="true">▾</span>
       </button>`
    : "";
  return `
    <div class="card home-intro-card">
      <p id="pageSub" class="home-lead">${esc(t("pageSub"))}</p>
      ${miniPillHtml}
    </div>
    ${allCollected && homeCodesOpen ? `<div id="homeQuickPanel">${renderHomeCodesHtml(nowMs)}</div>` : ""}
  `;
}

function renderHomePromoBannerHtml(nowMs) {
  const { unredeemedCount } = getHomePromoStats(nowMs);
  if (unredeemedCount <= 0) return "";
  return `
    <button type="button" class="quick-strip-btn promo-banner-btn${homeCodesOpen ? " open" : ""}" id="quickCodesToggle" aria-expanded="${homeCodesOpen}">
      <span class="quick-strip-left">
        <span>🎟</span>
        <span class="quick-strip-title">${esc(t("codesTitle"))}</span>
        <span class="quick-strip-badge">${esc(t("codesActiveCount").replace("{n}", String(unredeemedCount)))}</span>
      </span>
      <span class="quick-strip-chev" aria-hidden="true">▾</span>
    </button>
    ${homeCodesOpen ? `<div id="homeQuickPanel">${renderHomeCodesHtml(nowMs)}</div>` : ""}
  `;
}
let homeCalcTokens = 0;
let homeCalcWhistles = 0;
let homeGfNeighbor = "";
let homeGfQuery = "";
let gsCatFilter = "all";

const BANNER_FULL_COST = {
  p300004: 745,
  p300006: 745,
  p300005: 852,
  p300001: 1420,
  p300002: 1420,
  p300003: 592
};

function renderHomeCodesHtml(nowMs) {
  const codes = (window.EVENTS_DATA && window.EVENTS_DATA.codes) || [];
  if (!codes.length) return "";
  const isEn = language === "en";
  const used = state.usedCodes || {};
  const activeList = codes.filter(c => !c.end || Date.parse(c.end) > nowMs);
  if (!activeList.length) return "";
  const sorted = [...activeList].sort((a, b) => {
    const ua = !!used[a.code], ub = !!used[b.code];
    if (ua !== ub) return ua ? 1 : -1;
    const ea = a.end ? Date.parse(a.end) : Infinity;
    const eb = b.end ? Date.parse(b.end) : Infinity;
    return ea - eb;
  });
  const unredeemedCount = activeList.filter(c => !used[c.code]).length;
  const shown = homeCodesExpanded ? sorted : sorted.slice(0, 4);
  const langSlug = isEn ? "en-us" : "ru-ru";

  return `
    <section class="card home-hub-sec" id="homeCodesSec">
      <div class="home-sec-head">
        <div class="home-sec-head-left">
          <h2 class="home-sec-title">${esc(t("codesTitle"))}</h2>
          <p class="home-sec-sub">${esc(t("codesActiveCount").replace("{n}", String(unredeemedCount)))}</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm" id="codesToggleAllBtn">
            ${esc(unredeemedCount > 0 ? t("markSet") : t("unmarkSet"))}
          </button>
          ${sorted.length > 4 ? `
            <button type="button" class="btn btn-sm" id="codesExpandBtn">
              ${esc(homeCodesExpanded ? t("codesCollapse") : t("codesShowAll").replace("{n}", String(sorted.length)))}
            </button>
          ` : ""}
        </div>
      </div>
      <div class="codes-grid">
        ${shown.map(c => {
          const isUsed = !!used[c.code];
          const expSoon = c.end && (Date.parse(c.end) - nowMs < 7 * 86400000);
          const expTxt = c.end ? t("codeUntil").replace("{d}", fmtShortDate(c.end)) : t("codeNoExp");
          return `
            <div class="code-card${isUsed ? " used" : ""}">
              <div class="code-top">
                <span class="code-str">${esc(c.code)}</span>
                <span class="code-badge${expSoon ? " exp" : ""}">${esc(expTxt)}</span>
              </div>
              <div class="code-rw">${esc(isEn ? c.rwEn : c.rwRu)}</div>
              <div class="code-actions">
                <button type="button" class="code-copy-btn" data-copy-code="${esc(c.code)}">${esc(t("codeCopy"))}</button>
                <button type="button" class="code-used-btn${isUsed ? " active" : ""}" data-used-code="${esc(c.code)}">${isUsed ? "✓ " : ""}${esc(t("codeUsed"))}</button>
                <a class="code-redeem-link" href="https://planet.hoyoverse.com/${langSlug}/redeem?code=${encodeURIComponent(c.code)}" target="_blank" rel="noopener noreferrer">${esc(t("codeRedeem"))}</a>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

function getBannerCalcMetrics(b) {
  const items = getBannerItems(b.id, b.kind);
  const total = items.length;
  const done = items.filter(it => !!state.owned[`col-${it[0]}`]).length;
  const remRatio = total ? Math.max(0, (total - done) / total) : 0;
  const cap = Number(b.fullCost) || BANNER_FULL_COST[b.id] || 0;
  const estNeedTotal = Math.round(cap * remRatio);
  const needAfterTokens = Math.max(0, estNeedTotal - homeCalcTokens);
  const perPull = b.mode === "produce" ? 3.5 : 10;
  const estPullsRaw = done >= total ? 0 : (b.mode === "produce" ? Math.ceil(needAfterTokens / perPull) : Math.ceil(Math.max(0, (total - done)) * 4));
  const pullsAfterWhistles = Math.max(0, estPullsRaw - homeCalcWhistles);
  return { total, done, cap, estNeedTotal, needAfterTokens, estPullsRaw, pullsAfterWhistles };
}

function updateHomeCalcStats() {
  const banners = (window.EVENTS_DATA && window.EVENTS_DATA.banners) || [];
  const b = banners.find(x => x.id === homeCalcBannerId) || banners[0];
  if (!b) return;
  const m = getBannerCalcMetrics(b);
  const elNeed = document.getElementById("calcNeedVal");
  const elPulls = document.getElementById("calcPullsVal");
  if (elNeed) elNeed.textContent = fmtSp(m.needAfterTokens);
  if (elPulls) elPulls.textContent = m.done >= m.total ? "0 ✓" : `~${m.pullsAfterWhistles}`;
}

function bindGiftFinderClicks(container) {
  container.querySelectorAll("[data-gf-cat][data-gf-key]").forEach(btn => {
    btn.onclick = () => openItemModal(btn.dataset.gfCat, "", btn.dataset.gfKey);
  });
  container.querySelectorAll("[data-gf-nb]").forEach(btn => {
    btn.onclick = () => { activeNeighborId = btn.dataset.gfNb; switchActiveTab("neighbors"); };
  });
}

let _itemCatIndexCache = null;
function getItemCatIndex() {
  if (_itemCatIndexCache) return _itemCatIndexCache;
  const map = new Map();
  if (window.OMNIDEX_DATA) {
    for (const [catId, sets] of Object.entries(window.OMNIDEX_DATA)) {
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        for (const it of s.items) {
          if (!map.has(it[0])) map.set(it[0], { catId, setId: s.id, item: it });
        }
      }
    }
  }
  _itemCatIndexCache = map;
  return map;
}

let _allGiftCatalogCache = null;
const GIFT_CAT_ORDER = ["cooking", "furniture", "clothing", "creatures", "plants", "other"];
function getGiftCatLabel(catId) {
  const c = categories.find(x => x.id === catId);
  return c ? tr(c.name) : catId;
}
function getAllGiftCatalog() {
  if (_allGiftCatalogCache) return _allGiftCatalogCache;
  const list = [];
  const seen = new Set();
  if (window.OMNIDEX_DATA) {
    for (const catId of GIFT_CAT_ORDER) {
      const sets = window.OMNIDEX_DATA[catId];
      if (!Array.isArray(sets)) continue;
      for (const s of sets) {
        for (const it of s.items) {
          if (seen.has(it[0])) continue;
          seen.add(it[0]);
          const ru = it[1] || "";
          const en = it[2] || ru;
          list.push({
            catId,
            setObj: s,
            key: it[0],
            ru,
            en,
            img: it[3] || "",
            ruLow: ru.toLowerCase(),
            enLow: en.toLowerCase()
          });
        }
      }
    }
  }
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  for (const n of nbs) {
    for (const lv of ["loved", "liked"]) {
      for (const g of (n[lv] || [])) {
        const key = g.key || `nb-${(g.en || g.ru || "").toLowerCase()}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const ru = g.ru || g.en || "";
        const en = g.en || ru;
        list.push({
          catId: g.cat || "other",
          setObj: null,
          key: g.key || "",
          ru,
          en,
          img: g.img || "",
          ruLow: ru.toLowerCase(),
          enLow: en.toLowerCase()
        });
      }
    }
  }
  _allGiftCatalogCache = list;
  return list;
}

function renderNeighborsGiftResultsHtml() {
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  const isEn = language === "en";
  const q = homeGfQuery.trim().toLowerCase();
  const selNb = homeGfNeighbor ? nbs.find(n => n.id === homeGfNeighbor) : null;

  if (!q && !selNb) {
    return `<p class="nb-gf-hint">${esc(isEn ? "Type any item (dish, furniture, clothing, fish…) to see who loves or likes it." : "Введите любой предмет (блюдо, мебель, одежда, рыба…), чтобы узнать, кто его любит или кому он нравится.")}</p>`;
  }

  if (!q && selNb) {
    const idxMap = getItemCatIndex();
    const tagStripHtml = `<div class="gf-tag-strip" style="margin-top:10px">
      ${((isEn ? selNb.likedEn : selNb.likedRu) || []).length ? `<span class="gf-tag-lbl">${esc(t("gfLikesTags"))}</span>${((isEn ? selNb.likedEn : selNb.likedRu) || []).map(tg => `<span class="gf-tag-pill">${esc(tg)}</span>`).join("")}` : ""}
      ${((isEn ? selNb.disTagsEn : selNb.disTagsRu) || []).length ? `<span class="gf-tag-lbl" style="margin-left:6px">${esc(t("gfDislikesTags"))}</span>${((isEn ? selNb.disTagsEn : selNb.disTagsRu) || []).map(tg => `<span class="gf-tag-pill bad">${esc(tg)}</span>`).join("")}` : ""}
    </div>`;
    const rows = [];
    for (const lv of ["loved", "liked"]) {
      for (const g of (selNb[lv] || [])) {
        rows.push({ lv, g, found: g.key ? idxMap.get(g.key) : null });
      }
    }
    const cardsHtml = rows.length
      ? `<div class="gf-grid">${rows.map(r => {
          const gName = isEn ? r.g.en : r.g.ru;
          const owned = r.g.key && !!state.owned[`col-${r.g.key}`];
          const attrs = r.found ? `data-gf-cat="${esc(r.found.catId)}" data-gf-key="${esc(r.g.key)}"` : `data-gf-nb="${esc(selNb.id)}"`;
          return `<button type="button" class="gf-card" ${attrs}>
            <img class="gf-ico" src="${esc(resolveImg(r.g.img || ""))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
            <div class="gf-body">
              <div class="gf-name">${esc(gName)}${owned ? " ✓" : ""}</div>
              <div class="gf-sub">
                <span class="${r.lv === "loved" ? "gf-heart" : ""}">${esc(r.lv === "loved" ? "♥ " + t("gfLoved") : "★ " + t("gfLiked"))}</span>
              </div>
            </div>
          </button>`;
        }).join("")}</div>`
      : `<p class="nb-gf-hint">${esc(t("gfEmpty"))}</p>`;
    return tagStripHtml + cardsHtml;
  }

  // Search full catalog by item name
  const catalog = getAllGiftCatalog();
  const scored = [];
  for (let i = 0; i < catalog.length; i++) {
    const it = catalog[i];
    const rPos = it.ruLow.indexOf(q);
    const ePos = it.enLow.indexOf(q);
    if (rPos < 0 && ePos < 0) continue;
    let rank = 2;
    if (it.ruLow === q || it.enLow === q) rank = 0;
    else if (rPos === 0 || ePos === 0) rank = 1;
    scored.push({ it, rank });
  }
  scored.sort((a, b) => a.rank - b.rank || (isEn ? a.it.en : a.it.ru).localeCompare(isEn ? b.it.en : b.it.ru, isEn ? "en" : "ru"));
  const hits = scored.slice(0, 16);
  if (!hits.length) {
    return `<p class="nb-gf-hint">${esc(isEn ? "No matching items found in catalog." : "Предмет не найден в каталоге.")}</p>`;
  }

  const renderNbChip = (r) => {
    const cls = r.lv === "loved" ? "loved" : (r.lv === "disliked" ? "disliked" : "liked");
    const reason = r.tag ? `<span class="rel-reason">· ${esc(r.tag)}</span>` : "";
    return `<button type="button" class="rel-chip ${cls}" data-gf-nb="${esc(r.n.id)}"><img src="${esc(r.n.img)}" alt="" loading="lazy"><span>${esc(isEn ? r.n.en : r.n.ru)}</span>${reason}</button>`;
  };

  return `<div class="gf-item-list">${hits.map(({ it }) => {
    let matches = getNeighborGiftMatches(it.catId, it.key, it.ru, it.en, it.setObj);
    if (selNb) matches = matches.filter(m => m.n.id === selNb.id);
    const loved = matches.filter(m => m.lv === "loved");
    const liked = matches.filter(m => m.lv === "liked");
    const bad = matches.filter(m => m.lv === "disliked");
    const itemName = isEn ? it.en : it.ru;
    const owned = it.key && !!state.owned[`col-${it.key}`];
    const hasPositive = loved.length > 0 || liked.length > 0;
    const nobodyTxt = selNb
      ? (isEn ? "Not liked by this neighbor" : "Этому соседу не нравится")
      : (isEn ? "Nobody likes this item" : "Никому не нравится");
    const openAttrs = it.key ? `data-gf-cat="${esc(it.catId)}" data-gf-key="${esc(it.key)}"` : "";
    return `
      <div class="gf-item-card">
        <button type="button" class="gf-item-top" ${openAttrs}>
          <img class="gf-ico" src="${esc(resolveImg(it.img || ""))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
          <div class="gf-body">
            <div class="gf-name">${esc(itemName)}${owned ? " ✓" : ""}</div>
            <div class="gf-item-cat">${esc(getGiftCatLabel(it.catId))}</div>
          </div>
        </button>
        <div class="gf-item-reacts">
          ${loved.length ? `<div class="gf-react-row"><span class="gf-react-lbl is-love">♥ ${esc(t("relLovedTitle"))}:</span>${loved.map(renderNbChip).join("")}</div>` : ""}
          ${liked.length ? `<div class="gf-react-row"><span class="gf-react-lbl is-like">★ ${esc(t("relLikedTitle"))}:</span>${liked.map(renderNbChip).join("")}</div>` : ""}
          ${!hasPositive ? `<span class="gf-nobody-pill">${esc(nobodyTxt)}</span>` : ""}
          ${bad.length ? `<div class="gf-react-row"><span class="gf-react-lbl is-bad">✕ ${esc(t("relDislikedTitle"))}:</span>${bad.map(renderNbChip).join("")}</div>` : ""}
        </div>
      </div>
    `;
  }).join("")}</div>`;
}

function renderNeighborsGiftFinderHtml() {
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  const isEn = language === "en";
  return `
    <div class="nb-gf-head">
      <h3>🎁 ${esc(isEn ? "Gift Finder" : "Поиск подарков")}</h3>
    </div>
    <div class="tools-controls">
      <div class="search-box" style="flex:1;min-width:200px">
        ${ICONS.search}
        <input id="nbGfQueryInp" class="input" type="search" value="${esc(homeGfQuery)}" placeholder="${esc(isEn ? "Search any item (dish, furniture, clothing, fish…)" : "Поиск любого предмета (блюдо, мебель, одежда, рыба…)")}">
      </div>
      <select id="nbGfNeighborSel" class="select" aria-label="Neighbor">
        <option value="">${esc(t("gfAllNeighbors"))}</option>
        ${nbs.map(n => `<option value="${esc(n.id)}"${homeGfNeighbor === n.id ? " selected" : ""}>${esc(isEn ? n.en : n.ru)}</option>`).join("")}
      </select>
    </div>
    <div id="nbGfResults">${renderNeighborsGiftResultsHtml()}</div>
  `;
}

function renderHomeCalcAreaHtml() {
  const data = window.EVENTS_DATA;
  const nowMs = Date.now();
  const banners = ((data && data.banners) || []).filter(b => !b.end || Date.parse(b.end) > nowMs);
  if (!banners.length) return "";
  const isEn = language === "en";
  if (!homeCalcBannerId || !banners.some(x => x.id === homeCalcBannerId)) homeCalcBannerId = banners[0].id;
  const b = banners.find(x => x.id === homeCalcBannerId) || banners[0];
  const bName = isEn ? b.en : b.ru;
  if (!homeCalcOpen) {
    return `
      <div class="home-calc-wrap">
        <button type="button" class="quick-strip-btn home-calc-toggle" id="homeCalcToggle" aria-expanded="false">
          <span class="quick-strip-left">
            <span>🎲</span>
            <span class="quick-strip-title">${esc(t("toolCalcTab"))}</span>
            <span class="quick-strip-badge">${esc(bName)}</span>
          </span>
          <span class="quick-strip-chev" aria-hidden="true">▾</span>
        </button>
      </div>
    `;
  }
  const m = getBannerCalcMetrics(b);
  const tokName = isEn ? (b.tokEn || "Tokens") : (b.tokRu || "Жетоны");
  const currName = isEn ? (b.currEn || "Whistles") : (b.currRu || "Рожки");
  const calcNote = m.done >= m.total
    ? t("calcDone")
    : (b.mode === "produce"
      ? (isEn
        ? `Produce spends "${currName}" and yields "${tokName}" (full set: ${fmtSp(m.cap)}). Every 10 pulls guarantee at least one drop of 20+ (avg ~35 per 10).`
        : `В «Чудо-крафте» тратится «${currName}» и выпадает «${tokName}» (полный комплект — ${fmtSp(m.cap)}). За каждые 10 попыток хотя бы раз гарантированно выпадает ≥ 20 ед. (в среднем ~35 за 10).`)
      : (isEn
        ? `Starsea Call spends "${currName}"; duplicates turn into "${tokName}" for direct exchange (full set: ${fmtSp(m.cap)}). Every 10 calls guarantee at least one Stellar+ piece.`
        : `В «Призыве» тратится «${currName}», а дубликаты превращаются в «${tokName}» для выкупа (полный комплект — ${fmtSp(m.cap)}). За каждые 10 призывов гарантирована минимум 1 вещь особого качества или выше.`));
  return `
    <div class="home-calc-wrap">
      <button type="button" class="quick-strip-btn home-calc-toggle open" id="homeCalcToggle" aria-expanded="true">
        <span class="quick-strip-left">
          <span>🎲</span>
          <span class="quick-strip-title">${esc(t("toolCalcTab"))}</span>
          <span class="quick-strip-badge">${esc(bName)}</span>
        </span>
        <span class="quick-strip-chev" aria-hidden="true">▾</span>
      </button>
      <section class="card home-hub-sec home-calc-panel" id="homeToolsSec">
        <div class="tools-controls">
          <select id="homeCalcBannerSel" class="select" aria-label="Banner">
            ${banners.map(x => `<option value="${esc(x.id)}"${x.id === b.id ? " selected" : ""}>${esc(isEn ? x.en : x.ru)} (${esc(isEn ? x.modeEn : x.modeRu)})</option>`).join("")}
          </select>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-secondary)">
            <span>${isEn ? "Have" : "Есть"} «${esc(tokName)}»:</span>
            <input id="homeCalcTokensInp" class="input" type="number" min="0" value="${homeCalcTokens}" style="width:92px">
          </label>
          <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--ink-secondary)">
            <span>${isEn ? "Have" : "Есть"} «${esc(currName)}»:</span>
            <input id="homeCalcWhistlesInp" class="input" type="number" min="0" value="${homeCalcWhistles}" style="width:92px">
          </label>
        </div>
        <div class="calc-summary">
          <div class="calc-stat"><span>${esc(t("calcOwned"))}</span><b>${m.done} / ${m.total}</b></div>
          <div class="calc-stat"><span>${isEn ? "Needed" : "Осталось"} (${esc(tokName)})</span><b id="calcNeedVal">${fmtSp(m.needAfterTokens)}</b><small>${isEn ? "Full set" : "Полный комплект"}: ${fmtSp(m.cap)}</small></div>
          <div class="calc-stat"><span>${isEn ? "Est. needed" : "Ещё нужно"} (${esc(currName)})</span><b id="calcPullsVal">${m.done >= m.total ? "0 ✓" : `~${m.pullsAfterWhistles}`}</b></div>
        </div>
        <p class="calc-note">${esc(calcNote)}</p>
      </section>
    </div>
  `;
}

function renderHomeView() {
  const isEn = language === "en";
  const nowMs = Date.now();
  _lastHomeCdTick = nowMs;
  const nearest = (typeof getNearestBirthday === "function") ? getNearestBirthday() : null;
  const bdayBanner = nearest ? `
    <div class="bday-banner" style="margin-bottom:16px;margin-top:0;cursor:pointer" id="homeBdayBanner">
      <img src="${esc(nearest.person.img)}" alt="">
      <span>${esc(nearest.days === 0 ? t("todayBirthday") : t("nextBirthday"))}: <b>${esc(isEn ? nearest.person.en : nearest.person.ru)}</b></span>
      <small>${isEn ? `${nearest.m}/${nearest.d}` : `${nearest.d}.${nearest.m}`}${nearest.days > 0 ? ` · ${nearest.days}d` : ""}</small>
    </div>
  ` : "";

  document.getElementById("content").innerHTML = `
    <div id="homeTopArea">${renderHomeIntroAndPromoHtml(nowMs)}</div>

    ${bdayBanner}
    <div id="homePromoBannerArea">${renderHomePromoBannerHtml(nowMs)}</div>
    ${renderHomeTimelineHtml(nowMs)}
    <div id="homeCalcArea">${renderHomeCalcAreaHtml()}</div>
    ${renderHomeBannersHtml(nowMs)}
    ${renderHomeEventsHtml(nowMs)}
  `;

  bindHomeHubEvents();
}
