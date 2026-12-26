let _gamesLoadPromise = null;
function loadGamesScript() {
  if (window.PPT_GAMES) return Promise.resolve(window.PPT_GAMES);
  if (_gamesLoadPromise) return _gamesLoadPromise;
  _gamesLoadPromise = new Promise(resolve => {
    const s = document.createElement("script");
    s.src = "data/games.js";
    s.async = true;
    s.onload = () => resolve(window.PPT_GAMES || null);
    s.onerror = () => {
      _gamesLoadPromise = null;
      s.remove();
      resolve(null);
    };
    document.head.appendChild(s);
  });
  return _gamesLoadPromise;
}

function mountGames(host) {
  if (!host || !window.PPT_GAMES) return;
  window.PPT_GAMES.mount(host, {
    getLang: () => language,
    esc,
    tr,
    resolveImg,
    renderCatIcon,
    flowerData,
    FLOWER_META,
    flowerIconUrl,
    getRecipeSteps,
    COLOR_SWATCH,
    getOmnidex: () => window.OMNIDEX_DATA,
    getItemDetails: () => window.ITEM_DETAILS,
    getNeighbors: () => window.NEIGHBORS_DATA,
    getCloud: () => cloud,
    getUser: () => currentUser,
    getProfile: () => state.profile || {},
    setProfileNick: nick => saveCardPrefs({ nick }),
    resolveAvatarUrl: (av, fav) => {
      if (typeof av === "string" && av.startsWith("preset:")) {
        const pid = av.slice(7);
        const found = AVATAR_PRESETS.find(x => x.id === pid);
        if (found && found.img) return found.img;
      }
      if (typeof fav === "string" && fav.trim()) {
        return `assets/neighbors/${fav.trim()}.webp`;
      }
      return "";
    }
  });
}

function renderGamesView() {
  const host = document.getElementById("content");
  if (!host) return;
  if (window.PPT_GAMES) {
    mountGames(host);
    return;
  }
  const loadingText = language === "en" ? "Loading mini-games…" : "Загрузка мини-игр…";
  host.innerHTML = `<section class="card" style="padding:36px 20px;text-align:center;color:var(--ink-muted)">${esc(loadingText)}</section>`;
  loadGamesScript().then(mod => {
    if (active !== "games") return;
    if (mod) {
      mountGames(host);
    } else {
      const errText = language === "en" ? "Failed to load mini-games." : "Не удалось загрузить мини-игры.";
      const retryText = language === "en" ? "Retry" : "Повторить";
      host.innerHTML = `<section class="card" style="padding:32px 20px;text-align:center;color:var(--ink-muted)"><p style="margin:0 0 12px">${esc(errText)}</p><button type="button" class="btn btn-primary" id="retryGamesLoadBtn">${esc(retryText)}</button></section>`;
      const rb = document.getElementById("retryGamesLoadBtn");
      if (rb) rb.onclick = () => renderGamesView();
    }
  });
}
