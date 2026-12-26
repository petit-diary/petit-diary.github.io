/* ----------------------------------------------------------
   Theme & Dynamic Sky
---------------------------------------------------------- */
const VALID_THEMES = ["dark", "light", "dynamic"];
const VALID_PHASES = ["dawn", "morning", "day", "sunset", "night"];
let theme = VALID_THEMES.includes(localStorage.getItem("ppt_theme")) ? localStorage.getItem("ppt_theme") : "dynamic";
let dynPreview = VALID_PHASES.includes(localStorage.getItem("ppt_dyn_preview")) ? localStorage.getItem("ppt_dyn_preview") : "";

const SKY_STOP_POS = { 0: 0, 1: 20, 2: 40, 3: 60, 4: 80, 5: 100 };
const LEGACY_PHASE_POS = { night: 20, sunset: 40, day: 60, morning: 80, dawn: 88 };
function loadInitialSkyState() {
  const mode = localStorage.getItem("ppt_sky_mode");
  const rawPos = parseFloat(localStorage.getItem("ppt_sky_pos"));
  if (mode === "auto") return { auto: true, pos: isFinite(rawPos) ? Math.max(0, Math.min(100, rawPos)) : 20 };
  if (mode === "manual" && isFinite(rawPos)) return { auto: false, pos: Math.max(0, Math.min(100, rawPos)) };
  if (theme === "dark") return { auto: false, pos: 0 };
  if (theme === "light") return { auto: false, pos: 100 };
  if (dynPreview && LEGACY_PHASE_POS[dynPreview] !== undefined) return { auto: false, pos: LEGACY_PHASE_POS[dynPreview] };
  return { auto: true, pos: 20 };
}
const _initSky = loadInitialSkyState();
let skyAuto = _initSky.auto;
let skyPos = _initSky.pos;
let _draggingSky = false;

function persistSkyState() {
  try {
    localStorage.setItem("ppt_sky_mode", skyAuto ? "auto" : "manual");
    localStorage.setItem("ppt_sky_pos", String(Math.round(skyPos * 10) / 10));
    if (skyAuto) {
      theme = "dynamic";
      dynPreview = "";
      localStorage.setItem("ppt_theme", "dynamic");
      localStorage.removeItem("ppt_dyn_preview");
    } else if (skyPos <= 2) {
      theme = "dark";
      dynPreview = "";
      localStorage.setItem("ppt_theme", "dark");
      localStorage.removeItem("ppt_dyn_preview");
    } else if (skyPos >= 98) {
      theme = "light";
      dynPreview = "";
      localStorage.setItem("ppt_theme", "light");
      localStorage.removeItem("ppt_dyn_preview");
    } else {
      theme = "dynamic";
      dynPreview = skyPos < 30 ? "night" : skyPos < 50 ? "sunset" : skyPos < 70 ? "day" : "morning";
      localStorage.setItem("ppt_theme", "dynamic");
      localStorage.setItem("ppt_dyn_preview", dynPreview);
    }
  } catch {}
}

function getAutoSkyPos(now) {
  const mins = now.getHours() * 60 + now.getMinutes();
  // 0..300 (00:00..05:00): night (20)
  if (mins < 300) return 20;
  // 300..480 (05:00..08:00): night -> dawn/morning (20 -> 84)
  if (mins < 480) return lerp(20, 84, (mins - 300) / 180);
  // 480..720 (08:00..12:00): morning -> day (84 -> 62)
  if (mins < 720) return lerp(84, 62, (mins - 480) / 240);
  // 720..1020 (12:00..17:00): day (62 -> 56)
  if (mins < 1020) return lerp(62, 56, (mins - 720) / 300);
  // 1020..1260 (17:00..21:00): sunset -> evening (56 -> 34)
  if (mins < 1260) return lerp(56, 34, (mins - 1020) / 240);
  // 1260..1440 (21:00..24:00): evening -> night (34 -> 20)
  return lerp(34, 20, (mins - 1260) / 180);
}

function lerp(a, b, t) { return a + (b - a) * t; }

function parseColor(value) {
  if (Array.isArray(value)) return value;
  if (value[0] === "#") {
    const hex = value.slice(1);
    if (hex.length === 3) {
      return [parseInt(hex[0], 16) * 17, parseInt(hex[1], 16) * 17, parseInt(hex[2], 16) * 17, 1];
    }
    const n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const parts = value.match(/[\d.]+/g).map(Number);
  return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
}

function mixValue(a, b, t) {
  if (typeof a === "number" || typeof b === "number") return lerp(a, b, t);
  const ca = parseColor(a);
  const cb = parseColor(b);
  return ca.map((v, i) => lerp(v, cb[i], t));
}

function rgbStr(c) { return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`; }
function rgbaStr(c) { return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${(c[3] ?? 1).toFixed(3)})`; }
function withAlpha(c, a) { return [c[0], c[1], c[2], a]; }
function hexStr(c) {
  return "#" + [c[0], c[1], c[2]].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

function sampleKeyframes(frames, p) {
  if (p <= frames[0].p) return [frames[0], frames[0], 0];
  const last = frames[frames.length - 1];
  if (p >= last.p) return [last, last, 0];
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i], b = frames[i + 1];
    if (p >= a.p && p <= b.p) {
      const span = b.p - a.p || 1;
      return [a, b, (p - a.p) / span];
    }
  }
  return [last, last, 0];
}

function interpFrame(frames, p) {
  const [a, b, t] = sampleKeyframes(frames, p);
  const out = {};
  for (const key of Object.keys(a)) {
    if (key !== "p") out[key] = mixValue(a[key], b[key], t);
  }
  return out;
}

function setCssVars(el, vars) {
  if (!el) return;
  for (const [name, value] of Object.entries(vars)) el.style.setProperty(name, value);
}

const SKY_KEYFRAMES = [
  { p: 0,   top: "#0d1c20",    mid: "#142c30",    bot: "#1e3a3e",    glow: "rgba(86,204,230,0.16)",  cloud: "rgba(148,208,202,0.07)", h1: "#142c30",   h2: "#0c1c20",   part: "#a8f0e4", sunC: "#fff6d6", sunM: "#ffce8a", sunE: "#e88060",  stars: 0.42, aurora: 0.25, meteors: 0.0, sunOp: 0,    moonOp: 0.25, clouds: 0.34, hills: 0.48, parts: 0.38, pat: 0.10, celX: 78, celY: 24, moonX: 78, moonY: 24, sunSz: 72 },
  { p: 20,  top: "#08141a",     mid: "#0e222a",    bot: "#163036",    glow: "rgba(72,216,196,0.22)",  cloud: "rgba(128,188,196,0.10)", h1: "#10262c",   h2: "#0a181c",   part: "#90e8ff", sunC: "#ffeed6", sunM: "#ffb476", sunE: "#e8705c",  stars: 1.0,  aurora: 1.0,  meteors: 1.0, sunOp: 0,    moonOp: 1.0,  clouds: 0.72, hills: 0.90, parts: 0.95, pat: 0.07, celX: 50, celY: 16, moonX: 50, moonY: 16, sunSz: 72 },
  { p: 30,  top: "#121e2a",    mid: "#282e3e",    bot: "#563e48",    glow: "rgba(204,132,114,0.34)", cloud: "rgba(176,144,154,0.22)", h1: "#202632",   h2: "#121620",   part: "#ffdca4", sunC: "#ffeed6", sunM: "#ffb476", sunE: "#e8705c",  stars: 0.70, aurora: 0.50, meteors: 0.22,sunOp: 0.45, moonOp: 0.32, clouds: 0.86, hills: 0.92, parts: 0.88, pat: 0.07, celX: 82, celY: 44, moonX: 24, moonY: 32, sunSz: 84 },
  { p: 40,  top: "#2c283e",    mid: "#62424e",    bot: "#c06c58",  glow: "rgba(242,148,96,0.48)",  cloud: "rgba(232,158,144,0.38)", h1: "#3a2c3c",   h2: "#221a28",   part: "#ffd694", sunC: "#fff0da", sunM: "#ffbe80", sunE: "#e8745c",  stars: 0.36, aurora: 0.16, meteors: 0.0, sunOp: 0.95, moonOp: 0.0,  clouds: 0.95, hills: 0.92, parts: 0.82, pat: 0.09, celX: 74, celY: 36, moonX: 16, moonY: 40, sunSz: 90 },
  { p: 47,  top: "#58526a",   mid: "#987680", bot: "#e4a286", glow: "rgba(255,194,148,0.52)", cloud: "rgba(246,210,200,0.62)", h1: "#685868", h2: "#483e4e",   part: "#ffe4b0", sunC: "#fff6e2", sunM: "#ffd4a2", sunE: "#f09474", stars: 0.14, aurora: 0.04, meteors: 0.0, sunOp: 1.0,  moonOp: 0.0,  clouds: 0.98, hills: 0.90, parts: 0.78, pat: 0.09, celX: 66, celY: 30, moonX: 16, moonY: 40, sunSz: 84 },
  { p: 53,  top: "#86a4b2", mid: "#c8c0c2", bot: "#f4d6be", glow: "rgba(255,230,188,0.56)", cloud: "rgba(255,244,236,0.80)", h1: "#94a6a2",h2: "#768886",part: "#fff0c2", sunC: "#fffcf2", sunM: "#ffecc4", sunE: "#f4c298", stars: 0.03, aurora: 0.0,  meteors: 0.0, sunOp: 1.0,  moonOp: 0.0,  clouds: 1.0,  hills: 0.88, parts: 0.75, pat: 0.10, celX: 60, celY: 22, moonX: 16, moonY: 40, sunSz: 76 },
  { p: 60,  top: "#b0d8d4", mid: "#e0eee8", bot: "#f4f0e4", glow: "rgba(255,248,214,0.58)", cloud: "rgba(255,255,252,0.88)", h1: "#a8d0ba",h2: "#8ab6a0",part: "#fff8d4", sunC: "#ffffff", sunM: "#fff8dc", sunE: "#fce29e", stars: 0.0,  aurora: 0.0,  meteors: 0.0, sunOp: 1.0,  moonOp: 0.0,  clouds: 1.0,  hills: 0.88, parts: 0.72, pat: 0.11, celX: 52, celY: 16, moonX: 16, moonY: 40, sunSz: 70 },
  { p: 80,  top: "#c4e4dc", mid: "#e8f2ea", bot: "#f4efe2", glow: "rgba(255,244,202,0.55)", cloud: "rgba(255,255,252,0.84)", h1: "#b6d8c4",h2: "#98c0ac",part: "#fceeb8", sunC: "#ffffff", sunM: "#fff4ce", sunE: "#fcda90", stars: 0.0,  aurora: 0.0,  meteors: 0.0, sunOp: 0.90, moonOp: 0.0,  clouds: 0.90, hills: 0.76, parts: 0.62, pat: 0.13, celX: 28, celY: 26, moonX: 16, moonY: 40, sunSz: 74 },
  { p: 100, top: "#f3efe6", mid: "#f1ece2", bot: "#ece6da", glow: "rgba(255,244,218,0.30)", cloud: "rgba(255,253,249,0.40)", h1: "#d8d6c8",h2: "#cac8ba",part: "#e8dab0", sunC: "#ffffff", sunM: "#fff6d8", sunE: "#f8e2ac", stars: 0.0,  aurora: 0.0,  meteors: 0.0, sunOp: 0.0,  moonOp: 0.0,  clouds: 0.22, hills: 0.25, parts: 0.20, pat: 0.18, celX: 50, celY: 16, moonX: 16, moonY: 40, sunSz: 68 }
];

const UI_FRAMES = [
  { p: 0,   bg: "#0f1f22",    surf: "rgba(20,39,43,0.88)",    raised: "rgba(28,53,58,0.92)",    deep: "rgba(13,27,30,0.86)",    top: "rgba(14,29,32,0.86)",    acc: "#52d6a4", line: "#b0e2d2", lineA: [0.14,0.26,0.12] },
  { p: 20,  bg: "#0a181e",    surf: "rgba(14,32,38,0.84)",    raised: "rgba(22,46,54,0.90)",    deep: "rgba(8,20,25,0.84)",     top: "rgba(10,25,31,0.84)",    acc: "#4cd4bc", line: "#a8e0dc", lineA: [0.14,0.25,0.11] },
  { p: 35,  bg: "#1a1e2a",    surf: "rgba(34,38,52,0.84)",    raised: "rgba(46,50,66,0.90)",    deep: "rgba(20,24,34,0.82)",    top: "rgba(24,28,40,0.82)",    acc: "#ec9668",line: "#f2e0da", lineA: [0.13,0.24,0.12] },
  { p: 44,  bg: "#3a3040",    surf: "rgba(66,54,72,0.85)",    raised: "rgba(82,66,86,0.90)",    deep: "rgba(48,38,54,0.82)",    top: "rgba(58,48,64,0.82)",    acc: "#ee9e6c",line: "#f8e2dc", lineA: [0.15,0.26,0.13] },
  { p: 48,  bg: "#645666",  surf: "rgba(110,94,110,0.86)",  raised: "rgba(126,108,124,0.90)", deep: "rgba(86,72,88,0.82)",    top: "rgba(100,86,102,0.84)",  acc: "#e68864",line: "#ffeee6", lineA: [0.18,0.30,0.14] },
  { p: 52,  bg: "#b8aeae", surf: "rgba(194,184,182,0.88)", raised: "rgba(206,196,192,0.92)", deep: "rgba(170,160,160,0.80)", top: "rgba(190,180,178,0.86)", acc: "#c46050",  line: "#423632", lineA: [0.14,0.24,0.12] },
  { p: 56,  bg: "#e0dcd4", surf: "rgba(234,230,222,0.90)", raised: "rgba(226,222,212,0.93)", deep: "rgba(214,208,198,0.78)", top: "rgba(236,232,224,0.86)", acc: "#18664c", line: "#2e443a", lineA: [0.12,0.22,0.10] },
  { p: 62,  bg: "#e8eee8", surf: "rgba(255,253,249,0.92)", raised: "rgba(244,239,230,0.94)", deep: "rgba(230,226,216,0.78)", top: "rgba(252,249,243,0.88)", acc: "#248b63",  line: "#2e443a", lineA: [0.12,0.22,0.10] },
  { p: 80,  bg: "#ecf0e8", surf: "rgba(255,253,249,0.93)", raised: "rgba(244,240,230,0.95)", deep: "rgba(232,226,214,0.79)", top: "rgba(252,249,243,0.88)", acc: "#228860",  line: "#2e443a", lineA: [0.12,0.22,0.10] },
  { p: 100, bg: "#f3efe6", surf: "rgba(255,253,249,0.95)", raised: "rgba(244,239,230,0.96)", deep: "rgba(232,226,214,0.82)", top: "rgba(252,249,243,0.92)", acc: "#248b63",  line: "#2e443a", lineA: [0.12,0.22,0.10] }
];

// The surface palettes never blend across the 50% tone switch: crossfading them
// through mid-gray made captions and accent labels unreadable around twilight.
const TWILIGHT_DARK_FRAMES = [
  { p: 35, surf: "rgba(34,38,52,0.84)",   raised: "rgba(46,50,66,0.90)",   deep: "rgba(20,24,34,0.82)",   top: "rgba(24,28,40,0.82)",   acc: "#ec9668", line: "#f2e0da", lineA: [0.13,0.24,0.12], ink: "#f4ede8", sec: "#c4b3bc", mut: "#978796", warn: "#f2b66d", danger: "#f0656a", onAcc: "#26160e" },
  { p: 44, surf: "rgba(62,50,74,0.88)",   raised: "rgba(78,62,90,0.92)",   deep: "rgba(45,36,54,0.84)",   top: "rgba(55,44,65,0.86)",   acc: "#ffc28c", line: "#ffecf0", lineA: [0.18,0.30,0.15], ink: "#f7f1ee", sec: "#e8dae3", mut: "#d9cad6", warn: "#ffd9a3", danger: "#ffb3b6", onAcc: "#26160e" },
  { p: 45, surf: "rgba(66,53,78,0.88)",   raised: "rgba(80,64,92,0.92)",   deep: "rgba(47,37,56,0.85)",   top: "rgba(57,45,67,0.86)",   acc: "#ffc490", line: "#ffeef2", lineA: [0.18,0.30,0.15], ink: "#f7f1ee", sec: "#e8dae3", mut: "#d9cad6", warn: "#ffd9a3", danger: "#ffb3b6", onAcc: "#26160e" },
  { p: 50, surf: "rgba(70,56,82,0.90)",   raised: "rgba(84,68,96,0.93)",   deep: "rgba(50,40,60,0.86)",   top: "rgba(60,48,70,0.88)",   acc: "#ffca98", line: "#ffeef2", lineA: [0.20,0.34,0.16], ink: "#f7f1ee", sec: "#e8dae3", mut: "#d9cad6", warn: "#ffd9a3", danger: "#ffb3b6", onAcc: "#26160e" }
];
const TWILIGHT_LIGHT_FRAMES = [
  { p: 50, surf: "rgba(255,250,247,0.88)", raised: "rgba(255,252,249,0.94)", deep: "rgba(241,235,232,0.90)", top: "rgba(252,247,244,0.90)", acc: "#8f3824", line: "#2e2328", lineA: [0.16,0.28,0.12], ink: "#161b20", sec: "#303b42", mut: "#3f4a51", warn: "#754000", danger: "#9f1c22", onAcc: "#fffaf7" },
  { p: 52, surf: "rgba(255,251,247,0.88)", raised: "rgba(252,245,238,0.94)", deep: "rgba(241,233,225,0.90)", top: "rgba(250,242,234,0.90)", acc: "#8a3824", line: "#2e2328", lineA: [0.16,0.28,0.12], ink: "#141a1f", sec: "#2c383f", mut: "#3a454c", warn: "#704002", danger: "#9b1c22", onAcc: "#fffaf7" },
  { p: 54, surf: "rgba(250,244,236,0.90)", raised: "rgba(248,240,230,0.94)", deep: "rgba(238,230,220,0.90)", top: "rgba(246,238,229,0.90)", acc: "#18664c", line: "#322a22", lineA: [0.16,0.28,0.12], ink: "#141a1f", sec: "#2c383f", mut: "#3a454c", warn: "#704002", danger: "#9b1c22", onAcc: "#fffaf7" },
  { p: 56, surf: "rgba(234,230,222,0.90)", raised: "rgba(226,222,212,0.93)", deep: "rgba(214,208,198,0.78)", top: "rgba(236,232,224,0.86)", acc: "#18664c", line: "#2e443a", lineA: [0.12,0.22,0.10], ink: "#141a1f", sec: "#2c383f", mut: "#3a454c", warn: "#704002", danger: "#9b1c22", onAcc: "#fffaf7" },
  { p: 62, surf: "rgba(255,253,249,0.92)", raised: "rgba(244,239,230,0.94)", deep: "rgba(230,226,216,0.78)", top: "rgba(252,249,243,0.88)", acc: "#248b63", line: "#2e443a", lineA: [0.12,0.22,0.10], ink: "#171c22", sec: "#4b5562", mut: "#6c7684", warn: "#a16207", danger: "#dc2626", onAcc: "#fffaf7" }
];
const TWILIGHT_INK_PROPS = ["--ink", "--ink-secondary", "--ink-muted", "--warn-ink", "--danger", "--on-accent"];

function getPhaseAtPos(p) {
  if (p < 30) return "night";
  if (p < 50) return "sunset";
  if (p < 70) return "day";
  if (p < 90) return "morning";
  return "day";
}

function getTwilightPalette(p, tone) {
  if (tone === "dark" && p >= 35) return interpFrame(TWILIGHT_DARK_FRAMES, p);
  if (tone === "light" && p < 62) return interpFrame(TWILIGHT_LIGHT_FRAMES, p);
  return null;
}

function applySkyAtPos(pos) {
  const p = Math.max(0, Math.min(100, Number(pos) || 0));
  const sky = interpFrame(SKY_KEYFRAMES, p);
  const root = document.documentElement;
  const scene = document.getElementById("skyScene");
  const tone = p < 50 ? "dark" : "light";
  const phase = getPhaseAtPos(p);
  root.dataset.theme = "dynamic";
  root.dataset.tone = tone;
  root.dataset.phase = phase;

  setCssVars(root, {
    "--sky-top": rgbStr(sky.top),
    "--sky-mid": rgbStr(sky.mid),
    "--sky-bot": rgbStr(sky.bot),
    "--sky-glow": rgbaStr(sky.glow),
    "--cloud-fill": rgbaStr(sky.cloud),
    "--hill-1": rgbStr(sky.h1),
    "--hill-2": rgbStr(sky.h2),
    "--particle-color": rgbStr(sky.part)
  });

  const baseUi = interpFrame(UI_FRAMES, p);
  const twilightUi = getTwilightPalette(p, tone);
  const ui = twilightUi || baseUi;
  const accent = ui.acc;
  setCssVars(root, {
    "--bg": rgbStr(baseUi.bg),
    "--surface": rgbaStr(ui.surf),
    "--surface-raised": rgbaStr(ui.raised),
    "--surface-deep": rgbaStr(ui.deep),
    "--topbar-bg": rgbaStr(ui.top),
    "--border": rgbaStr(withAlpha(ui.line, ui.lineA[0])),
    "--border-strong": rgbaStr(withAlpha(ui.line, ui.lineA[1])),
    "--track": rgbaStr(withAlpha(ui.line, ui.lineA[2])),
    "--accent": rgbStr(accent),
    "--accent-soft": rgbaStr(withAlpha(accent, tone === "dark" ? 0.14 : 0.11)),
    "--accent-border": rgbaStr(withAlpha(accent, tone === "dark" ? 0.34 : 0.28))
  });
  if (twilightUi) {
    setCssVars(root, {
      "--ink": rgbStr(ui.ink),
      "--ink-secondary": rgbStr(ui.sec),
      "--ink-muted": rgbStr(ui.mut),
      "--warn-ink": rgbStr(ui.warn),
      "--danger": rgbStr(ui.danger),
      "--on-accent": rgbStr(ui.onAcc)
    });
  } else {
    TWILIGHT_INK_PROPS.forEach(prop => root.style.removeProperty(prop));
  }

  if (scene) {
    setCssVars(scene, {
      "--cel-x": `${sky.celX.toFixed(2)}%`,
      "--cel-y": `${sky.celY.toFixed(2)}%`,
      "--moon-x": `${sky.moonX.toFixed(2)}%`,
      "--moon-y": `${sky.moonY.toFixed(2)}%`,
      "--stars-op": sky.stars.toFixed(3),
      "--aurora-op": sky.aurora.toFixed(3),
      "--meteors-op": sky.meteors.toFixed(3),
      "--sun-op": sky.sunOp.toFixed(3),
      "--moon-op": sky.moonOp.toFixed(3),
      "--clouds-op": sky.clouds.toFixed(3),
      "--hills-op": sky.hills.toFixed(3),
      "--particles-op": sky.parts.toFixed(3),
      "--pattern-op": sky.pat.toFixed(3),
      "--sun-size": `${sky.sunSz.toFixed(1)}px`,
      "--sun-bg": `radial-gradient(circle,${rgbStr(sky.sunC)} 0%,${rgbStr(sky.sunM)} 50%,${rgbStr(sky.sunE)} 100%)`,
      "--sun-glow": rgbaStr(withAlpha(sky.sunE, 0.54))
    });
  }

  const metaTc = document.getElementById("metaThemeColor");
  if (metaTc) metaTc.content = hexStr(sky.top);

  return { phase, tone, pos: p };
}

function getSkyLabelAtPos(pos) {
  if (pos <= 8) return t("Dark theme");
  if (pos < 30) return t("Night");
  if (pos < 50) return t("Evening");
  if (pos < 70) return t("Day");
  if (pos < 92) return t("Morning");
  return t("Light theme");
}

function getSkySimulatedTime(pos) {
  const p = Math.max(0, Math.min(100, pos));
  // Map 20->00:00, 40->19:15, 60->14:00, 80->09:30
  if (skyAuto || p <= 4 || p >= 96) {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
  let mins;
  if (p <= 20) mins = lerp(1380, 1440, (p - 4) / 16) % 1440;
  else if (p <= 40) mins = lerp(1410, 1155, (p - 20) / 20);
  else if (p <= 60) mins = lerp(1155, 840, (p - 40) / 20);
  else if (p <= 80) mins = lerp(840, 570, (p - 60) / 20);
  else mins = lerp(570, 420, (p - 80) / 16);
  mins = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

function getActiveStopIndex(pos) {
  const stops = [0, 20, 40, 60, 80, 100];
  let best = 0;
  let bestDist = 999;
  for (let i = 0; i < stops.length; i++) {
    const d = Math.abs(pos - stops[i]);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return bestDist <= 7 ? best : -1;
}

function initSkyScene() {
  const starsEl = document.getElementById("skyStars");
  const partEl = document.getElementById("skyParticles");
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  if (starsEl && !starsEl.childElementCount) {
    const tints = [
      ["#fff8e7", "rgba(255,248,231,0.5)"],
      ["#dceeff", "rgba(220,238,255,0.5)"],
      ["#dffaf2", "rgba(223,250,242,0.48)"],
      ["#ffe8cc", "rgba(255,232,204,0.48)"]
    ];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 76; i++) {
      const s = document.createElement("span");
      s.className = "sky-star";
      const size = (0.9 + rand() * 1.6).toFixed(1);
      const [col, glow] = tints[Math.floor(rand() * tints.length)];
      s.style.cssText = `left:${(rand() * 100).toFixed(2)}%;top:${(rand() * 94).toFixed(2)}%;width:${size}px;height:${size}px;--col:${col};--glow:${glow};--op:${(0.38 + rand() * 0.57).toFixed(2)};--dur:${(2.8 + rand() * 5.4).toFixed(1)}s;--del:${(-rand() * 8).toFixed(1)}s`;
      frag.appendChild(s);
    }
    starsEl.appendChild(frag);
  }
  if (partEl && !partEl.childElementCount) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 14; i++) {
      const p = document.createElement("span");
      p.className = "sky-particle";
      const size = (2.5 + rand() * 3).toFixed(1);
      const dx = (-24 + rand() * 48).toFixed(0);
      p.style.cssText = `left:${(6 + rand() * 88).toFixed(2)}%;top:${(32 + rand() * 62).toFixed(2)}%;width:${size}px;height:${size}px;--dx:${dx}px;--op:${(0.35 + rand() * 0.45).toFixed(2)};--dur:${(7 + rand() * 7).toFixed(1)}s;--del:${(-rand() * 12).toFixed(1)}s`;
      frag.appendChild(p);
    }
    partEl.appendChild(frag);
  }
}

function applySliderStop(stopIdx) {
  const pos = SKY_STOP_POS[Number(stopIdx)];
  skyAuto = false;
  skyPos = pos !== undefined ? pos : 20;
  persistSkyState();
  applyTheme();
  tickServerTimer();
}

function updateSkyWidgetUi() {
  const el = document.getElementById("skyWidget");
  if (!el) return;
  const card = el.querySelector(".bright-card");
  if (card) card.classList.toggle("is-dynamic", true);
  const lbl = el.querySelector(".bright-label");
  if (lbl) {
    const txt = (skyPos > 6 && skyPos < 94)
      ? `${getSkyLabelAtPos(skyPos)} · ${getSkySimulatedTime(skyPos)}`
      : getSkyLabelAtPos(skyPos);
    lbl.textContent = txt;
  }
  const autoBtn = document.getElementById("themeAutoBtn");
  if (autoBtn) autoBtn.classList.toggle("active", skyAuto);
  const rangeEl = document.getElementById("themeBrightness");
  if (rangeEl && !_draggingSky) rangeEl.value = String(skyPos);
  const activeIdx = getActiveStopIndex(skyPos);
  el.querySelectorAll("[data-theme-stop]").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.themeStop) === activeIdx);
  });
}

function renderSkyWidget() {
  const el = document.getElementById("skyWidget");
  if (!el) return;
  el.classList.remove("hidden");
  if (el.dataset.builtLang === language && el.querySelector("#themeBrightness")) {
    updateSkyWidgetUi();
    return;
  }
  el.dataset.builtLang = language;
  const ticks = [
    [0, t("Dark"), t("Dark theme")],
    [1, t("Night"), t("Night")],
    [2, t("Eve"), t("Evening")],
    [3, t("Day"), t("Day")],
    [4, t("Morn"), t("Morning")],
    [5, t("Light"), t("Light theme")]
  ];
  el.innerHTML = `
    <div class="bright-card is-dynamic">
      <div class="bright-head">
        <span class="bright-label"></span>
        <button type="button" class="bright-auto-btn" id="themeAutoBtn">${esc(t("Auto"))}</button>
      </div>
      <div class="bright-slider-row">
        <button type="button" class="bright-icon-btn" id="themeMinBtn" title="${esc(t("Dark theme"))}" aria-label="${esc(t("Dark theme"))}">${ICONS.moon}</button>
        <input type="range" id="themeBrightness" class="bright-range" min="0" max="100" step="0.2" value="${skyPos}" aria-label="${esc(t("Dynamic theme"))}">
        <button type="button" class="bright-icon-btn" id="themeMaxBtn" title="${esc(t("Light theme"))}" aria-label="${esc(t("Light theme"))}">${ICONS.sun}</button>
      </div>
      <div class="bright-ticks">
        ${ticks.map(([v, lbl, full]) => `<button type="button" class="bright-tick" data-theme-stop="${v}" title="${esc(full)}">${esc(lbl)}</button>`).join("")}
      </div>
    </div>
  `;
  const rangeEl = document.getElementById("themeBrightness");
  const startDrag = () => {
    _draggingSky = true;
    document.documentElement.classList.add("is-dragging-sky");
  };
  const endDrag = () => {
    if (!_draggingSky) return;
    _draggingSky = false;
    document.documentElement.classList.remove("is-dragging-sky");
    persistSkyState();
    tickServerTimer();
  };
  if (rangeEl) {
    rangeEl.addEventListener("pointerdown", startDrag);
    rangeEl.addEventListener("touchstart", startDrag, { passive: true });
    rangeEl.addEventListener("input", e => {
      skyAuto = false;
      skyPos = Math.max(0, Math.min(100, Number(e.target.value) || 0));
      applySkyAtPos(skyPos);
      updateSkyWidgetUi();
    });
    rangeEl.addEventListener("change", endDrag);
    rangeEl.addEventListener("pointerup", endDrag);
    rangeEl.addEventListener("pointercancel", endDrag);
    window.addEventListener("pointerup", endDrag);
  }
  const autoBtn = document.getElementById("themeAutoBtn");
  if (autoBtn) autoBtn.onclick = () => {
    skyAuto = true;
    skyPos = getAutoSkyPos(new Date());
    persistSkyState();
    applyTheme();
    tickServerTimer();
  };
  const minBtn = document.getElementById("themeMinBtn");
  if (minBtn) minBtn.onclick = () => applySliderStop(0);
  const maxBtn = document.getElementById("themeMaxBtn");
  if (maxBtn) maxBtn.onclick = () => applySliderStop(5);
  el.querySelectorAll("[data-theme-stop]").forEach(btn => {
    btn.onclick = () => applySliderStop(btn.dataset.themeStop);
  });
  updateSkyWidgetUi();
}

function applyTheme() {
  if (skyAuto) skyPos = getAutoSkyPos(new Date());
  applySkyAtPos(skyPos);
  renderSkyWidget();
}
