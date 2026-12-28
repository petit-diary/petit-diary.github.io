// Home events hub: current season, timeline, banners and events/news tabs.

function getSeasonChecklistItems(s) {
  const list = Array.isArray(s.checklist) ? s.checklist : [];
  return list.map(item => {
    const label = pickText(item.ru, item.en);
    if (item.auto === "neighbors") {
      const ids = Array.isArray(s.neighbors) ? s.neighbors : [];
      const res = state.residents || {};
      const d = ids.filter(id => !!res[id]).length;
      const total = ids.length;
      return { id: item.id, label, done: total > 0 && d >= total, countText: `${d}/${total}`, tab: "neighbors" };
    }
    if (item.auto === "seasonGifts") {
      if (typeof getNeighborGiftGroups === "function") {
        const groups = getNeighborGiftGroups().filter(g => g.origin && g.origin.key === "snowfall");
        let d = 0, total = 0;
        for (const g of groups) {
          for (const tr of (g.tiers || [])) {
            total++;
            if (state.owned && state.owned[`ks-${g.neighbor.id}-${tr.t}`]) d++;
          }
        }
        const wonder = (window.KEEPSAKES_DATA && window.KEEPSAKES_DATA.wonderSnowfall) || [];
        for (const w of wonder) {
          total++;
          if (state.owned && state.owned[`ks-wonder-${w.id}`]) d++;
        }
        return { id: item.id, label, done: total > 0 && d >= total, countText: `${d}/${total}`, tab: "seasonGifts" };
      }
      return { id: item.id, label, done: false, countText: "0/39", tab: "seasonGifts" };
    }
    if (item.auto === "voyage" && window.PPT_VOYAGE && s.voyageZone) {
      const islets = (window.PPT_VOYAGE.ISLETS || []).filter(x => x.zone === s.voyageZone);
      const d = islets.filter(x => !!state.owned[`vy-visit-${x.id}`]).length;
      const total = islets.length;
      return { id: item.id, label, done: total > 0 && d >= total, countText: `${d}/${total}`, tab: "voyage" };
    }
    if (item.auto === "flowerBase" && typeof flowerData !== "undefined" && s.flowerRu) {
      const fi = flowerData.findIndex(f => f[0] === s.flowerRu);
      const keys = (fi >= 0 && typeof getPlannerSpeciesKeys === "function") ? getPlannerSpeciesKeys(fi).baseKeys : [];
      const d = keys.filter(k => {
        if (!state.owned[k]) return false;
        const m = /^flb-(\d+)-([a-z0-9-]+)$/.exec(k);
        if (m && typeof getPlantIdForFlowerColor === "function") {
          const plantId = getPlantIdForFlowerColor(Number(m[1]), m[2]);
          if (plantId && state.owned[`col-${plantId}`] === false) return false;
        }
        return true;
      }).length;
      const total = keys.length;
      return { id: item.id, label, done: total > 0 && d >= total, countText: `${d}/${total}`, tab: "flowers", flowerRu: s.flowerRu };
    }
    if (item.auto === "flower" && typeof flowerData !== "undefined" && s.flowerRu) {
      const fi = flowerData.findIndex(f => f[0] === s.flowerRu);
      const recipes = fi >= 0 ? (flowerData[fi][3] || []) : [];
      const d = fi >= 0 ? recipes.filter((_, j) => !!state.owned[`fl-${fi}-${j}`]).length : 0;
      const total = recipes.length;
      return { id: item.id, label, done: total > 0 && d >= total, countText: `${d}/${total}`, tab: "flowers", flowerRu: s.flowerRu };
    }
    const stateKey = `sn-${s.id}-${item.id}`;
    return { id: item.id, label, done: !!state.owned[stateKey], countText: "", tab: "", stateKey };
  });
}

function renderHomeSeasonHtml(nowMs) {
  const s = window.EVENTS_DATA && window.EVENTS_DATA.season;
  if (!s || (s.end && Date.parse(s.end) <= nowMs)) return "";
  const rem = formatRemaining(s.end, nowMs);
  const pillCls = countdownPillClass(rem);
  const title = pickText(s.ru, s.en);
  const desc = pickText(s.descRu, s.descEn);
  const postUrl = pickText(s.urlRu, s.urlEn) || "#";
  const startMs = s.start ? Date.parse(s.start) : NaN;
  const endMs = s.end ? Date.parse(s.end) : NaN;
  const hasRange = Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs;
  const ratio = hasRange ? Math.max(0, Math.min(1, (nowMs - startMs) / (endMs - startMs))) : 0;
  const pct = ratio * 100;
  const tasks = getSeasonChecklistItems(s);
  const tasksDone = tasks.filter(x => x.done).length;
  const allTasksDone = tasks.length > 0 && tasksDone === tasks.length;
  const clRatio = tasks.length ? tasksDone / tasks.length : 0;

  return `
    <section class="card home-hub-sec season-card" id="homeSeasonSec" style="--sn-c:${esc(s.color || "var(--accent)")}">
      <div class="season-hero">
        ${s.img ? `<img class="season-bg" src="${esc(resolveImg(s.img))}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}
        <div class="season-content">
          <div class="season-top">
            <h2 class="season-title">${esc(title)}</h2>
            <span class="season-badge-main">${esc(t("Current Season"))}</span>
          </div>
          ${desc ? `<p class="season-desc">${esc(desc)}</p>` : ""}
          <div class="season-actions">
            <button type="button" class="season-action-btn" data-open-season-neighbors="snowfall">${esc(t("Neighbors →"))}</button>
            <button type="button" class="season-action-btn" data-open-season-gifts="1">${esc(t("Keepsakes →"))}</button>
            <button type="button" class="season-action-btn" data-open-season-voyage="${esc(s.voyageZone || "h84")}">${esc(t("Starsea Voyage →"))}</button>
            <button type="button" class="season-action-btn" ${s.flowerRu ? `data-open-season-flower="${esc(s.flowerRu)}"` : `data-open-season-tab="plants"`}>${esc(s.flowerRu ? `${pickText(s.flowerRu, "Winter Adonis")} →` : t("Plants →"))}</button>
            <a class="season-action-link" href="${esc(postUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("Official post ↗"))}</a>
            ${s.end ? `<span class="${pillCls} season-cd" data-countdown-end="${esc(s.end)}">${esc(rem.text)}</span>` : ""}
          </div>
        </div>
      </div>
      ${allTasksDone ? `
        <div class="season-checklist is-complete">
          <span class="season-cl-done-ico" aria-hidden="true">✓</span>
          <span class="season-cl-done-txt">${esc(t("All seasonal goals completed"))}</span>
          <b class="season-cl-done-cnt">${tasksDone} / ${tasks.length}</b>
        </div>
      ` : (tasks.length ? `
        <div class="season-checklist">
          <div class="season-cl-head">
            <span>${esc(t("Season Checklist"))}</span>
            <b>${tasksDone} / ${tasks.length}</b>
          </div>
          <div class="season-cl-bar"><i style="transform:scaleX(${clRatio.toFixed(4)})"></i></div>
          <div class="season-cl-grid">
            ${tasks.map(it => {
              const attr = it.flowerRu
                ? `data-open-season-flower="${esc(it.flowerRu)}"`
                : it.tab === "neighbors"
                  ? `data-open-season-neighbors="snowfall"`
                  : it.tab === "seasonGifts"
                    ? `data-open-season-gifts="1"`
                    : it.tab === "voyage"
                      ? `data-open-season-voyage="${esc(s.voyageZone || "h84")}"`
                      : it.tab
                        ? `data-open-season-tab="${esc(it.tab)}"`
                        : `data-season-toggle="${esc(it.stateKey)}"`;
              return `
                <button type="button" class="season-cl-item${it.done ? " done" : ""}" ${attr}>
                  <span class="season-cl-box" aria-hidden="true">${it.done ? "✓" : ""}</span>
                  <span class="season-cl-lbl">${esc(it.label)}</span>
                  ${it.countText ? `<span class="season-cl-cnt">${esc(it.countText)}</span>` : ""}
                </button>
              `;
            }).join("")}
          </div>
        </div>
      ` : "")}
    </section>
  `;
}

function renderHomeTimelineHtml(nowMs) {
  const data = window.EVENTS_DATA;
  if (!data) return "";
  const DAY = 86400000;
  const season = data.season && data.season.start && data.season.end && Date.parse(data.season.end) > nowMs
    ? data.season
    : null;
  const activeBanners = (data.banners || []).filter(b => Date.parse(b.end) > nowMs);
  const activeEvents = (data.events || []).filter(e => e.type === "limited" && Date.parse(e.end) > nowMs);
  const all = [...(season ? [season] : []), ...activeBanners, ...activeEvents];
  if (!all.length) {
    return `
      <div class="card home-hub-sec" id="homeTimelineCard">
        ${renderHomeSectionHead(t("Events & Banners Timeline"))}
        <p style="margin:0;font-size:13px;color:var(--ink-muted)">${esc(t("No active timed events right now"))}</p>
      </div>
    `;
  }

  const startMs = nowMs - 2 * DAY;
  const maxEnd = Math.max(...all.map(x => Date.parse(x.end)));
  const endMs = Math.min(Math.max(startMs + 14 * DAY, maxEnd + 2 * DAY), startMs + 32 * DAY);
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
    const hasNext = iEnd > endMs;
    const leftPct = pctOf(Math.max(iStart, startMs));
    const rightPct = pctOf(Math.min(iEnd, endMs));
    const widthPct = Math.max(4, rightPct - leftPct);
    const rem = formatRemaining(item.end, nowMs);
    const title = pickText(item.ru, item.en);
    const imgPath = item.img || pickText(item.imgRu, item.imgEn);
    const targetAttr = kind === "season"
      ? `data-tl-season="1"`
      : kind === "banner"
        ? `data-tl-banner="${esc(item.id)}"`
        : `data-tl-event="${esc(item.id)}"`;
    return `
      <div class="tl-row">
        <button type="button" class="tl-bar${hasPrev ? " has-prev" : ""}${hasNext ? " has-next" : ""}${rem.urgent ? " is-urgent" : ""}" ${targetAttr}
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
      ${renderHomeSectionHead(t("Events & Banners Timeline"), t("Updated {d}").replace("{d}", data.updatedAt), `
        <div class="tl-head-right">
          <div class="tl-legend-items" style="font-size:11.5px;color:var(--ink-muted)">
            ${season ? `<span class="tl-legend-dot"><i style="background:${esc(season.color || "#38bdf8")}"></i>${esc(t("Season"))}</span>` : ""}
            <span class="tl-legend-dot"><i style="background:#a78bfa"></i>${esc(t("Banners"))} (${bSorted.length})</span>
            <span class="tl-legend-dot"><i style="background:#f59e0b"></i>${esc(t("Events"))} (${eSorted.length})</span>
          </div>
        </div>
      `)}
      <div class="tl-scroll">
        <div class="tl-canvas">
          <div class="tl-now-pill" style="left:${nowPct.toFixed(2)}%">${esc(t("Today"))}</div>
          <div class="tl-now-line" style="left:${nowPct.toFixed(2)}%"></div>
          <div class="tl-axis">
            ${ticks.map((tk, i) => `
              <span class="tl-tick${i === 0 ? " is-edge-start" : ""}${i === ticks.length - 1 ? " is-edge-end" : ""}" style="left:${tk.p.toFixed(2)}%">${esc(tk.label)}</span>
            `).join("")}
          </div>
          <div class="tl-gridlines">
            ${ticks.map(tk => `<span class="tl-gridline" style="left:${tk.p.toFixed(2)}%"></span>`).join("")}
          </div>
          ${season ? `<div class="tl-group-lbl">${esc(t("Season"))}</div>${renderRow(season, "season")}` : ""}
          ${bSorted.length ? `<div class="tl-group-lbl">${esc(t("Banners"))}</div>${bSorted.map(b => renderRow(b, "banner")).join("")}` : ""}
          ${eSorted.length ? `<div class="tl-group-lbl">${esc(t("Events"))}</div>${eSorted.map(e => renderRow(e, "event")).join("")}` : ""}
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
    const kindLbl = b.kind === "clothing" ? t("Clothing") : t("Furniture");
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
            <span>${esc(t("Full set"))}: <b>${esc(fullLbl)}</b></span>
            <span>${esc(t("Until {d}").replace("{d}", fmtShortDate(b.end)))}</span>
          </div>
          ${total ? `
            <div class="banner-prog-wrap">
              <div class="banner-prog-top">
                <span>${esc(t("Collected"))}</span>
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
                ${esc(isExpanded ? t("Collapse") : t("+{n} more").replace("{n}", String(hiddenCnt)))}
              </button>
            ` : ""}
          ` : ""}
          <div class="banner-foot">
            <button type="button" class="banner-foot-btn" data-open-gacha="${esc(b.kind)}">${esc(t("Open catalog →"))}</button>
            <a class="banner-foot-link" href="${esc(postUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("Official post ↗"))}</a>
          </div>
        </div>
      </article>
    `;
  }).join("");

  return `
    <section class="card home-hub-sec" id="homeBannersSec">
      ${renderHomeSectionHead(t("Active Banners"), t("Click any item to view details and mark it collected"), `
        <div class="home-pills" role="tablist" aria-label="Banner filter">
          ${renderHomePill("data-bn-filter", "all", t("All"), allB.length, homeBannerFilter === "all")}
          ${renderHomePill("data-bn-filter", "clothing", t("Clothing"), clothCnt, homeBannerFilter === "clothing")}
          ${renderHomePill("data-bn-filter", "furniture", t("Furniture"), furnCnt, homeBannerFilter === "furniture")}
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
                  <span>${esc(ev.end ? t("Until {d}").replace("{d}", fmtShortDate(ev.end)) : t("Ongoing"))}</span>
                  <a class="ev-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(t("Official post ↗"))}</a>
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
      ${renderHomeSectionHead(t("Events & Official News"), "", `
        <div class="home-pills" role="tablist" aria-label="Events tabs">
          ${renderHomePill("data-ev-tab", "limited", t("Limited"), lim.length, homeEventsTab === "limited")}
          ${renderHomePill("data-ev-tab", "permanent", t("Permanent"), perm.length, homeEventsTab === "permanent")}
          ${renderHomePill("data-ev-tab", "news", t("News"), news.length, homeEventsTab === "news")}
        </div>
      `)}
      ${bodyHtml}
      <div class="home-ext-links">
        ${hub.hoyolab ? `<a class="home-ext-btn" href="${esc(hub.hoyolab)}" target="_blank" rel="noopener noreferrer">${esc(t("HoYoLAB Petit Planet ↗"))}</a>` : ""}
        <a class="home-ext-btn" href="${esc(pickText(hub.siteRu, hub.siteEn))}" target="_blank" rel="noopener noreferrer">${esc(t("Official news ↗"))}</a>
      </div>
    </section>
  `;
}
