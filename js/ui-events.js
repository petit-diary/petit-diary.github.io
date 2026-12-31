const brandEl = document.querySelector(".brand");
const goHomeFromBrand = e => {
  if (isNewTabClick(e)) return;
  if (e && e.preventDefault) e.preventDefault();
  activeNeighborId = "";
  switchActiveTab("home");
  window.scrollTo({ top: 0, behavior: "smooth" });
};
if (brandEl) {
  brandEl.onclick = goHomeFromBrand;
  brandEl.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goHomeFromBrand(e); }
  });
}

const MOBILE_MENU_HINT_KEY = "petit_diary_menu_hint_v1";
const mobileMenuHintEl = document.getElementById("mobileMenuHint");
function dismissMobileMenuHint() {
  if (mobileMenuHintEl) mobileMenuHintEl.classList.add("hidden");
  try { localStorage.setItem(MOBILE_MENU_HINT_KEY, "1"); } catch {}
}
if (mobileMenuHintEl) {
  let seen = false;
  try { seen = Boolean(localStorage.getItem(MOBILE_MENU_HINT_KEY)); } catch {}
  if (!seen) mobileMenuHintEl.classList.remove("hidden");
  mobileMenuHintEl.onclick = () => {
    dismissMobileMenuHint();
    openMobileSidebar();
  };
}

document.getElementById("mobileNavBtn").onclick = () => {
  dismissMobileMenuHint();
  const sb = document.getElementById("sidebar");
  if (sb && sb.classList.contains("open")) closeMobileSidebar();
  else openMobileSidebar();
};
const mobileMenuFab = document.getElementById("mobileMenuFab");
if (mobileMenuFab) {
  mobileMenuFab.onclick = () => {
    dismissMobileMenuHint();
    const sb = document.getElementById("sidebar");
    if (sb && sb.classList.contains("open")) closeMobileSidebar();
    else openMobileSidebar();
  };
}
window.addEventListener("resize", () => {
  if (window.innerWidth > 900 && document.body.classList.contains("sidebar-open")) {
    closeMobileSidebar();
  }
  updateInstallCardText();
});
document.getElementById("sidebarBackdrop").onclick = closeMobileSidebar;
const closeSidebarBtn = document.getElementById("closeSidebarBtn");
if (closeSidebarBtn) closeSidebarBtn.onclick = closeMobileSidebar;
const phoneBackBtn = document.getElementById("phoneBackBtn");
if (phoneBackBtn) phoneBackBtn.onclick = goBackPhone;
const phoneHomeBtn = document.getElementById("phoneHomeBtn");
if (phoneHomeBtn) phoneHomeBtn.onclick = e => {
  if (isNewTabClick(e)) return;
  e.preventDefault();
  switchActiveTab("home");
};
const phoneEditBtn = document.getElementById("phoneEditBtn");
if (phoneEditBtn) phoneEditBtn.onclick = () => setPhoneEditMode(!phoneEditMode);

document.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    gsInput.focus();
    gsInput.select();
    return;
  }
  if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
    e.preventDefault();
    gsInput.focus();
    return;
  }
  if (e.key === "Escape") {
    if (phoneEditMode) setPhoneEditMode(false);
    closeMobileSidebar();
    closeTopbarSrvDrop();
    modal.classList.add("hidden");
    itemModal.classList.add("hidden");
    puzzlesModal.classList.add("hidden");
    shareCardModal.classList.add("hidden");
    document.getElementById("globalSearchResults").classList.add("hidden");
  }
});

window.addEventListener("popstate", e => {
  const route = (e.state && e.state.pptApp) ? e.state : parseLocationHash();
  _handlingPopstate = true;
  try {
    _appHistoryDepth = Math.max(0, _appHistoryDepth - 1);
    if (tabHistory.length) tabHistory.pop();
    activeNeighborId = route.neighborId || "";
    switchActiveTab(route.tab || "home", true);
  } finally {
    _handlingPopstate = false;
  }
});

window.addEventListener("hashchange", () => {
  const route = parseLocationHash();
  if (route.tab !== active || route.neighborId !== activeNeighborId) {
    activeNeighborId = route.neighborId || "";
    switchActiveTab(route.tab, true);
  }
});
