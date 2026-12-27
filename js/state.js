/* ----------------------------------------------------------
   State & Filters
---------------------------------------------------------- */
const AVATAR_PRESETS = [
  { id: "yunguo", ru: "Юньго", en: "Yunguo", img: "assets/neighbors/yunguo.webp", local: true },
  { id: "izochi", ru: "Исаки", en: "Isaki", img: "assets/neighbors/izochi.webp", local: true },
  { id: "hapeno", ru: "Харпено", en: "Harpeno", img: "assets/neighbors/hapeno.webp", local: true },
  { id: "dorje", ru: "Дорджеланг", en: "Dorjelang", img: "assets/neighbors/dorje.webp", local: true },
  { id: "rebella", ru: "Ребелла", en: "Rebella", img: "assets/neighbors/rebella.webp", local: true },
  { id: "medowlyn", ru: "Мэдоулин", en: "Medowlyn", img: "assets/neighbors/medowlyn.webp", local: true },
  { id: "tika", ru: "Тика", en: "Tika", img: "assets/neighbors/tika.webp", local: true },
  { id: "safiri", ru: "Мсафири", en: "Msafiri", img: "assets/neighbors/safiri.webp", local: true },
  { id: "manman", ru: "Манна", en: "Manna", img: "assets/neighbors/manman.webp", local: true },
  { id: "heyu", ru: "Хэюй", en: "Heyu", img: "assets/neighbors/heyu.webp", local: true },
  { id: "frostia", ru: "Фростия", en: "Frostia", img: "assets/neighbors/frostia.webp", local: true },
  { id: "nerina", ru: "Нерина", en: "Nerina", img: "assets/neighbors/nerina.webp", local: true },
  { id: "mors", ru: "Морз", en: "Mors", img: "assets/neighbors/mors.webp", local: true },
  { id: "glenn", ru: "Гленн", en: "Glenn", img: "assets/neighbors/glenn.webp", local: true },
  { id: "elsasani", ru: "Эльзасани", en: "Elsasani", img: "assets/neighbors/elsasani.webp", local: true },
  { id: "mobai", ru: "Мобай", en: "Mobai", img: "assets/neighbors/mobai.webp", local: true },
  { id: "puzzles", ru: "Мистер Паззлс ★", en: "Mr. Puzzles ★", img: "assets/mr-puzzles.png", local: true, easter: true }
];

const PUZZLES_QUOTES = {
  ru: [
    "«Тише! Не переключайте канал — даже на Petit Planet сегодня внеочередной выпуск “Злодеи: Общий сбор”!»",
    "«Пять звёзд за коллекцию! Ну ладно, пока четыре с половиной — найдите ещё пару редких гибридов для идеального финала!»",
    "«Злодеус Злей звал на общий сбор, а я заглянул сюда проверить ваши рейтинги… и, честно говоря, неплохой шоураннинг!»",
    "«Какой уютный трекер! Прямо как декорации для моего следующего телешедевра. Не забудьте настроить антенны!»"
  ],
  en: [
    "\"Quiet on set! Do not change the channel — even Petit Planet is airing a special episode of Calling All Villains!\"",
    "\"Five stars for this collection! Alright, four and a half for now — grab a few more rare hybrids for a flawless finale!\"",
    "\"They called all villains together, and I popped in to check your ratings… honestly, solid showrunning!\"",
    "\"Such a cozy tracker! Just like the set for my next television masterpiece. Keep those antennas tuned!\""
  ]
};

const DEFAULT_CLOUD_ICON_SVG = `<svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H7a4.5 4.5 0 0 1-.4-8.98A6 6 0 0 1 18.2 9.4 4.8 4.8 0 0 1 17.5 19Z"></path></svg>`;
const DEFAULT_PROFILE_ICON_SVG = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.5"></circle><path d="M5 19.5c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5"></path></svg>`;

const VALID_CARD_BGS = ["snowfall", "hoyolab"];
function loadCardPrefsFallback() {
  try {
    const raw = localStorage.getItem("ppt_card_prefs");
    return raw ? (JSON.parse(raw) || {}) : {};
  } catch { return {}; }
}
function saveCardPrefs(patch) {
  const merged = sanitizeProfile({ ...state.profile, ...patch });
  state.profile = merged;
  try {
    localStorage.setItem("ppt_card_prefs", JSON.stringify({
      cardBg: merged.cardBg,
      favNeighbor: merged.favNeighbor,
      galaxy: merged.galaxy,
      planetName: merged.planetName
    }));
  } catch {}
  save();
  updateProfileUI();
}
function sanitizeProfile(raw) {
  const p = (raw && typeof raw === "object") ? raw : {};
  const fb = loadCardPrefsFallback();
  const nick = typeof p.nick === "string" ? p.nick.trim().slice(0, 24) : "";
  const starCode = typeof p.starCode === "string" ? p.starCode.trim().slice(0, 24) : "";
  let avatar = "";
  if (typeof p.avatar === "string") {
    const av = p.avatar.trim();
    if (av.startsWith("preset:")) {
      const pid = av.slice(7);
      if (AVATAR_PRESETS.some(x => x.id === pid)) avatar = av;
    } else if (av.startsWith("data:image/") && av.length <= 50000) {
      avatar = av;
    }
  }
  const rawBg = VALID_CARD_BGS.includes(p.cardBg) ? p.cardBg : (VALID_CARD_BGS.includes(fb.cardBg) ? fb.cardBg : "snowfall");
  const rawFav = (typeof p.favNeighbor === "string") ? p.favNeighbor : (typeof fb.favNeighbor === "string" ? fb.favNeighbor : "");
  const rawGal = (p.galaxy === "taffeh" || p.galaxy === "hexia") ? p.galaxy : (fb.galaxy === "taffeh" ? "taffeh" : "hexia");
  const rawPl = (typeof p.planetName === "string" && p.planetName.trim()) ? p.planetName : (typeof fb.planetName === "string" ? fb.planetName : "");
  const cardBg = rawBg;
  const favNeighbor = rawFav.trim().slice(0, 24);
  const galaxy = rawGal;
  const planetName = rawPl.trim().slice(0, 24);
  return { nick, avatar, starCode, cardBg, favNeighbor, galaxy, planetName };
}

const DEFAULT_PHONE_ORDER = ["flowers", "plants", "creatures", "neighbors", "achievements", "cooking", "voyage", "games", "clothing", "furniture", "other", "gifts"];
function normalizePhoneOrder(rawArr) {
  const valid = new Set(DEFAULT_PHONE_ORDER);
  const out = [];
  if (Array.isArray(rawArr)) {
    for (const rawId of rawArr) {
      const id = rawId === "share" ? "voyage" : (rawId === "sources" ? "gifts" : rawId);
      if (typeof id === "string" && valid.has(id) && !out.includes(id)) out.push(id);
    }
  }
  for (const id of DEFAULT_PHONE_ORDER) {
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
function loadStoredPhoneOrder() {
  try {
    const raw = JSON.parse(localStorage.getItem("ppt_phone_order") || "null");
    if (Array.isArray(raw)) return normalizePhoneOrder(raw);
  } catch {}
  return [...DEFAULT_PHONE_ORDER];
}

function pruneBoolMap(obj) {
  const out = {};
  if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      if (v) out[k] = true;
    }
  }
  return out;
}

function pruneBoolMapInPlace(obj) {
  if (!obj || typeof obj !== "object") return;
  for (const k of Object.keys(obj)) {
    if (!obj[k]) delete obj[k];
  }
}

function loadStoredState() {
  try {
    return JSON.parse(localStorage.getItem("ppt_state") || "{}");
  } catch {
    return {};
  }
}

function normalizeState(raw) {
  const s = (raw && typeof raw === "object") ? raw : {};
  const nb = {};
  if (s.neighbors && typeof s.neighbors === "object") {
    for (const [k, v] of Object.entries(s.neighbors)) {
      const n = Math.max(0, Math.min(8, Math.round(Number(v) || 0)));
      if (n > 0) nb[k] = n;
    }
  }
  const achSt = {};
  if (s.achStages && typeof s.achStages === "object") {
    for (const [k, v] of Object.entries(s.achStages)) {
      const n = Math.max(0, Math.min(5, Math.round(Number(v) || 0)));
      if (n > 0) achSt[k] = n;
    }
  }
  const stars = {};
  if (s.stars && typeof s.stars === "object") {
    for (const [k, v] of Object.entries(s.stars)) {
      const n = Math.max(0, Math.min(3, Math.round(Number(v) || 0)));
      if (n > 0) stars[k] = n;
    }
  }
  const phoneOrder = Array.isArray(s.phoneOrder) ? normalizePhoneOrder(s.phoneOrder) : loadStoredPhoneOrder();
  const profile = sanitizeProfile(s.profile);
  const residents = (s.residents && typeof s.residents === "object") ? pruneBoolMap(s.residents) : {};
  if (!(s.residents && typeof s.residents === "object")) {
    for (const [k, v] of Object.entries(nb)) {
      if (v > 0) residents[k] = true;
    }
  }
  const favNeighbors = [];
  const favSeen = new Set();
  const rawFavs = Array.isArray(s.favNeighbors) ? s.favNeighbors : [];
  for (const id of rawFavs) {
    if (typeof id === "string" && id.trim() && !favSeen.has(id)) {
      favSeen.add(id);
      favNeighbors.push(id);
    }
  }
  const rawDaily = (s.daily && typeof s.daily === "object") ? s.daily : {};
  const dailyCustom = [];
  const dailyCustomSeen = new Set();
  if (Array.isArray(rawDaily.custom)) {
    for (const item of rawDaily.custom) {
      if (!item || typeof item !== "object") continue;
      const id = typeof item.id === "string" ? item.id.trim().slice(0, 40) : "";
      const text = typeof item.text === "string" ? item.text.trim().slice(0, 60) : "";
      if (id && text && !dailyCustomSeen.has(id) && dailyCustom.length < 20) {
        dailyCustomSeen.add(id);
        dailyCustom.push({ id, text });
      }
    }
  }
  const daily = {
    dateKey: typeof rawDaily.dateKey === "string" ? rawDaily.dateKey.trim().slice(0, 16) : "",
    checked: pruneBoolMap(rawDaily.checked),
    custom: dailyCustom,
    hidden: pruneBoolMap(rawDaily.hidden)
  };
  const giftLog = {};
  if (s.giftLog && typeof s.giftLog === "object") {
    for (const [nbId, entry] of Object.entries(s.giftLog)) {
      if (!nbId || !entry || typeof entry !== "object") continue;
      const hist = [];
      const hSeen = new Set();
      if (Array.isArray(entry.history)) {
        for (const h of entry.history) {
          if (typeof h === "string") {
            const val = h.trim().slice(0, 80);
            if (val && !hSeen.has(val) && hist.length < 6) {
              hSeen.add(val);
              hist.push(val);
            }
          }
        }
      }
      const todayDate = typeof entry.todayDate === "string" ? entry.todayDate.trim().slice(0, 16) : "";
      const todayItem = typeof entry.todayItem === "string" ? entry.todayItem.trim().slice(0, 80) : "";
      if (hist.length || todayDate || todayItem) {
        giftLog[nbId] = { history: hist, todayDate, todayItem };
      }
    }
  }
  const boards = [];
  const boardIds = new Set();
  if (Array.isArray(s.boards)) {
    for (const b of s.boards) {
      if (!b || typeof b !== "object" || boards.length >= 30) continue;
      const id = typeof b.id === "string" ? b.id.trim().slice(0, 40) : "";
      const kind = (b.kind === "clothing" || b.kind === "furniture") ? b.kind : "";
      const name = typeof b.name === "string" ? b.name.trim().slice(0, 40) : "";
      if (!id || !kind || !name || boardIds.has(id)) continue;
      boardIds.add(id);
      const items = [];
      const iSeen = new Set();
      if (Array.isArray(b.items)) {
        for (const k of b.items) {
          if (typeof k === "string") {
            const kv = k.trim().slice(0, 40);
            if (kv && !iSeen.has(kv) && items.length < 40) {
              iSeen.add(kv);
              items.push(kv);
            }
          }
        }
      }
      boards.push({ id, kind, name, items });
    }
  }
  return {
    owned: pruneBoolMap(s.owned),
    wish: pruneBoolMap(s.wish),
    donated: pruneBoolMap(s.donated),
    stars,
    diyLearned: pruneBoolMap(s.diyLearned),
    usedCodes: pruneBoolMap(s.usedCodes),
    custom: (s.custom && typeof s.custom === "object") ? s.custom : {},
    tab: typeof s.tab === "string" ? s.tab : "home",
    harvests: (s.harvests && typeof s.harvests === "object") ? s.harvests : {},
    neighbors: nb,
    residents,
    favNeighbors,
    achStages: achSt,
    phoneOrder,
    profile,
    daily,
    giftLog,
    boards
  };
}

function resolveAvatarSrc(av) {
  if (!av) return "";
  if (av.startsWith("preset:")) {
    const pid = av.slice(7);
    const p = AVATAR_PRESETS.find(x => x.id === pid);
    if (!p) return "";
    return p.local ? p.img : resolveImg(p.img);
  }
  if (av.startsWith("data:image/")) return av;
  return "";
}

let state = normalizeState(loadStoredState());
let active = "home";
let flowerQuery = "";
let flowerRegion = "";
let flowerFiltersOpen = false;
let colFiltersOpen = false;
let flowerStatus = "all";
let flowerTier = 0;
let flowerSort = "species";
let itemQuery = "";
let itemSub = "";
let colStatus = "all";
let cookTool = "";
let cookLevel = "";
let cookBuff = "";
const colSortByCat = {};
const getColSort = catId => colSortByCat[catId] || "default";
const setColSort = (catId, v) => { colSortByCat[catId] = v || "default"; };
let clothGroup = "";
let clothSlot = "";
let clothStyle = "";
let furnGroup = "";
let furnType = "";
let creaNow = false;
let creaTime = "";
let creaWeather = "";
let creaSeason = "";
let creaKind = "";
let creaRegion = "";
let creaHabitat = "";
let plantKind = "";
let plantTier = "";
let achPath = "";
let neighborQuery = "";

const CLOTH_SLOTS = [
  { id: "eyes", ru: "Глаза", en: "Eyes" },
  { id: "hair", ru: "Причёска", en: "Hairstyles" },
  { id: "makeup", ru: "Макияж", en: "Makeup" },
  { id: "head", ru: "Головные уборы", en: "Headwear" },
  { id: "top", ru: "Верх", en: "Tops" },
  { id: "bottom", ru: "Низ", en: "Bottoms" },
  { id: "onepiece", ru: "Слитная одежда", en: "One-Pieces" },
  { id: "shoes", ru: "Обувь", en: "Footwear" },
  { id: "socks", ru: "Носки", en: "Socks" },
  { id: "gloves", ru: "Перчатки", en: "Gloves" },
  { id: "handheld", ru: "В руках", en: "Handhelds" },
  { id: "back", ru: "На спину", en: "Back Accessories" },
  { id: "face", ru: "Лицо и очки", en: "Face & Glasses" },
  { id: "tool", ru: "Облики инструмента", en: "Tool Skins" }
];

const FURN_GROUPS = [
  { id: "seating", ru: "Сиденья", en: "Seating" },
  { id: "tables", ru: "Столы и шкафы", en: "Tables & Storage" },
  { id: "bedbath", ru: "Кровати и ванная", en: "Bed & Bath" },
  { id: "lighting", ru: "Освещение", en: "Lighting" },
  { id: "appliances", ru: "Техника и устройства", en: "Appliances" },
  { id: "decor", ru: "Декор", en: "Decor" },
  { id: "walls", ru: "Стены и полы", en: "Walls & Floors" },
  { id: "plants", ru: "Растения", en: "Plants" },
  { id: "outdoor", ru: "Для улицы", en: "Outdoor" },
  { id: "other", ru: "Прочее", en: "Other" }
];
let activeNeighborId = "";
let serverId = localStorage.getItem("ppt_server") || "eu";
if (!["eu", "asia", "na"].includes(serverId)) serverId = "eu";
const DEFAULT_DAY_START = 6;
const DEFAULT_DAY_END = 19;
function loadDayHour(key, fallback) {
  const raw = localStorage.getItem(key);
  if (raw === null || raw === "") return fallback;
  const n = parseInt(raw, 10);
  return Number.isInteger(n) && n >= 0 && n <= 23 ? n : fallback;
}
let dayStartHour = loadDayHour("ppt_day_start", DEFAULT_DAY_START);
let dayEndHour = loadDayHour("ppt_day_end", DEFAULT_DAY_END);
const SERVERS = {
  eu: { offset: 1, labelKey: "serverEu" },
  asia: { offset: 8, labelKey: "serverAsia" },
  na: { offset: -5, labelKey: "serverNa" }
};

const COOK_LEVELS = [
  { ru: "Простые", en: "Simple", order: 1 },
  { ru: "Фирменные", en: "Signature", order: 2 },
  { ru: "Банкетные", en: "Banquet", order: 3 },
  { ru: "Секретные", en: "Secret", order: 4 },
  { ru: "Чудесное", en: "Miracle", order: 5 }
];

let currentUser = null;
let saveTimer = null;
let applyingRemote = false;

let _uiSyncRaf = 0;
function scheduleUiSync() {
  if (_uiSyncRaf) return;
  _uiSyncRaf = requestAnimationFrame(() => {
    _uiSyncRaf = 0;
    renderStats();
    renderTabs();
  });
}

function save() {
  pruneBoolMapInPlace(state.owned);
  pruneBoolMapInPlace(state.wish);
  pruneBoolMapInPlace(state.donated);
  pruneBoolMapInPlace(state.diyLearned);
  pruneBoolMapInPlace(state.usedCodes);
  pruneBoolMapInPlace(state.residents);
  try { localStorage.setItem("ppt_state", JSON.stringify(state)); } catch {}
  scheduleUiSync();
  queueCloudSave();
}
