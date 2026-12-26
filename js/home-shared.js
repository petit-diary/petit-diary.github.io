// Shared home-screen state, countdowns and small render helpers.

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
  arr.sort((a, b) => (pickText(a[1], a[2]) || "").localeCompare(pickText(b[1], b[2]) || "", loc));
  return arr;
}

function getBannerProgress(poolId, kind) {
  const items = getBannerItems(poolId, kind);
  const done = items.filter(it => !!state.owned[`col-${it[0]}`]).length;
  const total = items.length;
  return { items, done, total, ratio: total ? done / total : 0 };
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
    const { done, total, ratio } = getBannerProgress(card.dataset.bannerId, card.dataset.bannerKind);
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

function countdownPillClass(rem, withPermanent) {
  if (withPermanent && rem.permanent) return "cd-pill cd-perm";
  return `cd-pill${rem.urgent ? " cd-urgent" : ""}${rem.ended ? " cd-ended" : ""}`;
}

function renderHomeSectionHead(title, sub, rightHtml) {
  return `
    <div class="home-sec-head">
      <div class="home-sec-head-left">
        <h2 class="home-sec-title">${esc(title)}</h2>
        ${sub ? `<p class="home-sec-sub">${esc(sub)}</p>` : ""}
      </div>
      ${rightHtml || ""}
    </div>
  `;
}

function renderHomePill(attr, value, label, count, active) {
  return `<button type="button" class="home-pill${active ? " active" : ""}" ${attr}="${esc(value)}">${esc(label)}<span class="cnt">${count}</span></button>`;
}

function replaceHomePart(id, html) {
  const el = document.getElementById(id);
  if (!el) return false;
  el.outerHTML = html;
  bindHomeHubEvents();
  return true;
}
