// Global Search (compact topbar)
const FISH_SETS = new Set(["s94001","s94003","s94004","s94005","s94006","s94007","s94009","s94010","s94011","s94026","s94027"]);
const SHORE_SETS = new Set(["s94012","s94013","s94014","s94015","s94016","s94017","s94029"]);
const BUG_SETS = new Set(["s94018","s94019","s94020","s94021","s94022","s94023","s94024","s94025","s94028"]);

function deriveItemGiftTags(catId, key, ruName, enName, setObj) {
  const tags = new Set();
  const nameRu = (ruName || "").toLowerCase();
  const nameEn = (enName || "").toLowerCase();
  const det = window.ITEM_DETAILS?.[key];
  const meta = window.ITEM_META?.[key];
  const rec = catId === "cooking" ? window.COOKING_RECIPES?.[key] : null;

  if (catId === "cooking" && rec) {
    const ingsStr = ((rec.ings || []).map(x => `${x[0] || ""} ${x[1] || ""}`).join(" ") + " " + nameRu + " " + nameEn).toLowerCase();
    if (rec.lvRu === "Секретные") tags.add("Таинственное блюдо");
    if (rec.toolRu === "Кастрюля" || /рагу|суп|похлёб|бульон|тушён|stew|soup|broth/.test(nameRu + " " + nameEn)) tags.add("Рагу");
    if (rec.toolRu === "Гриль" || /гриль|барбекю|шашлык|grill|bbq|roast|skewer/.test(nameRu + " " + nameEn)) tags.add("Барбекю");
    if (rec.toolRu === "Духовка" || /торт|пирог|печень|пончик|пудинг|морожен|гранит|десерт|слад|маффин|кекс|йогурт|вафл|крем|тарт|бисквит|cake|pie|cookie|donut|pudding|ice cream|slush|dessert|muffin|yogurt|waffle|tart/.test(nameRu + " " + nameEn)) tags.add("Десерты");
    if (/чай|кофе|сок|лимонад|коктейл|напиток|смузи|гранит|молоко|какао|латте|настой|tea|coffee|juice|lemonade|drink|smoothie|slush|milk|cocoa|latte/.test(nameRu + " " + nameEn)) tags.add("Напитки");
    const isMeat = /мяс|куриц|говяд|свин|бекон|колбас|стейк|окорок|баранин|птиц|meat|chicken|beef|pork|bacon|sausage|steak|lamb/.test(ingsStr);
    const isSea = /рыб|краб|моллюск|креветк|осьминог|кальмар|ракуш|устриц|миди|морепродукт|угор|лосос|тунец|треск|форел|карп|окун|fish|crab|shellfish|shrimp|octopus|squid|clam|oyster|mussel|seafood|eel|salmon|tuna|cod|trout|carp|bass/.test(ingsStr);
    if (isMeat) tags.add("Мясное блюдо");
    if (isSea) tags.add("Морепродукты");
    if (rec.ings && rec.ings.length && !isMeat && !isSea && !/яйц|молок|сыр|сливк|мёд|йогурт|egg|milk|cheese|cream|honey|yogurt/.test(ingsStr)) tags.add("Веганское блюдо");
    if (/помидор|томат|tomato/.test(ingsStr)) tags.add("С помидорами");
    if (/фрукт|яблок|персик|апельсин|ананас|арбуз|виноград|груш|банан|авокадо|ягод|клубник|лимон|манго|дыня|вишн|слив|малин|черник|fruit|apple|peach|orange|pineapple|melon|grape|pear|banana|avocado|berry|lemon|mango|cherry|plum/.test(ingsStr)) tags.add("С фруктами");
    if (/перец|остр|чили|chili|pepper|spicy/.test(ingsStr)) tags.add("Острый перчик");
    if (/ананас|pineapple/.test(ingsStr)) tags.add("Ананас");
  } else if (catId === "clothing") {
    const stRu = (meta?.stRu || "") + " " + (det?.ru?.[3] || "");
    if (/классика/i.test(stRu)) tags.add("Классика");
    if (/романтика/i.test(stRu)) tags.add("Романтика");
    if (/приключения|хобби/i.test(stRu)) tags.add("Приключения");
    if (meta?.sl === "face" || /очки|glasses/.test(nameRu + " " + nameEn)) tags.add("Очки");
    if (meta?.sl === "head") tags.add("Аксессуар для головы");
    if (meta?.sl === "dress" || /платье|сарафан|dress/.test(nameRu + " " + nameEn)) tags.add("Платья");
    if (/тапочк|шлёп|сандал|slipper|sandal/.test(nameRu + " " + nameEn)) tags.add("Тапочки");
  } else if (catId === "furniture") {
    const typeRu = (det?.ru?.[1] || "") + " " + nameRu + " " + nameEn;
    if (/ванн|купальн|bathtub|bath\b/.test(typeRu)) tags.add("Ванны");
    if (/холодильник|fridge|refrigerator/.test(typeRu)) tags.add("Холодильники");
    if (/книжн|полк|шкаф.*книг|bookshelf|bookcase/.test(typeRu)) tags.add("Книжные полки");
    if (/письмен|стол.*рабоч|desk\b/.test(typeRu)) tags.add("Письменные столы");
    if (/плюш|игрушк|кукл|plush|toy\b/.test(typeRu)) tags.add("Плюшевая игрушка");
    if (/ферм|огород|сельск|урожай|сено|солом|farm|harvest|hay/.test(typeRu)) tags.add("Сельскохозяйственный декор");
    if (/уличн|двор|сад|скамейк|фонар|outdoor|garden/.test(typeRu)) tags.add("Уличные украшения");
    if (/водн|фонтан|пруд|аквариум|water|fountain|pond/.test(typeRu)) tags.add("Водный декор");
    if (/учёб|учеб|тетрад|глобус|study|school/.test(typeRu)) tags.add("Принадлежности для учёбы");
    if (/классик/.test(typeRu)) tags.add("Классика");
    if (/романт/.test(typeRu)) tags.add("Романтика");
  } else if (catId === "creatures") {
    const sid = setObj?.id || "";
    const hab = (det?.ru?.[1] || "").toLowerCase();
    if (FISH_SETS.has(sid) || /река|озеро|пруд|море|океан/.test(hab)) tags.add("Рыба");
    if (SHORE_SETS.has(sid) || /берег|пляж|прилив/.test(hab)) {
      tags.add("Прибрежные обитатели");
      if (/ракуш|раковин|улитк|наутилус|гребеш|миди|устриц|жемчуж|shell|snail|scallop|clam|oyster/.test(nameRu + " " + nameEn)) tags.add("Ракушка");
    }
    if (BUG_SETS.has(sid) || /лес|трава|дерев|куст|цвет/.test(hab)) {
      tags.add("Жук");
      if (/бабочк|мотыл|капустниц|монарх|парусник|махаон|морфо|белянк|лимонниц|крапивниц|адмирал|butterfly|moth/.test(nameRu + " " + nameEn)) tags.add("Бабочка");
    }
  } else if (catId === "plants") {
    if (det?.t === "fl" || setObj?.id === "flowers") tags.add("Цветок");
    if (/яблок|персик|апельсин|ананас|груш|банан|авокадо|вишн|слив|лимон|манго|apple|peach|orange|pineapple|pear|banana|avocado|cherry|plum|lemon|mango/.test(nameRu + " " + nameEn)) tags.add("Фрукт с дерева");
    if (/помидор|томат|tomato/.test(nameRu + " " + nameEn)) tags.add("С помидорами");
    if (/ананас|pineapple/.test(nameRu + " " + nameEn)) tags.add("Ананас");
    if (/перец|чили|chili|pepper/.test(nameRu + " " + nameEn)) tags.add("Острый перчик");
  } else if (catId === "other") {
    if (/удобрен|fertilizer/.test(nameRu + " " + nameEn)) tags.add("Удобрение");
    if (/бамбук|bamboo/.test(nameRu + " " + nameEn)) tags.add("Бамбук");
    if (/дерев|бревн|щепк|wood|timber/.test(nameRu + " " + nameEn)) tags.add("Дерево");
    if (/камен|руд|кварц|жеод|stone|ore|quartz|geode/.test(nameRu + " " + nameEn)) tags.add("Камень");
    if (/ротанг|rattan/.test(nameRu + " " + nameEn)) tags.add("Ротанг");
    if (/пряж|yarn/.test(nameRu + " " + nameEn)) tags.add("Пряжа");
    if (/ракуш|shell/.test(nameRu + " " + nameEn)) tags.add("Ракушка");
    if (/стекл|glass/.test(nameRu + " " + nameEn)) tags.add("Стекло");
    if (/металл|желез|metal|iron/.test(nameRu + " " + nameEn)) tags.add("Металл");
    if (/пластик|plastic/.test(nameRu + " " + nameEn)) tags.add("Пластик");
  }
  return tags;
}

function getNeighborGiftMatches(catId, key, ruName, enName, setObj) {
  const nbs = (window.NEIGHBORS_DATA && window.NEIGHBORS_DATA.neighbors) || [];
  const isEn = language === "en";
  const kRu = (ruName || "").trim().toLowerCase();
  const kEn = (enName || "").trim().toLowerCase();
  const itemTags = deriveItemGiftTags(catId, key, ruName, enName, setObj);
  const out = [];

  for (const n of nbs) {
    // 1. Exact loved item match
    const lovedHit = (n.loved || []).find(g => (g.key && g.key === key) || (kRu && (g.ru || "").toLowerCase() === kRu) || (kEn && (g.en || "").toLowerCase() === kEn));
    if (lovedHit) { out.push({ n, lv: "loved", tag: "" }); continue; }
    // 2. Exact disliked item match
    const disHit = (n.disItems || []).find(g => (g.key && g.key === key) || (kRu && (g.ru || "").toLowerCase() === kRu) || (kEn && (g.en || "").toLowerCase() === kEn));
    if (disHit) { out.push({ n, lv: "disliked", tag: "" }); continue; }
    // 3. Tag-based dislike match
    let matchedBad = "";
    const dRu = n.disTagsRu || [];
    const dEn = n.disTagsEn || [];
    for (let i = 0; i < dRu.length; i++) {
      if (itemTags.has(dRu[i])) { matchedBad = isEn ? (dEn[i] || dRu[i]) : dRu[i]; break; }
    }
    if (matchedBad) { out.push({ n, lv: "disliked", tag: matchedBad }); continue; }
    // 4. Exact liked item match
    const likedHit = (n.liked || []).find(g => (g.key && g.key === key) || (kRu && (g.ru || "").toLowerCase() === kRu) || (kEn && (g.en || "").toLowerCase() === kEn));
    if (likedHit) { out.push({ n, lv: "liked", tag: "" }); continue; }
    // 5. Tag-based liked match
    let matchedGood = "";
    const lRu = n.likedRu || [];
    const lEn = n.likedEn || [];
    for (let i = 0; i < lRu.length; i++) {
      if (itemTags.has(lRu[i])) { matchedGood = isEn ? (lEn[i] || lRu[i]) : lRu[i]; break; }
    }
    if (matchedGood) out.push({ n, lv: "liked", tag: matchedGood });
  }
  return out;
}

let _recipeUseIdxCache = null;
function getRecipeMatches(ruName, enName) {
  if (!_recipeUseIdxCache) {
    const idx = new Map();
    const recs = window.COOKING_RECIPES || {};
    const dishes = {};
    for (const s of (window.OMNIDEX_DATA?.cooking || [])) {
      for (const it of s.items) dishes[it[0]] = { key: it[0], ru: it[1], en: it[2], img: it[3] };
    }
    for (const [dKey, rec] of Object.entries(recs)) {
      const d = dishes[dKey];
      if (!d || !rec.ings) continue;
      for (const ig of rec.ings) {
        for (const raw of [ig[0], ig[1]]) {
          const norm = (raw || "").split("×")[0].trim().toLowerCase();
          if (!norm || norm.length < 3) continue;
          if (!idx.has(norm)) idx.set(norm, []);
          idx.get(norm).push(d);
        }
      }
    }
    _recipeUseIdxCache = idx;
  }
  const seen = new Set();
  const out = [];
  for (const raw of [ruName, enName]) {
    const norm = (raw || "").trim().toLowerCase();
    const arr = _recipeUseIdxCache.get(norm);
    if (!arr) continue;
    for (const d of arr) {
      if (seen.has(d.key)) continue;
      seen.add(d.key);
      out.push(d);
    }
  }
  return out;
}

function highlightMatch(str, q) {
  const s = String(str || "");
  if (!q) return esc(s);
  const idx = s.toLowerCase().indexOf(q);
  if (idx < 0) return esc(s);
  return esc(s.slice(0, idx)) + `<mark>${esc(s.slice(idx, idx + q.length))}</mark>` + esc(s.slice(idx + q.length));
}

function runGlobalSearch(qRaw) {
  const drop = document.getElementById("globalSearchResults");
  const q = (qRaw || "").trim().toLowerCase();
  if (!q) {
    drop.classList.add("hidden");
    drop.innerHTML = "";
    return;
  }
  const isEn = language === "en";
  const allHits = [];
  const catCounts = new Map();
  const addHit = (h) => {
    allHits.push(h);
    const k = h.filterKey;
    catCounts.set(k, (catCounts.get(k) || 0) + 1);
  };

  // Flowers
  flowerData.forEach((f, i) => {
    const [spRu, spEn, , recipes] = f;
    const [slug] = FLOWER_META[i];
    recipes.forEach((r, j) => {
      const resRu = r[2];
      const resEn = trColor(slug, resRu);
      if (spRu.toLowerCase().includes(q) || spEn.toLowerCase().includes(q) || resRu.toLowerCase().includes(q) || resEn.toLowerCase().includes(q)) {
        addHit({
          type: "flower",
          filterKey: "flowers",
          name: isEn ? `${resEn} ${spEn}` : `${resRu} · ${spRu}`,
          sub: t("tabFlowers"),
          img: flowerIconUrl(slug, resRu),
          done: !!state.owned[`fl-${i}-${j}`],
          query: isEn ? spEn : spRu
        });
      }
    });
  });

  // Neighbors & NPCs
  if (window.NEIGHBORS_DATA) {
    for (const n of [...window.NEIGHBORS_DATA.neighbors, ...window.NEIGHBORS_DATA.npcs]) {
      const lovedHit = n.loved && n.loved.some(g => g.ru.toLowerCase().includes(q) || g.en.toLowerCase().includes(q));
      if (n.ru.toLowerCase().includes(q) || n.en.toLowerCase().includes(q) || lovedHit) {
        addHit({
          type: "neighbor",
          filterKey: "neighbors",
          id: n.id,
          isNpc: !n.bond,
          name: isEn ? n.en : n.ru,
          sub: t("tabNeighbors"),
          img: n.img,
          round: true,
          done: false,
          query: isEn ? n.en : n.ru
        });
      }
    }
  }

  // Omnidex items
  if (window.OMNIDEX_DATA) {
    const seen = new Set();
    for (const [catId, sets] of Object.entries(window.OMNIDEX_DATA)) {
      if (!Array.isArray(sets)) continue;
      const catObj = categories.find(c => c.id === catId);
      const catLbl = catObj ? tr(catObj.name) : catId;
      for (const s of sets) {
        for (const it of s.items) {
          const [key, ruName, enName, imgPath] = it;
          if (seen.has(key)) continue;
          if (ruName.toLowerCase().includes(q) || enName.toLowerCase().includes(q)) {
            seen.add(key);
            addHit({
              type: "item",
              filterKey: catId,
              catId,
              setId: s.id,
              key,
              name: isEn ? enName : ruName,
              sub: catLbl,
              img: resolveImg(imgPath),
              done: !!state.owned[`col-${key}`]
            });
          }
        }
      }
    }
  }

  if (gsCatFilter !== "all" && !catCounts.has(gsCatFilter)) gsCatFilter = "all";
  const hits = (gsCatFilter === "all" ? allHits : allHits.filter(h => h.filterKey === gsCatFilter)).slice(0, 18);

  if (!allHits.length) {
    drop.innerHTML = `<div class="gs-empty">${esc(t("noGlobalResults"))}</div>`;
  } else {
    const tabLbl = (k) => {
      if (k === "all") return t("gsAll");
      if (k === "flowers") return t("tabFlowers");
      if (k === "neighbors") return t("tabNeighbors");
      const c = categories.find(x => x.id === k);
      return c ? tr(c.name) : k;
    };
    const tabsHtml = `<div class="gs-tabs">
      <button type="button" class="gs-tab${gsCatFilter === "all" ? " active" : ""}" data-gs-cat="all">${esc(tabLbl("all"))} (${allHits.length})</button>
      ${[...catCounts.entries()].map(([k, cnt]) => `<button type="button" class="gs-tab${gsCatFilter === k ? " active" : ""}" data-gs-cat="${esc(k)}">${esc(tabLbl(k))} (${cnt})</button>`).join("")}
    </div>`;
    drop.innerHTML = tabsHtml + hits.map((h, idx) => `
      <button type="button" class="gs-item" data-gs-idx="${idx}">
        <img class="gs-thumb${h.round ? " is-round" : ""}" src="${esc(h.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">
        <div class="gs-body">
          <div class="gs-name">${highlightMatch(h.name, q)}</div>
          <div class="gs-meta"><span>${esc(h.sub)}</span></div>
        </div>
        ${h.done ? `<span class="gs-done">✓</span>` : ""}
      </button>
    `).join("");
    drop.querySelectorAll("[data-gs-cat]").forEach(tb => {
      tb.onclick = (e) => {
        e.stopPropagation();
        gsCatFilter = tb.dataset.gsCat;
        runGlobalSearch(qRaw);
      };
    });
    drop.querySelectorAll("[data-gs-idx]").forEach(btn => {
      btn.onclick = () => {
        const h = hits[Number(btn.dataset.gsIdx)];
        drop.classList.add("hidden");
        document.getElementById("globalSearchInput").value = "";
        if (h.type === "item") {
          switchActiveTab(h.catId);
          openItemModal(h.catId, h.setId, h.key);
        } else if (h.type === "flower") {
          flowerQuery = h.query;
          switchActiveTab("flowers");
        } else if (h.type === "neighbor") {
          activeNeighborId = h.isNpc ? "" : h.id;
          neighborQuery = h.isNpc ? h.query : "";
          switchActiveTab("neighbors");
        }
      };
    });
  }
  drop.classList.remove("hidden");
}

const gsInput = document.getElementById("globalSearchInput");
const debouncedGlobalSearch = debounce(val => runGlobalSearch(val), 100);
gsInput.addEventListener("input", e => {
  if (!e.target.value.trim()) runGlobalSearch("");
  else debouncedGlobalSearch(e.target.value);
});
gsInput.addEventListener("focus", e => { if (e.target.value.trim()) runGlobalSearch(e.target.value); });
document.addEventListener("click", e => {
  if (!e.target.closest("#globalSearchWrap")) {
    document.getElementById("globalSearchResults").classList.add("hidden");
  }
});
document.getElementById("uploadAvatarBtn").onclick = () => document.getElementById("avatarFileInput").click();
document.getElementById("avatarFileInput").onchange = e => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (file) handleAvatarFile(file);
};
document.getElementById("resetAvatarBtn").onclick = () => {
  state.profile = { ...state.profile, avatar: "" };
  save();
  updateProfileUI();
  setProfileMessage(t("profileSaved"));
  setTimeout(() => setProfileMessage(""), 1800);
};
