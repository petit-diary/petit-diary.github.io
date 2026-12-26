/* ----------------------------------------------------------
   Theme & Dynamic Sky
---------------------------------------------------------- */
const VALID_THEMES = ["dark", "light", "dynamic"];
const VALID_PHASES = ["dawn", "morning", "day", "sunset", "night"];
const PHASE_LABEL_KEYS = {
  dawn: "phaseDawn",
  morning: "phaseMorning",
  day: "phaseDaySky",
  sunset: "phaseSunset",
  night: "phaseNightSky"
};
const PHASE_PREVIEW_TIMES = {
  dawn: [6, 20],
  morning: [9, 30],
  day: [14, 0],
  sunset: [19, 15],
  night: [23, 30]
};
let theme = VALID_THEMES.includes(localStorage.getItem("ppt_theme")) ? localStorage.getItem("ppt_theme") : "dynamic";
let dynPreview = VALID_PHASES.includes(localStorage.getItem("ppt_dyn_preview")) ? localStorage.getItem("ppt_dyn_preview") : "";
let lastAppliedPhase = "";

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
function lerpArr(a, b, t) { return a.map((v, i) => lerp(v, b[i], t)); }
function rgbStr(c) { return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`; }
function rgbaStr(c) { return `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${c[3].toFixed(3)})`; }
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
    if (key !== "p") out[key] = lerpArr(a[key], b[key], t);
  }
  return out;
}

const SKY_KEYFRAMES = [
  { p: 0,   top: [13,28,32],    mid: [20,44,48],    bot: [30,58,62],    glow: [86,204,230,0.16],  cloud: [148,208,202,0.07], h1: [20,44,48],   h2: [12,28,32],   part: [168,240,228], sunC: [255,246,214], sunM: [255,206,138], sunE: [232,128,96],  stars: 0.42, aurora: 0.25, meteors: 0.0, sunOp: 0,    moonOp: 0.25, clouds: 0.34, hills: 0.48, parts: 0.38, pat: 0.16, celX: 22, celY: 22, sunSz: 72 },
  { p: 20,  top: [8,20,26],     mid: [14,34,42],    bot: [22,48,54],    glow: [72,216,196,0.22],  cloud: [128,188,196,0.10], h1: [16,38,44],   h2: [10,24,28],   part: [144,232,255], sunC: [255,238,214], sunM: [255,180,118], sunE: [232,112,92],  stars: 1.0,  aurora: 1.0,  meteors: 1.0, sunOp: 0,    moonOp: 1.0,  clouds: 0.72, hills: 0.90, parts: 0.95, pat: 0.12, celX: 50, celY: 16, sunSz: 72 },
  { p: 30,  top: [18,30,42],    mid: [40,46,62],    bot: [86,62,72],    glow: [204,132,114,0.34], cloud: [176,144,154,0.22], h1: [32,38,50],   h2: [18,22,32],   part: [255,220,164], sunC: [255,238,214], sunM: [255,180,118], sunE: [232,112,92],  stars: 0.70, aurora: 0.50, meteors: 0.22,sunOp: 0.45, moonOp: 0.32, clouds: 0.86, hills: 0.92, parts: 0.88, pat: 0.10, celX: 66, celY: 28, sunSz: 84 },
  { p: 40,  top: [44,40,62],    mid: [98,66,78],    bot: [192,108,88],  glow: [242,148,96,0.48],  cloud: [232,158,144,0.38], h1: [58,44,60],   h2: [34,26,40],   part: [255,214,148], sunC: [255,240,218], sunM: [255,190,128], sunE: [232,116,92],  stars: 0.36, aurora: 0.16, meteors: 0.0, sunOp: 0.95, moonOp: 0.0,  clouds: 0.95, hills: 0.92, parts: 0.82, pat: 0.09, celX: 74, celY: 36, sunSz: 90 },
  { p: 47,  top: [88,82,106],   mid: [152,118,128], bot: [228,162,134], glow: [255,194,148,0.52], cloud: [246,210,200,0.62], h1: [104,88,104], h2: [72,62,78],   part: [255,228,176], sunC: [255,246,226], sunM: [255,212,162], sunE: [240,148,116], stars: 0.14, aurora: 0.04, meteors: 0.0, sunOp: 1.0,  moonOp: 0.0,  clouds: 0.98, hills: 0.90, parts: 0.78, pat: 0.09, celX: 66, celY: 30, sunSz: 84 },
  { p: 53,  top: [134,164,178], mid: [200,192,194], bot: [244,214,190], glow: [255,230,188,0.56], cloud: [255,244,236,0.80], h1: [148,166,162],h2: [118,136,134],part: [255,240,194], sunC: [255,252,242], sunM: [255,236,196], sunE: [244,194,152], stars: 0.03, aurora: 0.0,  meteors: 0.0, sunOp: 1.0,  moonOp: 0.0,  clouds: 1.0,  hills: 0.88, parts: 0.75, pat: 0.10, celX: 60, celY: 22, sunSz: 76 },
  { p: 60,  top: [176,216,212], mid: [224,238,232], bot: [244,240,228], glow: [255,248,214,0.58], cloud: [255,255,252,0.88], h1: [168,208,186],h2: [138,182,160],part: [255,248,212], sunC: [255,255,255], sunM: [255,248,220], sunE: [252,226,158], stars: 0.0,  aurora: 0.0,  meteors: 0.0, sunOp: 1.0,  moonOp: 0.0,  clouds: 1.0,  hills: 0.88, parts: 0.72, pat: 0.11, celX: 52, celY: 16, sunSz: 70 },
  { p: 80,  top: [196,228,220], mid: [232,242,234], bot: [244,239,226], glow: [255,244,202,0.55], cloud: [255,255,252,0.84], h1: [182,216,196],h2: [152,192,172],part: [252,238,184], sunC: [255,255,255], sunM: [255,244,206], sunE: [252,218,144], stars: 0.0,  aurora: 0.0,  meteors: 0.0, sunOp: 0.90, moonOp: 0.0,  clouds: 0.90, hills: 0.76, parts: 0.62, pat: 0.13, celX: 28, celY: 26, sunSz: 74 },
  { p: 100, top: [243,239,230], mid: [241,236,226], bot: [236,230,218], glow: [255,244,218,0.30], cloud: [255,253,249,0.40], h1: [216,214,200],h2: [202,200,186],part: [232,218,176], sunC: [255,255,255], sunM: [255,246,216], sunE: [248,226,172], stars: 0.0,  aurora: 0.0,  meteors: 0.0, sunOp: 0.0,  moonOp: 0.0,  clouds: 0.22, hills: 0.25, parts: 0.20, pat: 0.18, celX: 50, celY: 16, sunSz: 68 }
];

const UI_FRAMES = [
  { p: 0,   bg: [15,31,34],    surf: [20,39,43,0.88],    raised: [28,53,58,0.92],    deep: [13,27,30,0.86],    top: [14,29,32,0.86],    acc: [82,214,164], bd: [176,226,210,0.14], bds: [176,226,210,0.26], trk: [176,226,210,0.12] },
  { p: 20,  bg: [10,24,30],    surf: [14,32,38,0.84],    raised: [22,46,54,0.90],    deep: [8,20,25,0.84],     top: [10,25,31,0.84],    acc: [76,212,188], bd: [168,224,220,0.14], bds: [168,224,220,0.25], trk: [168,224,220,0.11] },
  { p: 35,  bg: [26,30,42],    surf: [34,38,52,0.84],    raised: [46,50,66,0.90],    deep: [20,24,34,0.82],    top: [24,28,40,0.82],    acc: [236,150,104],bd: [242,224,218,0.13], bds: [242,224,218,0.24], trk: [242,224,218,0.12] },
  { p: 44,  bg: [58,48,64],    surf: [66,54,72,0.85],    raised: [82,66,86,0.90],    deep: [48,38,54,0.82],    top: [58,48,64,0.82],    acc: [238,158,108],bd: [248,226,220,0.15], bds: [248,226,220,0.26], trk: [248,226,220,0.13] },
  { p: 48,  bg: [100,86,102],  surf: [110,94,110,0.86],  raised: [126,108,124,0.90], deep: [86,72,88,0.82],    top: [100,86,102,0.84],  acc: [230,136,100],bd: [255,238,230,0.18], bds: [255,238,230,0.30], trk: [255,238,230,0.14] },
  { p: 52,  bg: [184,174,174], surf: [194,184,182,0.88], raised: [206,196,192,0.92], deep: [170,160,160,0.80], top: [190,180,178,0.86], acc: [196,96,80],  bd: [66,54,50,0.14],    bds: [66,54,50,0.24],    trk: [66,54,50,0.12] },
  { p: 56,  bg: [224,220,212], surf: [234,230,222,0.90], raised: [226,222,212,0.93], deep: [214,208,198,0.78], top: [236,232,224,0.86], acc: [24,102,76], bd: [46,68,58,0.12],    bds: [46,68,58,0.22],    trk: [46,68,58,0.10] },
  { p: 62,  bg: [232,238,232], surf: [255,253,249,0.92], raised: [244,239,230,0.94], deep: [230,226,216,0.78], top: [252,249,243,0.88], acc: [36,139,99],  bd: [46,68,58,0.12],    bds: [46,68,58,0.22],    trk: [46,68,58,0.10] },
  { p: 80,  bg: [236,240,232], surf: [255,253,249,0.93], raised: [244,240,230,0.95], deep: [232,226,214,0.79], top: [252,249,243,0.88], acc: [34,136,96],  bd: [46,68,58,0.12],    bds: [46,68,58,0.22],    trk: [46,68,58,0.10] },
  { p: 100, bg: [243,239,230], surf: [255,253,249,0.95], raised: [244,239,230,0.96], deep: [232,226,214,0.82], top: [252,249,243,0.92], acc: [36,139,99],  bd: [46,68,58,0.12],    bds: [46,68,58,0.22],    trk: [46,68,58,0.10] }
];

// The surface palettes never blend across the 50% tone switch: crossfading them
// through mid-gray made captions and accent labels unreadable around twilight.
const TWILIGHT_DARK_FRAMES = [
  { p: 35, surf: [34,38,52,0.84],   raised: [46,50,66,0.90],   deep: [20,24,34,0.82],   top: [24,28,40,0.82],   acc: [236,150,104], bd: [242,224,218,0.13], bds: [242,224,218,0.24], trk: [242,224,218,0.12], ink: [244,237,232], sec: [196,179,188], mut: [151,135,150], warn: [242,182,109], danger: [240,101,106], onAcc: [38,22,14] },
  { p: 44, surf: [62,50,74,0.88],   raised: [78,62,90,0.92],   deep: [45,36,54,0.84],   top: [55,44,65,0.86],   acc: [255,194,140], bd: [255,236,240,0.18], bds: [255,236,240,0.30], trk: [255,236,240,0.15], ink: [247,241,238], sec: [232,218,227], mut: [217,202,214], warn: [255,217,163], danger: [255,179,182], onAcc: [38,22,14] },
  { p: 45, surf: [66,53,78,0.88],   raised: [80,64,92,0.92],   deep: [47,37,56,0.85],   top: [57,45,67,0.86],   acc: [255,196,144], bd: [255,238,242,0.18], bds: [255,238,242,0.30], trk: [255,238,242,0.15], ink: [247,241,238], sec: [232,218,227], mut: [217,202,214], warn: [255,217,163], danger: [255,179,182], onAcc: [38,22,14] },
  { p: 50, surf: [70,56,82,0.90],   raised: [84,68,96,0.93],   deep: [50,40,60,0.86],   top: [60,48,70,0.88],   acc: [255,202,152], bd: [255,238,242,0.20], bds: [255,238,242,0.34], trk: [255,238,242,0.16], ink: [247,241,238], sec: [232,218,227], mut: [217,202,214], warn: [255,217,163], danger: [255,179,182], onAcc: [38,22,14] }
];
const TWILIGHT_LIGHT_FRAMES = [
  { p: 50, surf: [255,250,247,0.88], raised: [255,252,249,0.94], deep: [241,235,232,0.90], top: [252,247,244,0.90], acc: [143,56,36], bd: [46,35,40,0.16], bds: [46,35,40,0.28], trk: [46,35,40,0.12], ink: [22,27,32], sec: [48,59,66], mut: [63,74,81], warn: [117,64,0], danger: [159,28,34], onAcc: [255,250,247] },
  { p: 52, surf: [255,251,247,0.88], raised: [252,245,238,0.94], deep: [241,233,225,0.90], top: [250,242,234,0.90], acc: [138,56,36], bd: [46,35,40,0.16], bds: [46,35,40,0.28], trk: [46,35,40,0.12], ink: [20,26,31], sec: [44,56,63], mut: [58,69,76], warn: [112,64,2], danger: [155,28,34], onAcc: [255,250,247] },
  { p: 54, surf: [250,244,236,0.90], raised: [248,240,230,0.94], deep: [238,230,220,0.90], top: [246,238,229,0.90], acc: [24,102,76], bd: [50,42,34,0.16], bds: [50,42,34,0.28], trk: [50,42,34,0.12], ink: [20,26,31], sec: [44,56,63], mut: [58,69,76], warn: [112,64,2], danger: [155,28,34], onAcc: [255,250,247] },
  { p: 56, surf: [234,230,222,0.90], raised: [226,222,212,0.93], deep: [214,208,198,0.78], top: [236,232,224,0.86], acc: [24,102,76], bd: [46,68,58,0.12], bds: [46,68,58,0.22], trk: [46,68,58,0.10], ink: [20,26,31], sec: [44,56,63], mut: [58,69,76], warn: [112,64,2], danger: [155,28,34], onAcc: [255,250,247] },
  { p: 62, surf: [255,253,249,0.92], raised: [244,239,230,0.94], deep: [230,226,216,0.78], top: [252,249,243,0.88], acc: [36,139,99], bd: [46,68,58,0.12], bds: [46,68,58,0.22], trk: [46,68,58,0.10], ink: [23,28,34], sec: [75,85,98], mut: [108,118,132], warn: [161,98,7], danger: [220,38,38], onAcc: [255,250,247] }
];
const TWILIGHT_INK_PROPS = ["--ink", "--ink-secondary", "--ink-muted", "--warn-ink", "--danger", "--on-accent"];

function applySkyAtPos(pos) {
  const p = Math.max(0, Math.min(100, Number(pos) || 0));
  const [a, b, t] = sampleKeyframes(SKY_KEYFRAMES, p);
  const root = document.documentElement;
  const scene = document.getElementById("skyScene");
  const tone = p < 50 ? "dark" : "light";
  const phase = p < 10 ? "night" : p < 30 ? "night" : p < 50 ? "sunset" : p < 70 ? "day" : p < 90 ? "morning" : "day";
  root.dataset.theme = "dynamic";
  root.dataset.tone = tone;
  root.dataset.phase = phase;
  lastAppliedPhase = phase;

  const topC = lerpArr(a.top, b.top, t);
  const midC = lerpArr(a.mid, b.mid, t);
  const botC = lerpArr(a.bot, b.bot, t);
  const glowC = lerpArr(a.glow, b.glow, t);
  const cloudC = lerpArr(a.cloud, b.cloud, t);
  const h1C = lerpArr(a.h1, b.h1, t);
  const h2C = lerpArr(a.h2, b.h2, t);
  const partC = lerpArr(a.part, b.part, t);
  const sCore = lerpArr(a.sunC, b.sunC, t);
  const sMid = lerpArr(a.sunM, b.sunM, t);
  const sEdge = lerpArr(a.sunE, b.sunE, t);

  const rs = root.style;
  rs.setProperty("--sky-top", rgbStr(topC));
  rs.setProperty("--sky-mid", rgbStr(midC));
  rs.setProperty("--sky-bot", rgbStr(botC));
  rs.setProperty("--sky-glow", rgbaStr(glowC));
  rs.setProperty("--cloud-fill", rgbaStr(cloudC));
  rs.setProperty("--hill-1", rgbStr(h1C));
  rs.setProperty("--hill-2", rgbStr(h2C));
  rs.setProperty("--particle-color", rgbStr(partC));

  const fullUi = interpFrame(UI_FRAMES, p);
  const twilightUi = p >= 35 && p < 50 ? interpFrame(TWILIGHT_DARK_FRAMES, p)
    : p >= 50 && p < 62 ? interpFrame(TWILIGHT_LIGHT_FRAMES, p) : null;
  const ui = twilightUi || fullUi;
  const accC = ui.acc;
  rs.setProperty("--bg", rgbStr(fullUi.bg));
  rs.setProperty("--surface", rgbaStr(ui.surf));
  rs.setProperty("--surface-raised", rgbaStr(ui.raised));
  rs.setProperty("--surface-deep", rgbaStr(ui.deep));
  rs.setProperty("--topbar-bg", rgbaStr(ui.top));
  rs.setProperty("--border", rgbaStr(ui.bd));
  rs.setProperty("--border-strong", rgbaStr(ui.bds));
  rs.setProperty("--track", rgbaStr(ui.trk));
  rs.setProperty("--accent", rgbStr(accC));
  rs.setProperty("--accent-soft", rgbaStr([accC[0], accC[1], accC[2], tone === "dark" ? 0.14 : 0.11]));
  rs.setProperty("--accent-border", rgbaStr([accC[0], accC[1], accC[2], tone === "dark" ? 0.34 : 0.28]));
  if (twilightUi) {
    rs.setProperty("--ink", rgbStr(ui.ink));
    rs.setProperty("--ink-secondary", rgbStr(ui.sec));
    rs.setProperty("--ink-muted", rgbStr(ui.mut));
    rs.setProperty("--warn-ink", rgbStr(ui.warn));
    rs.setProperty("--danger", rgbStr(ui.danger));
    rs.setProperty("--on-accent", rgbStr(ui.onAcc));
  } else {
    TWILIGHT_INK_PROPS.forEach(prop => rs.removeProperty(prop));
  }

  if (scene) {
    const ss = scene.style;
    ss.setProperty("--cel-x", `${lerp(a.celX, b.celX, t).toFixed(2)}%`);
    ss.setProperty("--cel-y", `${lerp(a.celY, b.celY, t).toFixed(2)}%`);
    ss.setProperty("--stars-op", lerp(a.stars, b.stars, t).toFixed(3));
    ss.setProperty("--aurora-op", lerp(a.aurora, b.aurora, t).toFixed(3));
    ss.setProperty("--meteors-op", lerp(a.meteors, b.meteors, t).toFixed(3));
    ss.setProperty("--sun-op", lerp(a.sunOp, b.sunOp, t).toFixed(3));
    ss.setProperty("--moon-op", lerp(a.moonOp, b.moonOp, t).toFixed(3));
    ss.setProperty("--clouds-op", lerp(a.clouds, b.clouds, t).toFixed(3));
    ss.setProperty("--hills-op", lerp(a.hills, b.hills, t).toFixed(3));
    ss.setProperty("--particles-op", lerp(a.parts, b.parts, t).toFixed(3));
    ss.setProperty("--pattern-op", lerp(a.pat, b.pat, t).toFixed(3));
    ss.setProperty("--sun-size", `${lerp(a.sunSz, b.sunSz, t).toFixed(1)}px`);
    ss.setProperty("--sun-bg", `radial-gradient(circle,${rgbStr(sCore)} 0%,${rgbStr(sMid)} 50%,${rgbStr(sEdge)} 100%)`);
    ss.setProperty("--sun-glow", rgbaStr([sEdge[0], sEdge[1], sEdge[2], 0.54]));
  }

  const metaTc = document.getElementById("metaThemeColor");
  if (metaTc) metaTc.content = hexStr(topC);

  return { phase, tone, pos: p };
}

function getSkyLabelAtPos(pos) {
  if (pos <= 8) return t("themeDark");
  if (pos < 30) return t("phaseNightSky");
  if (pos < 50) return t("phaseEvening");
  if (pos < 70) return t("phaseDaySky");
  if (pos < 92) return t("phaseMorning");
  return t("themeLight");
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
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 54; i++) {
      const s = document.createElement("span");
      s.className = "sky-star";
      const size = (1 + rand() * 2.2).toFixed(1);
      s.style.cssText = `left:${(rand() * 100).toFixed(2)}%;top:${(rand() * 94).toFixed(2)}%;width:${size}px;height:${size}px;--op:${(0.45 + rand() * 0.5).toFixed(2)};--dur:${(2.6 + rand() * 4.4).toFixed(1)}s;--del:${(-rand() * 6).toFixed(1)}s`;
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

function getDynamicSkyState() {
  const isPreview = VALID_PHASES.includes(dynPreview);
  let hour, minute, phase;
  if (isPreview) {
    phase = dynPreview;
    [hour, minute] = PHASE_PREVIEW_TIMES[phase];
  } else {
    const now = new Date();
    hour = now.getHours();
    minute = now.getMinutes();
    phase = (hour >= 5 && hour <= 7) ? "dawn"
      : (hour >= 8 && hour <= 11) ? "morning"
      : (hour >= 12 && hour <= 16) ? "day"
      : (hour >= 17 && hour <= 20) ? "sunset"
      : "night";
  }
  const tone = (phase === "dawn" || phase === "morning" || phase === "day") ? "light" : "dark";
  const mins = hour * 60 + minute;
  let arcPct, celX, celY;
  if (mins >= 300 && mins < 1260) {
    arcPct = (mins - 300) / (1260 - 300);
    celX = 12 + arcPct * 76;
    celY = 44 - Math.sin(arcPct * Math.PI) * 32;
  } else {
    const nMins = mins >= 1260 ? mins - 1260 : mins + 180;
    arcPct = nMins / 480;
    celX = 16 + arcPct * 68;
    celY = 34 - Math.sin(arcPct * Math.PI) * 22;
  }
  return { phase, tone, hour, minute, celX, celY, arcPct, isPreview };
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
    [0, t("tickDark"), t("themeDark")],
    [1, t("tickNight"), t("phaseNightSky")],
    [2, t("tickEvening"), t("phaseEvening")],
    [3, t("tickDay"), t("phaseDaySky")],
    [4, t("tickMorning"), t("phaseMorning")],
    [5, t("tickLight"), t("themeLight")]
  ];
  el.innerHTML = `
    <div class="bright-card is-dynamic">
      <div class="bright-head">
        <span class="bright-label"></span>
        <button type="button" class="bright-auto-btn" id="themeAutoBtn">${esc(t("skyAuto"))}</button>
      </div>
      <div class="bright-slider-row">
        <button type="button" class="bright-icon-btn" id="themeMinBtn" title="${esc(t("themeDark"))}" aria-label="${esc(t("themeDark"))}">${ICONS.moon}</button>
        <input type="range" id="themeBrightness" class="bright-range" min="0" max="100" step="0.2" value="${skyPos}" aria-label="${esc(t("themeDynamic"))}">
        <button type="button" class="bright-icon-btn" id="themeMaxBtn" title="${esc(t("themeLight"))}" aria-label="${esc(t("themeLight"))}">${ICONS.sun}</button>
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
