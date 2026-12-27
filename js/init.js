initSkyScene();
const _initRoute = parseLocationHash();
active = _initRoute.tab;
if (_initRoute.neighborId) activeNeighborId = _initRoute.neighborId;
replaceAppHistory(active, activeNeighborId);
render();
tickServerTimer();
initCloud();
initVisitCounter();

// PWA Install button & Service Worker
let deferredInstallPrompt = null;
function isTauriApp() {
  return Boolean(window.__TAURI__ || window.__TAURI_INTERNALS__);
}
function isStandaloneApp() {
  return isTauriApp() || window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator.standalone === true;
}
const installWrap = document.getElementById("sidebarInstall");
const installBtn = document.getElementById("installAppBtn");
const installHintEl = document.getElementById("installHint");
if (installWrap && (!isMobileDevice() || isStandaloneApp())) installWrap.classList.add("hidden");
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (installWrap && isMobileDevice() && !isStandaloneApp()) installWrap.classList.remove("hidden");
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  if (installWrap) installWrap.classList.add("hidden");
});
if (installBtn) {
  installBtn.onclick = async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch {}
      deferredInstallPrompt = null;
      return;
    }
    if (!installHintEl) return;
    renderInstallHint();
    installHintEl.classList.toggle("hidden");
  };
}
if (!isTauriApp() && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}
