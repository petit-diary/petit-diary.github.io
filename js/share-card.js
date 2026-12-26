// Shareable Player Card (HoYoLAB-inspired + official art & full-body favorite neighbor)
const shareCardModal = document.getElementById("shareCardModal");
const CARD_BG_FILES = {
  snowfall: "assets/cards/snowfall.webp"
};
const _cardImgCache = new Map();
function loadCardImg(src) {
  if (!src) return Promise.resolve(null);
  if (_cardImgCache.has(src)) return Promise.resolve(_cardImgCache.get(src));
  return new Promise(res => {
    const im = new Image();
    im.onload = () => { _cardImgCache.set(src, im); res(im); };
    im.onerror = () => res(null);
    im.src = src;
  });
}

function getDefaultFavNeighborId() {
  const profFav = state.profile?.favNeighbor;
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  if (profFav && nbs.some(n => n.id === profFav)) return profFav;
  const firstFav = (state.favNeighbors || []).find(id => nbs.some(n => n.id === id));
  if (firstFav) return firstFav;
  let best = "izochi", bestLv = -1;
  for (const [k, v] of Object.entries(state.neighbors || {})) {
    if (v > bestLv && nbs.some(n => n.id === k)) { best = k; bestLv = v; }
  }
  return best;
}

function syncShareCardControls() {
  const isEn = language === "en";
  const prof = state.profile || {};
  const bg = VALID_CARD_BGS.includes(prof.cardBg) ? prof.cardBg : "snowfall";
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  const favId = getDefaultFavNeighborId();

  const lbls = {
    cardBgSnowfall: "cardBgSnowfall",
    cardBgHoyolab: "cardBgHoyolab",
    cardOptHexia: "cardGalaxyHexia",
    cardOptTaffeh: "cardGalaxyTaffeh"
  };
  for (const [id, k] of Object.entries(lbls)) {
    const el = document.getElementById(id);
    if (el) el.textContent = t(k);
  }
  document.querySelectorAll("[data-card-bg]").forEach(b => b.classList.toggle("active", b.dataset.cardBg === bg));

  const favSel = document.getElementById("shareFavSelect");
  if (favSel) {
    favSel.innerHTML = nbs.map(n => `<option value="${esc(n.id)}"${n.id === favId ? " selected" : ""}>${esc(isEn ? n.en : n.ru)}</option>`).join("");
  }
  const galSel = document.getElementById("shareGalaxySelect");
  if (galSel) galSel.value = prof.galaxy === "taffeh" ? "taffeh" : "hexia";
  const plInp = document.getElementById("sharePlanetInput");
  if (plInp) {
    plInp.placeholder = t("cardPlanetPlaceholder");
    if (document.activeElement !== plInp) plInp.value = prof.planetName || "";
  }
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const ir = img.width / img.height;
  const br = w / h;
  let dw = w, dh = h, dx = x, dy = y;
  if (ir > br) { dh = h; dw = h * ir; dx = x - (dw - w) / 2; }
  else { dw = w; dh = w / ir; dy = y - (dh - h) / 2; }
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawContainImage(ctx, img, x, y, w, h, anchorBottom) {
  const ir = img.width / img.height;
  const br = w / h;
  let dw = w, dh = h;
  if (ir > br) { dw = w; dh = w / ir; }
  else { dh = h; dw = h * ir; }
  const dx = x + (w - dw) / 2;
  const dy = anchorBottom ? (y + h - dh) : (y + (h - dh) / 2);
  ctx.drawImage(img, dx, dy, dw, dh);
}

async function drawShareCardCanvas() {
  const canvas = document.getElementById("shareCardCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const W = canvas.width, H = canvas.height;
  const isEn = language === "en";
  const prof = sanitizeProfile(state.profile);
  const nick = prof.nick || (isEn ? "Traveler" : "Путешественник");
  const starCode = prof.starCode || "";
  const bgKey = prof.cardBg || "snowfall";
  const isParchment = bgKey === "hoyolab";

  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  const favId = getDefaultFavNeighborId();
  const favNb = nbs.find(n => n.id === favId) || nbs[0];
  const favLv = (favNb && state.neighbors?.[favNb.id]) || 0;

  const overall = getOverallStats();
  const list = getCategoryProgressList();
  const achSets = getOmnidexSets("achievements");
  const achSt = achSets ? getAchCatStats(achSets) : { doneStages: 0, totalStages: 0, doneLuca: 0, totalLuca: 0 };
  const fontMain = "'IBM Plex Sans', system-ui, sans-serif";
  const fontMono = "'IBM Plex Mono', monospace";

  const roundRect = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  // Preload images in parallel
  const bgSrc = CARD_BG_FILES[bgKey] || "";
  const avSrc = resolveAvatarSrc(prof.avatar);
  const favFullSrc = favNb ? (favNb.id === "frostia" ? "assets/neighbors/frostia.webp" : `assets/neighbors-full/${favNb.id}.webp`) : "";
  const starList = (state.favNeighbors || [])
    .filter(id => id !== favId)
    .map(id => nbs.find(n => n.id === id))
    .filter(Boolean);
  const resList = nbs.filter(n => n.id !== favId && !!state.residents?.[n.id]);
  const fallbackList = [...nbs]
    .filter(n => n.id !== favId)
    .sort((a, b) => (state.neighbors?.[b.id] || 0) - (state.neighbors?.[a.id] || 0));
  const topNbs = (starList.length ? starList : (resList.length ? resList : fallbackList)).slice(0, 7);

  const [bgImg, avImg, favImgRaw, favFallbackImg, ...nbImgs] = await Promise.all([
    bgSrc ? loadCardImg(bgSrc) : Promise.resolve(null),
    avSrc ? loadCardImg(avSrc) : Promise.resolve(null),
    favFullSrc ? loadCardImg(favFullSrc) : Promise.resolve(null),
    favNb ? loadCardImg(`assets/neighbors/${favNb.id}.webp`) : Promise.resolve(null),
    ...topNbs.map(n => loadCardImg(`assets/neighbors/${n.id}.webp`))
  ]);
  const favImg = favImgRaw || favFallbackImg;

  // 1. Background
  ctx.clearRect(0, 0, W, H);
  if (bgImg && !isParchment) {
    drawCoverImage(ctx, bgImg, 0, 0, W, H);
    // Warm soft scrim so foreground cards pop while official artwork shines through
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "rgba(25, 22, 18, 0.28)");
    grad.addColorStop(0.5, "rgba(242, 236, 216, 0.16)");
    grad.addColorStop(1, "rgba(25, 22, 18, 0.42)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  } else {
    // HoYoLAB cream parchment theme
    const pg = ctx.createLinearGradient(0, 0, 0, H);
    pg.addColorStop(0, "#ede4c7");
    pg.addColorStop(0.5, "#f3eee0");
    pg.addColorStop(1, "#e8dec2");
    ctx.fillStyle = pg;
    ctx.fillRect(0, 0, W, H);
    // Subtle decorative stars & clouds
    ctx.fillStyle = "rgba(255, 252, 240, 0.55)";
    [[140, 210, 44], [960, 250, 56], [520, 690, 48], [860, 660, 36]].forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.7, cy + r * 0.15, r * 0.7, 0, Math.PI * 2);
      ctx.arc(cx - r * 0.65, cy + r * 0.2, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 2. Top Espresso Header Strip (HoYoLAB style)
  ctx.fillStyle = "rgba(67, 58, 51, 0.94)";
  ctx.fillRect(0, 0, W, 54);
  // Subtle cream wave accent line under header
  ctx.fillStyle = "#e3cb8f";
  ctx.fillRect(0, 52, W, 2);

  // Sprout icon left
  ctx.save();
  ctx.strokeStyle = "#f4edd9";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(46, 27, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(46, 34); ctx.lineTo(46, 23); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(46, 26); ctx.bezierCurveTo(42, 26, 40, 23.5, 40, 21); ctx.bezierCurveTo(42.5, 21, 45, 23, 46, 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(46, 24.5); ctx.bezierCurveTo(50, 24.5, 52, 22, 52, 19.5); ctx.bezierCurveTo(49.5, 19.5, 47, 21.5, 46, 24.5); ctx.stroke();
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fffaf0";
  ctx.font = `700 22px ${fontMain}`;
  ctx.fillText("PETIT DIARY", W / 2, 27);

  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(244, 237, 217, 0.78)";
  ctx.font = `500 13px ${fontMono}`;
  ctx.fillText("truepickptpl.github.io/petit-diary", W - 28, 27);

  // 3. Top HoYoLAB Golden Passport Banner
  const pX = 34, pY = 70, pW = 1012, pH = 146;
  ctx.save();
  ctx.shadowColor = "rgba(40, 30, 15, 0.22)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRect(pX, pY, pW, pH, 26);
  ctx.fillStyle = isParchment ? "#e7d298" : "rgba(242, 224, 174, 0.90)";
  ctx.fill();
  ctx.restore();
  roundRect(pX, pY, pW, pH, 26);
  ctx.strokeStyle = "#b89f63";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Inner subtle highlight strip
  roundRect(pX + 12, pY + 12, pW - 24, pH - 24, 18);
  ctx.fillStyle = "rgba(255, 250, 232, 0.36)";
  ctx.fill();

  // Avatar circle
  const avX = pX + 28, avY = pY + 27, avS = 92;
  ctx.save();
  ctx.beginPath();
  ctx.arc(avX + avS / 2, avY + avS / 2, avS / 2, 0, Math.PI * 2);
  ctx.fillStyle = "#fff8e8";
  ctx.fill();
  ctx.clip();
  if (avImg) {
    drawCoverImage(ctx, avImg, avX, avY, avS, avS);
  } else {
    ctx.fillStyle = "#4b4137";
    ctx.font = `700 40px ${fontMain}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(nick.slice(0, 1).toUpperCase(), avX + avS / 2, avY + avS / 2 + 2);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(avX + avS / 2, avY + avS / 2, avS / 2, 0, Math.PI * 2);
  ctx.strokeStyle = "#fffaf0";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Nickname + UID/Star Code + Galaxy/Planet pill
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#3f362d";
  ctx.font = `700 30px ${fontMain}`;
  ctx.fillText(nick, avX + avS + 22, pY + 28, 330);

  // Star Code / UID pill
  const uidTxt = starCode ? `Star Code: ${starCode}` : "Petit Diary";
  ctx.font = `500 13.5px ${fontMono}`;
  const uidW = Math.min(310, ctx.measureText(uidTxt).width + 20);
  roundRect(avX + avS + 22, pY + 69, uidW, 24, 12);
  ctx.fillStyle = "rgba(63, 54, 45, 0.12)";
  ctx.fill();
  ctx.fillStyle = "#5c4f41";
  ctx.textBaseline = "middle";
  ctx.fillText(uidTxt, avX + avS + 32, pY + 81, uidW - 18);

  // Galaxy + Planet Name pill
  const galLbl = prof.galaxy === "taffeh" ? t("cardGalaxyTaffeh") : t("cardGalaxyHexia");
  const plTxt = prof.planetName ? `${galLbl} · ${prof.planetName}` : galLbl;
  ctx.font = `600 13.5px ${fontMain}`;
  const plW = Math.min(350, ctx.measureText(plTxt).width + 24);
  roundRect(avX + avS + 22, pY + 100, plW, 26, 13);
  ctx.fillStyle = "rgba(255, 250, 232, 0.85)";
  ctx.fill();
  ctx.fillStyle = "#5a4d3c";
  ctx.fillText(plTxt, avX + avS + 34, pY + 113, plW - 20);

  // Right 3 KPI stat boxes inside passport (exact HoYoLAB style)
  const kpiBoxX = pX + 520, kpiW = 150, kpiH = 92, kpiY = pY + 27, kpiGap = 12;
  const passportKpis = [
    { lbl: t("cardCollectedLabel"), val: `${overall.collected}`, sub: `/ ${overall.tracked}` },
    { lbl: t("cardFlowersLabel"), val: `${overall.flowerDone}`, sub: `/ ${overall.flowerTotal}` },
    { lbl: t("cardLucaLabel"), val: `${achSt.doneLuca}`, sub: `/ ${achSt.totalLuca}` }
  ];
  passportKpis.forEach((kp, idx) => {
    const bx = kpiBoxX + idx * (kpiW + kpiGap);
    roundRect(bx, kpiY, kpiW, kpiH, 16);
    ctx.fillStyle = "rgba(255, 250, 232, 0.72)";
    ctx.fill();
    ctx.strokeStyle = "rgba(184, 159, 99, 0.45)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#6b5d4b";
    ctx.font = `500 12px ${fontMain}`;
    ctx.fillText(kp.lbl, bx + kpiW / 2, kpiY + 14, kpiW - 14);

    ctx.fillStyle = "#3b3228";
    ctx.font = `700 28px ${fontMono}`;
    ctx.fillText(kp.val, bx + kpiW / 2, kpiY + 36, kpiW - 16);

    ctx.fillStyle = "#8a7a63";
    ctx.font = `500 12px ${fontMono}`;
    ctx.fillText(kp.sub, bx + kpiW / 2, kpiY + 69, kpiW - 16);
  });

  // 4. Left Big Favorite Neighbor Showcase
  const lX = 34, lY = 234, lW = 382, lH = 492;
  ctx.save();
  ctx.shadowColor = "rgba(40, 30, 15, 0.2)";
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  roundRect(lX, lY, lW, lH, 24);
  ctx.fillStyle = isParchment ? "rgba(250, 246, 234, 0.92)" : "rgba(250, 246, 234, 0.78)";
  ctx.fill();
  ctx.restore();
  roundRect(lX, lY, lW, lH, 24);
  ctx.strokeStyle = "rgba(255, 250, 235, 0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Soft sunlit circle glow behind neighbor art
  const nbGlow = ctx.createRadialGradient(lX + lW / 2, lY + 230, 24, lX + lW / 2, lY + 230, 175);
  nbGlow.addColorStop(0, "rgba(227, 203, 143, 0.55)");
  nbGlow.addColorStop(1, "rgba(227, 203, 143, 0)");
  ctx.fillStyle = nbGlow;
  roundRect(lX, lY, lW, lH, 24);
  ctx.fill();

  // Top badge inside left showcase
  roundRect(lX + 18, lY + 18, 168, 28, 14);
  ctx.fillStyle = "rgba(244, 63, 94, 0.14)";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#be123c";
  ctx.font = `600 12.5px ${fontMain}`;
  ctx.fillText(`♥ ${t("cardFavBadge")}`, lX + 30, lY + 32, 148);

  // Huge full-body neighbor render
  if (favImg) {
    ctx.save();
    roundRect(lX + 8, lY + 46, lW - 16, lH - 118, 18);
    ctx.clip();
    ctx.shadowColor = "rgba(50, 38, 20, 0.24)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    drawContainImage(ctx, favImg, lX + 12, lY + 52, lW - 24, lH - 134, true);
    ctx.restore();
  }

  // Bottom floating nameplate pill
  if (favNb) {
    roundRect(lX + 20, lY + lH - 72, lW - 40, 52, 16);
    ctx.fillStyle = "rgba(63, 54, 45, 0.9)";
    ctx.fill();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fffaf0";
    ctx.font = `700 21px ${fontMain}`;
    ctx.fillText(isEn ? favNb.en : favNb.ru, lX + 38, lY + lH - 46, favLv > 0 ? lW - 148 : lW - 76);

    if (favLv > 0) {
      roundRect(lX + lW - 102, lY + lH - 60, 68, 28, 14);
      ctx.fillStyle = "#d9a43a";
      ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = "#fffaf0";
      ctx.font = `700 13px ${fontMono}`;
      ctx.fillText(`${isEn ? "Lv." : "Ур."} ${favLv}`, lX + lW - 68, lY + lH - 46);
    }
  }

  // 5. Right Top Card: Универсопедия Donut + Neighbors Row
  const rX = 434, rY = 234, rW = 612, rTopH = 186;
  ctx.save();
  ctx.shadowColor = "rgba(40, 30, 15, 0.16)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  roundRect(rX, rY, rW, rTopH, 24);
  ctx.fillStyle = isParchment ? "#faf6ea" : "rgba(250, 246, 234, 0.91)";
  ctx.fill();
  ctx.restore();
  roundRect(rX, rY, rW, rTopH, 24);
  ctx.strokeStyle = "rgba(184, 159, 99, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Donut Progress Ring
  const dCx = rX + 96, dCy = rY + 93, dR = 62;
  ctx.beginPath();
  ctx.arc(dCx, dCy, dR, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(184, 159, 99, 0.22)";
  ctx.lineWidth = 15;
  ctx.stroke();
  if (overall.ratio > 0) {
    ctx.beginPath();
    ctx.arc(dCx, dCy, dR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, overall.ratio));
    ctx.strokeStyle = "#d19f34";
    ctx.lineWidth = 15;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#3f362d";
  ctx.font = `700 28px ${fontMono}`;
  ctx.fillText(`${overall.pct}%`, dCx, dCy - 8);
  ctx.fillStyle = "#7a6c58";
  ctx.font = `500 11px ${fontMain}`;
  ctx.fillText(t("cardDonutSub"), dCx, dCy + 18, 92);

  // Right stats inside top card + neighbor avatars
  const infoX = rX + 190, infoW = rW - 216;
  roundRect(infoX, rY + 20, infoW, 34, 12);
  ctx.fillStyle = "rgba(227, 203, 143, 0.32)";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#5c4f41";
  ctx.font = `600 13.5px ${fontMain}`;
  ctx.fillText(t("cardCollectedLabel"), infoX + 14, rY + 37);
  ctx.textAlign = "right";
  ctx.fillStyle = "#b5851f";
  ctx.font = `700 15px ${fontMono}`;
  ctx.fillText(`${overall.collected} / ${overall.tracked}`, infoX + infoW - 14, rY + 37);

  roundRect(infoX, rY + 62, infoW, 34, 12);
  ctx.fillStyle = "rgba(227, 203, 143, 0.22)";
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillStyle = "#5c4f41";
  ctx.font = `600 13.5px ${fontMain}`;
  ctx.fillText(t("cardLoomixLabel"), infoX + 14, rY + 79);
  ctx.textAlign = "right";
  ctx.fillStyle = "#3f362d";
  ctx.font = `700 15px ${fontMono}`;
  ctx.fillText(`${achSt.doneStages} / ${achSt.totalStages}`, infoX + infoW - 14, rY + 79);

  // Starred neighbors strip (excluding the single favorite shown on the left)
  ctx.textAlign = "left";
  ctx.fillStyle = "#7a6c58";
  ctx.font = `600 11px ${fontMain}`;
  ctx.fillText(t("cardFavNeighborsLabel"), infoX + 4, rY + 114);
  const starSetCard = new Set(state.favNeighbors || []);
  topNbs.forEach((n, idx) => {
    const nx = infoX + idx * 56;
    const ny = rY + 124;
    const ns = 44;
    const im = nbImgs[idx];
    ctx.save();
    ctx.beginPath();
    ctx.arc(nx + ns / 2, ny + ns / 2, ns / 2, 0, Math.PI * 2);
    ctx.fillStyle = "#ede4c7";
    ctx.fill();
    ctx.clip();
    if (im) drawCoverImage(ctx, im, nx, ny, ns, ns);
    ctx.restore();
    ctx.beginPath();
    ctx.arc(nx + ns / 2, ny + ns / 2, ns / 2, 0, Math.PI * 2);
    ctx.strokeStyle = starSetCard.has(n.id) ? "#eab308" : ((state.neighbors?.[n.id] || 0) > 0 ? "#d19f34" : "rgba(184, 159, 99, 0.4)");
    ctx.lineWidth = starSetCard.has(n.id) ? 3 : 2.5;
    ctx.stroke();
  });

  // 6. Right Bottom Grid: 2x3 HoYoLAB Color-Coded Category Cards
  const CAT_COLORS = {
    creatures: "#2bb68b",
    plants: "#6eb63a",
    cooking: "#d99b26",
    furniture: "#b8742a",
    clothing: "#cc6644",
    flowers: "#5b7ec4"
  };
  const gridOrder = ["creatures", "plants", "cooking", "furniture", "clothing", "flowers"];
  const picked = gridOrder.map(id => list.find(x => x.id === id)).filter(Boolean);
  const gY = 438, gGap = 14;
  const gW = (rW - gGap) / 2;
  const gH = 86;

  picked.forEach((it, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = rX + col * (gW + gGap);
    const y = gY + row * (gH + gGap);
    const accent = CAT_COLORS[it.id] || "#d19f34";
    const pct = it.total ? Math.round((it.done / it.total) * 100) : 0;

    ctx.save();
    ctx.shadowColor = "rgba(40, 30, 15, 0.12)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    roundRect(x, y, gW, gH, 18);
    ctx.fillStyle = isParchment ? "#faf6ea" : "rgba(250, 246, 234, 0.91)";
    ctx.fill();
    ctx.restore();
    roundRect(x, y, gW, gH, 18);
    ctx.strokeStyle = "rgba(184, 159, 99, 0.3)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Accent dot
    ctx.beginPath();
    ctx.arc(x + 24, y + 30, 9, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#3f362d";
    ctx.font = `600 16px ${fontMain}`;
    ctx.fillText(it.label, x + 42, y + 30, gW - 115);

    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.font = `700 14px ${fontMono}`;
    ctx.fillText(`${pct}%`, x + gW - 18, y + 30);

    // Track + progress bar
    roundRect(x + 18, y + 54, gW - 36, 9, 4.5);
    ctx.fillStyle = "rgba(63, 54, 45, 0.1)";
    ctx.fill();
    if (it.done > 0 && it.total > 0) {
      roundRect(x + 18, y + 54, Math.max(9, (gW - 36) * (it.done / it.total)), 9, 4.5);
      ctx.fillStyle = accent;
      ctx.fill();
    }
    ctx.textAlign = "left";
    ctx.fillStyle = "#7a6c58";
    ctx.font = `600 12px ${fontMono}`;
    ctx.fillText(`${it.done} / ${it.total}`, x + 18, y + 73);
  });
}

document.getElementById("openShareCardBtn").onclick = async () => {
  document.getElementById("shareCardMsg").textContent = "";
  syncShareCardControls();
  shareCardModal.classList.remove("hidden");
  await drawShareCardCanvas();
};
document.querySelectorAll("[data-card-bg]").forEach(btn => {
  btn.onclick = async () => {
    saveCardPrefs({ cardBg: btn.dataset.cardBg });
    syncShareCardControls();
    await drawShareCardCanvas();
  };
});
const shareFavSel = document.getElementById("shareFavSelect");
if (shareFavSel) shareFavSel.onchange = async e => {
  saveCardPrefs({ favNeighbor: e.target.value });
  await drawShareCardCanvas();
};
const shareGalSel = document.getElementById("shareGalaxySelect");
if (shareGalSel) shareGalSel.onchange = async e => {
  saveCardPrefs({ galaxy: e.target.value });
  await drawShareCardCanvas();
};
const sharePlInp = document.getElementById("sharePlanetInput");
if (sharePlInp) {
  const debouncedRedrawCard = debounce(async () => {
    await drawShareCardCanvas();
  }, 180);
  sharePlInp.oninput = () => {
    saveCardPrefs({ planetName: sharePlInp.value });
    debouncedRedrawCard();
  };
  sharePlInp.addEventListener("change", () => saveCardPrefs({ planetName: sharePlInp.value }));
}
document.getElementById("closeShareCardBtn").onclick = () => shareCardModal.classList.add("hidden");
shareCardModal.addEventListener("click", e => { if (e.target === shareCardModal) shareCardModal.classList.add("hidden"); });
document.getElementById("downloadCardBtn").onclick = () => {
  try {
    const canvas = document.getElementById("shareCardCanvas");
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "petit-planet-card.png";
    a.click();
  } catch {
    document.getElementById("shareCardMsg").textContent = t("cardDownloadErr");
  }
};
document.getElementById("copyCardTextBtn").onclick = async () => {
  const prof = state.profile || { nick: "", starCode: "" };
  const list = getCategoryProgressList();
  const totalDone = list.reduce((n, x) => n + x.done, 0);
  const totalAll = list.reduce((n, x) => n + x.total, 0);
  const pct = totalAll ? Math.round((totalDone / totalAll) * 100) : 0;
  const lines = [
    `Petit Diary — ${prof.nick || "Player"}${prof.starCode ? ` (${prof.starCode})` : ""}`,
    `Total: ${totalDone} / ${totalAll} (${pct}%)`,
    ...list.map(x => `• ${x.label}: ${x.done}/${x.total}`),
    "https://truepickptpl.github.io/petit-diary/"
  ];
  try {
    await navigator.clipboard.writeText(lines.join("\n"));
    document.getElementById("shareCardMsg").textContent = t("copiedOk");
    setTimeout(() => { document.getElementById("shareCardMsg").textContent = ""; }, 2000);
  } catch {}
};
