// Home events hub: timeline, banners and events/news tabs.

function renderHomeTimelineHtml(nowMs) {
  const data = window.EVENTS_DATA;
  if (!data) return "";
  const DAY = 86400000;
  const activeBanners = (data.banners || []).filter(b => Date.parse(b.end) > nowMs);
  const activeEvents = (data.events || []).filter(e => e.type === "limited" && Date.parse(e.end) > nowMs);
  const all = [...activeBanners, ...activeEvents];
  if (!all.length) {
    return `
      <div class="card home-hub-sec" id="homeTimelineCard">
        ${renderHomeSectionHead(t("homeTlTitle"))}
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
    const title = pickText(item.ru, item.en);
    const imgPath = pickText(item.imgRu, item.imgEn);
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
      ${renderHomeSectionHead(t("homeTlTitle"), t("homeTlUpdated").replace("{d}", data.updatedAt), `
        <div class="tl-legend-items" style="font-size:11.5px;color:var(--ink-muted)">
          <span class="tl-legend-dot"><i style="background:#a78bfa"></i>${esc(t("homeTlBanners"))} (${bSorted.length})</span>
          <span class="tl-legend-dot"><i style="background:#f59e0b"></i>${esc(t("homeTlEvents"))} (${eSorted.length})</span>
        </div>
      `)}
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
  const allB = data.banners.filter(b => !b.end || Date.parse(b.end) > nowMs);
  if (!allB.length) return "";
  const clothCnt = allB.filter(b => b.kind === "clothing").length;
  const furnCnt = allB.filter(b => b.kind === "furniture").length;
  const filtered = homeBannerFilter === "all" ? allB : allB.filter(b => b.kind === homeBannerFilter);

  const cards = filtered.map(b => {
    const title = pickText(b.ru, b.en);
    const modeLbl = pickText(b.modeRu, b.modeEn);
    const kindLbl = b.kind === "clothing" ? t("homeFilterClothing") : t("homeFilterFurniture");
    const currLbl = pickText(b.currRu, b.currEn);
    const fullLbl = pickText(b.fullRu, b.fullEn);
    const imgPath = pickText(b.imgRu, b.imgEn);
    const postUrl = pickText(b.urlRu, b.urlEn);
    const rem = formatRemaining(b.end, nowMs);
    const { items, done, total, ratio } = getBannerProgress(b.id, b.kind);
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
            <span class="${countdownPillClass(rem)}" data-countdown-end="${esc(b.end)}">${esc(rem.text)}</span>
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
                const itName = pickText(it[1], it[2]);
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
      ${renderHomeSectionHead(t("homeBannersTitle"), t("homeBannersSub"), `
        <div class="home-pills" role="tablist" aria-label="Banner filter">
          ${renderHomePill("data-bn-filter", "all", t("homeFilterAll"), allB.length, homeBannerFilter === "all")}
          ${renderHomePill("data-bn-filter", "clothing", t("homeFilterClothing"), clothCnt, homeBannerFilter === "clothing")}
          ${renderHomePill("data-bn-filter", "furniture", t("homeFilterFurniture"), furnCnt, homeBannerFilter === "furniture")}
        </div>
      `)}
      <div class="banner-grid">${cards}</div>
    </section>
  `;
}

function renderHomeEventsHtml(nowMs) {
  const data = window.EVENTS_DATA;
  if (!data) return "";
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
          <a class="news-row" href="${esc(pickText(n.urlRu, n.urlEn))}" target="_blank" rel="noopener noreferrer">
            <span class="news-date">${esc(n.date)}</span>
            <span class="news-tag">${esc(pickText(n.tagRu, n.tagEn))}</span>
            <span class="news-title">${esc(pickText(n.ru, n.en))}</span>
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
          const title = pickText(ev.ru, ev.en);
          const desc = pickText(ev.descRu, ev.descEn);
          const tags = pickText(ev.tagsRu, ev.tagsEn) || [];
          const imgPath = pickText(ev.imgRu, ev.imgEn);
          const href = ev.url || pickText(ev.urlRu, ev.urlEn) || "#";
          const rem = formatRemaining(ev.end, nowMs);
          const pillCls = countdownPillClass(rem, true);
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
      ${renderHomeSectionHead(t("homeEventsTitle"), "", `
        <div class="home-pills" role="tablist" aria-label="Events tabs">
          ${renderHomePill("data-ev-tab", "limited", t("homeTabLimited"), lim.length, homeEventsTab === "limited")}
          ${renderHomePill("data-ev-tab", "permanent", t("homeTabPermanent"), perm.length, homeEventsTab === "permanent")}
          ${renderHomePill("data-ev-tab", "news", t("homeTabNews"), news.length, homeEventsTab === "news")}
        </div>
      `)}
      ${bodyHtml}
      <div class="home-ext-links">
        ${hub.hoyolab ? `<a class="home-ext-btn" href="${esc(hub.hoyolab)}" target="_blank" rel="noopener noreferrer">${esc(t("homeOpenHoyolab"))}</a>` : ""}
        <a class="home-ext-btn" href="${esc(pickText(hub.siteRu, hub.siteEn))}" target="_blank" rel="noopener noreferrer">${esc(t("homeOpenSite"))}</a>
      </div>
    </section>
  `;
}
