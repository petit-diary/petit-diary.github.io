#!/usr/bin/env node
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HUB_LINKS, CURRENT_SEASON, CODES, MANUAL_EVENTS, BANNER_OVERRIDES } from "./manual-content.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = path.join(ROOT, "data", "events.js");
const CONTENT_APP = "907f8382b1f64f32";
const CONTENT_BASE = `https://sg-public-api-static.hoyoverse.com/content_v2_user/app/${CONTENT_APP}/getContentList`;
const GACHA_BASE = "https://prod-gacha-public-os-outer.hygxbgd.com/api/v1/gacha/public/activities";
const CHANNELS = { events: 1278, announcements: 1280 };
const LANGS = { ru: "ru-ru", en: "en-us" };
const NEWS_LIMIT = 8;
const API_TIMEOUT_MS = 20000;
const BANNER_COLORS = ["#60a5fa", "#818cf8", "#34d399", "#a78bfa", "#c084fc", "#f472b6", "#f59e0b", "#22c55e", "#38bdf8", "#14b8a6"];
const TOKEN_DEFAULTS = {
  "clothing:call": ["Полотно чудес", "Curio Cloth"],
  "furniture:call": ["Чудо-блок", "Curio Block"],
  "clothing:produce": ["Звёздная пряжа", "Yarn"],
  "furniture:produce": ["Кубик", "Block"]
};

async function fetchJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "PetitDiaryUpdater/1.0" },
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchChannel(channel, lang) {
  const items = [];
  for (let page = 1; page <= 4; page++) {
    const url = new URL(CONTENT_BASE);
    for (const [key, value] of Object.entries({
      isPreview: "0",
      iChanId: String(channel),
      iPage: String(page),
      iPageSize: "50",
      sLangKey: lang
    })) url.searchParams.set(key, value);
    const payload = await fetchJson(url);
    if (payload.retcode !== 0 || !payload.data) {
      throw new Error(`Content API error for channel ${channel} (${lang}): ${payload.message || payload.retcode}`);
    }
    const list = Array.isArray(payload.data.list) ? payload.data.list : [];
    items.push(...list);
    const total = Number(payload.data.iTotal || 0);
    if (!list.length || items.length >= total) break;
  }
  return items;
}

async function fetchGacha(lang) {
  const url = new URL(GACHA_BASE);
  url.searchParams.set("region", "en");
  url.searchParams.set("lang", lang);
  const payload = await fetchJson(url);
  if (payload.code !== 0 || !Array.isArray(payload.data)) {
    throw new Error(`Gacha API error (${lang}): ${payload.message || payload.code}`);
  }
  return payload.data;
}

function parseExt(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  try {
    return JSON.parse(raw) || {};
  } catch {
    return {};
  }
}

function imageFromExt(ext) {
  for (const key of ["image", "news_image", "announcement_image", "activity_image"]) {
    const list = ext[key];
    if (!Array.isArray(list)) continue;
    const found = list.find(x => x && typeof x.url === "string" && x.url);
    if (found) return found.url;
  }
  return "";
}

export function imageFromPost(post) {
  return post ? imageFromExt(parseExt(post.sExt)) : "";
}

export function stripHtml(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function truncateText(text, maxLength = 240) {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 1).replace(/\s+\S*$/, "") + "…";
}

export function parseGachaWindow(html) {
  const text = stripHtml(html);
  const matches = [...text.matchAll(/(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2}):(\d{2})/g)];
  if (matches.length < 2) return null;
  const iso = m => `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+08:00`;
  const start = iso(matches[0]);
  const end = iso(matches[1]);
  if (!Number.isFinite(Date.parse(start)) || !Number.isFinite(Date.parse(end)) || Date.parse(end) <= Date.parse(start)) return null;
  return { start, end };
}

function normalizeContentTimestamp(raw) {
  const m = String(raw || "").match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2}:\d{2})/);
  return m ? `${m[1]}T${m[2]}+08:00` : "";
}

function isoDate(y, m, d, time) {
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T${time}+08:00`;
}

export function parseScheduleFromText(text) {
  const nbspFixed = String(text || "").replace(/\u00a0/g, " ");
  const dateRe = /\b(?:(\d{1,2})[./](\d{1,2})[./](\d{4})|(\d{4})[./-](\d{1,2})[./-](\d{1,2}))\b/g;
  const matches = [...nbspFixed.matchAll(dateRe)].map(m => ({
    start: m.index,
    end: m.index + m[0].length,
    y: Number(m[4] || m[3]),
    mo: Number(m[5] || m[2]),
    d: Number(m[6] || m[1])
  }));
  for (let i = 0; i < matches.length - 1; i++) {
    const a = matches[i];
    const b = matches[i + 1];
    const between = nbspFixed.slice(a.end, b.start).trim();
    if (!/^(?:—|–|-|~|to|до|по|until)(?:\s+(?:to|до|по|until))?$/i.test(between)) continue;
    const start = isoDate(a.y, a.mo, a.d, "00:00:00");
    const end = isoDate(b.y, b.mo, b.d, "23:59:59");
    if (!Number.isFinite(Date.parse(start)) || !Number.isFinite(Date.parse(end)) || Date.parse(end) < Date.parse(start)) continue;
    return { start, end };
  }
  return null;
}

export function deriveGachaToken(raw) {
  const content = raw && raw.contents && raw.contents[0];
  if (!content) return "";
  const transform = (content.duplicate_transform_list || []).find(item => item && typeof item.to_item_name === "string" && item.to_item_name.trim());
  if (transform) return transform.to_item_name.trim();
  for (const item of content.item_probability_list || []) {
    const m = String(item && item.item_name || "").match(/^(.+?)\s*[×xX]\s*\d[\d\s]*$/);
    if (m) return m[1].trim();
  }
  return "";
}

function detectBannerKind(ruRaw, enRaw) {
  const text = [];
  for (const raw of [ruRaw, enRaw]) {
    const content = raw && raw.contents && raw.contents[0];
    if (!content) continue;
    text.push(content.activity_name || "", content.content || "");
    for (const item of content.item_probability_list || []) text.push(item.item_name || "");
  }
  const joined = text.join(" ");
  if (/одежд|костюм|плать|наряд|рубашк|outfit|clothing|dress|shirt|top\b/i.test(joined)) return "clothing";
  if (/мебел|интерьер|furniture|chair|table|sofa|stage|bridge|fountain/i.test(joined)) return "furniture";
  return "clothing";
}

function nameStems(text) {
  const words = String(text || "").toLowerCase().replace(/ё/g, "е").match(/[a-zа-я0-9]{4,}/g) || [];
  return words.map(word => word.slice(0, Math.min(5, word.length)));
}

export function findBannerPost(name, posts) {
  const target = [...new Set(nameStems(name))];
  if (!target.length) return null;
  let best = null;
  let bestScore = 0;
  for (const post of posts || []) {
    if (!imageFromPost(post)) continue;
    const hay = new Set(nameStems(`${post.sTitle || ""} ${post.sIntro || ""}`));
    const score = target.filter(stem => hay.has(stem)).length / target.length;
    if (score > bestScore) {
      bestScore = score;
      best = post;
    }
  }
  return bestScore >= 0.6 ? best : null;
}

function officialNewsUrl(lang, id) {
  return `https://planet.hoyoverse.com/${lang === "en" ? "en-us" : "ru-ru"}/news${id ? `?detail=${id}` : ""}`;
}

export function buildBanners(gachaRu, gachaEn, postsRu, postsEn) {
  const ruById = new Map(gachaRu.map(raw => [Number(raw.activity_id), raw]));
  const enById = new Map(gachaEn.map(raw => [Number(raw.activity_id), raw]));
  const ids = [...new Set([...ruById.keys(), ...enById.keys()])];
  return ids.map((activityId, index) => {
    const ruRaw = ruById.get(activityId) || enById.get(activityId);
    const enRaw = enById.get(activityId) || ruById.get(activityId);
    const ruContent = ruRaw.contents && ruRaw.contents[0] || {};
    const enContent = enRaw.contents && enRaw.contents[0] || {};
    const ruName = ruContent.activity_name || enContent.activity_name || "";
    const enName = enContent.activity_name || ruContent.activity_name || "";
    if (!ruName) throw new Error(`Banner ${activityId} has no name`);
    const window = parseGachaWindow(ruContent.content) || parseGachaWindow(enContent.content);
    if (!window) throw new Error(`Banner ${activityId} has no parseable schedule`);

    const id = `p${activityId}`;
    const override = BANNER_OVERRIDES[id] || {};
    const probabilityType = String(ruRaw.probability_type ?? enRaw.probability_type ?? "");
    const poolType = String(ruRaw.base_pool_type ?? enRaw.base_pool_type ?? "");
    const kind = override.kind
      || (["1", "3"].includes(probabilityType) ? "clothing" : ["2", "4"].includes(probabilityType) ? "furniture" : detectBannerKind(ruRaw, enRaw));
    const mode = override.mode || (poolType === "1" ? "call" : "produce");
    const fallbackTokens = TOKEN_DEFAULTS[`${kind}:${mode}`] || ["—", "—"];
    const tokRu = override.tokRu || deriveGachaToken(ruRaw) || fallbackTokens[0];
    const tokEn = override.tokEn || deriveGachaToken(enRaw) || fallbackTokens[1];
    const postRu = override.imgRu ? null : findBannerPost(ruName, postsRu);
    const postEn = override.imgEn ? null : findBannerPost(enName, postsEn);
    const fallbackImage = "assets/icons/og-flower.png?v=2";

    const banner = {
      id,
      kind,
      ru: ruName,
      en: enName,
      mode,
      modeRu: override.modeRu || (mode === "call" ? "Призыв" : "Чудо-крафт"),
      modeEn: override.modeEn || (mode === "call" ? "Starsea Call" : "Produce"),
      start: window.start,
      end: window.end,
      currRu: override.currRu || (mode === "call" ? "Чудесный морской рожок" : "Морской рожок"),
      currEn: override.currEn || (mode === "call" ? "Curio Sea Whistle" : "Sea Whistle"),
      tokRu,
      tokEn,
      fullRu: override.fullRu || (tokRu !== "—" ? `${tokRu} ×—` : "—"),
      fullEn: override.fullEn || (tokEn !== "—" ? `${tokEn} ×—` : "—"),
      imgRu: override.imgRu || imageFromPost(postRu) || imageFromPost(postEn) || fallbackImage,
      imgEn: override.imgEn || imageFromPost(postEn) || imageFromPost(postRu) || fallbackImage,
      urlRu: override.urlRu || (postRu ? officialNewsUrl("ru", postRu.iInfoId) : officialNewsUrl("ru")),
      urlEn: override.urlEn || (postEn ? officialNewsUrl("en", postEn.iInfoId) : officialNewsUrl("en")),
      color: override.color || BANNER_COLORS[index % BANNER_COLORS.length]
    };
    if (Number.isFinite(override.fullCost)) banner.fullCost = override.fullCost;
    return banner;
  });
}

export function newsTag(title, lang) {
  const text = String(title || "").toLowerCase();
  if (lang === "ru") {
    if (/сообществ/.test(text)) return "Сообщество";
    if (/нарушител|блокиров|санкц/.test(text)) return "Объявление";
    if (/сезон|карт[аы] открытий|пропуск/.test(text)) return "Сезон";
    if (/правил|руководств/.test(text)) return "Правила";
    if (/поступлен|чудесариум|магазин/.test(text)) return "Магазин";
    if (/событи|конкурс|фестивал/.test(text)) return "Событие";
    return "Объявление";
  }
  if (/community/.test(text)) return "Community";
  if (/penalty|violation|sanction/.test(text)) return "Announcement";
  if (/season|travel pass|discovery/.test(text)) return "Season";
  if (/guideline|guide|rules/.test(text)) return "Guide";
  if (/arrival|emporium|shop/.test(text)) return "Shop";
  if (/event|contest|festival/.test(text)) return "Event";
  return "Announcement";
}

function formatNewsDate(raw) {
  const m = String(raw || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[1]}.${m[2]}.${m[3]}` : "";
}

export function buildNews(announcementsRu, announcementsEn, limit = NEWS_LIMIT) {
  const enById = new Map(announcementsEn.map(item => [Number(item.iInfoId), item]));
  const seen = new Set();
  const ruSorted = [...announcementsRu].sort((a, b) =>
    String(b.dtStartTime || b.dtCreateTime || "").localeCompare(String(a.dtStartTime || a.dtCreateTime || ""))
  );
  const news = [];
  for (const ru of ruSorted) {
    const id = Number(ru.iInfoId);
    if (seen.has(id)) continue;
    const en = enById.get(id);
    if (!en) continue;
    seen.add(id);
    const ruTitle = ru.sTitle || en.sTitle || "";
    const enTitle = en.sTitle || ru.sTitle || "";
    news.push({
      date: formatNewsDate(ru.dtStartTime || ru.dtCreateTime || en.dtStartTime || en.dtCreateTime),
      tagRu: newsTag(ruTitle, "ru"),
      tagEn: newsTag(enTitle, "en"),
      ru: ruTitle,
      en: enTitle,
      urlRu: officialNewsUrl("ru", id),
      urlEn: officialNewsUrl("en", id)
    });
    if (news.length >= limit) break;
  }
  return news;
}

function sourceIdsOf(event) {
  const ids = [];
  if (Number.isFinite(Number(event.sourceId))) ids.push(Number(event.sourceId));
  for (const value of [event.url, event.urlRu, event.urlEn]) {
    const m = String(value || "").match(/[?&]detail=(\d+)/);
    if (m) ids.push(Number(m[1]));
  }
  return ids;
}

export function buildEvents(manualEvents, officialRu, officialEn, nowMs) {
  const activeManualRaw = manualEvents
    .filter(event => event.type !== "limited" || !event.end || Date.parse(event.end) > nowMs);
  const coveredSourceIds = new Set(activeManualRaw.flatMap(sourceIdsOf));
  const activeManual = activeManualRaw.map(event => {
    const copy = { ...event };
    delete copy.sourceId;
    return copy;
  });

  const enById = new Map(officialEn.map(item => [Number(item.iInfoId), item]));
  const seen = new Set();
  const autoEvents = [];
  for (const ru of officialRu) {
    const id = Number(ru.iInfoId);
    if (seen.has(id) || coveredSourceIds.has(id)) continue;
    seen.add(id);
    const en = enById.get(id) || ru;
    const ruText = stripHtml(ru.sContent) || stripHtml(ru.sIntro);
    const enText = stripHtml(en.sContent) || stripHtml(en.sIntro);
    const schedule = parseScheduleFromText(ruText) || parseScheduleFromText(enText);
    const start = schedule && schedule.start || normalizeContentTimestamp(ru.dtStartTime || en.dtStartTime);
    const end = schedule && schedule.end || "";
    if (end && Date.parse(end) <= nowMs) continue;
    const titleRu = ru.sTitle || en.sTitle || "";
    const titleEn = en.sTitle || ru.sTitle || "";
    const fallbackImage = "assets/icons/og-flower.png?v=2";
    const event = {
      id: `official-${id}`,
      type: end ? "limited" : "permanent",
      ru: titleRu,
      en: titleEn
    };
    if (start) event.start = start;
    if (end) event.end = end;
    event.tagsRu = ["Событие"];
    event.tagsEn = ["Event"];
    event.descRu = truncateText(ruText || enText, 240);
    event.descEn = truncateText(enText || ruText, 240);
    event.imgRu = imageFromPost(ru) || imageFromPost(en) || fallbackImage;
    event.imgEn = imageFromPost(en) || imageFromPost(ru) || fallbackImage;
    event.urlRu = officialNewsUrl("ru", id);
    event.urlEn = officialNewsUrl("en", id);
    event.color = BANNER_COLORS[id % BANNER_COLORS.length];
    autoEvents.push(event);
  }
  return [...activeManual, ...autoEvents];
}

async function loadExistingOutput() {
  try {
    return await readFile(OUTPUT, "utf8");
  } catch {
    return "";
  }
}

async function main() {
  const args = process.argv.slice(2);
  const checkOnly = args.includes("--check");
  const nowArg = args.find(arg => arg.startsWith("--now="));
  const now = nowArg ? new Date(nowArg.slice("--now=".length)) : new Date();
  if (!Number.isFinite(now.getTime())) throw new Error(`Invalid --now value: ${nowArg}`);
  const nowMs = now.getTime();

  const [gachaRu, gachaEn, eventsRu, eventsEn, announcementsRu, announcementsEn] = await Promise.all([
    fetchGacha("ru"),
    fetchGacha("en"),
    fetchChannel(CHANNELS.events, LANGS.ru),
    fetchChannel(CHANNELS.events, LANGS.en),
    fetchChannel(CHANNELS.announcements, LANGS.ru),
    fetchChannel(CHANNELS.announcements, LANGS.en)
  ]);

  const postsRu = [...announcementsRu, ...eventsRu];
  const postsEn = [...announcementsEn, ...eventsEn];
  const banners = buildBanners(gachaRu, gachaEn, postsRu, postsEn)
    .filter(banner => Date.parse(banner.end) > nowMs);
  const events = buildEvents(MANUAL_EVENTS, eventsRu, eventsEn, nowMs);
  const news = buildNews(announcementsRu, announcementsEn);
  const season = CURRENT_SEASON && (!CURRENT_SEASON.end || Date.parse(CURRENT_SEASON.end) > nowMs)
    ? CURRENT_SEASON
    : null;
  const data = {
    updatedAt: now.toISOString().slice(0, 10),
    hubLinks: HUB_LINKS,
    season,
    banners,
    events,
    news,
    codes: CODES
  };
  const next = `// AUTO-GENERATED by scripts/update-events.mjs. Do not edit manually.\n// Manual data lives in scripts/manual-content.mjs.\nwindow.EVENTS_DATA = ${JSON.stringify(data, null, 2)};\n`;
  const existing = await loadExistingOutput();

  if (next === existing) {
    console.log(`[update-events] up to date: ${banners.length} banners, ${events.length} events, ${news.length} news`);
    return;
  }
  if (checkOnly) {
    console.error("[update-events] data/events.js is out of date. Run: node scripts/update-events.mjs");
    process.exitCode = 1;
    return;
  }
  const tmp = `${OUTPUT}.tmp-${process.pid}`;
  await writeFile(tmp, next, "utf8");
  await rename(tmp, OUTPUT);
  console.log(`[update-events] refreshed ${data.updatedAt}: ${banners.length} banners, ${events.length} events, ${news.length} news, ${CODES.length} codes`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => {
    console.error(`[update-events] failed: ${err && err.stack || err}`);
    process.exitCode = 1;
  });
}
