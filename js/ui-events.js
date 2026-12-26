const brandEl = document.querySelector(".brand");
const goHomeFromBrand = () => {
  activeNeighborId = "";
  switchActiveTab("home");
  window.scrollTo({ top: 0, behavior: "smooth" });
};
if (brandEl) {
  brandEl.onclick = goHomeFromBrand;
  brandEl.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goHomeFromBrand(); }
  });
}

document.getElementById("mobileNavBtn").onclick = () => {
  const sb = document.getElementById("sidebar");
  if (sb && sb.classList.contains("open")) closeMobileSidebar();
  else openMobileSidebar();
};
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
if (phoneHomeBtn) phoneHomeBtn.onclick = () => switchActiveTab("home");
const phoneEditBtn = document.getElementById("phoneEditBtn");
if (phoneEditBtn) phoneEditBtn.onclick = () => {
  phoneEditMode = !phoneEditMode;
  phonePickedId = "";
  phoneDragId = "";
  renderTabs();
};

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
    if (phoneEditMode) {
      phoneEditMode = false;
      phonePickedId = "";
      phoneDragId = "";
      renderTabs();
    }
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
  if (!e.state || !e.state.pptApp) return;
  _handlingPopstate = true;
  try {
    _appHistoryDepth = Math.max(0, _appHistoryDepth - 1);
    if (tabHistory.length) tabHistory.pop();
    activeNeighborId = e.state.neighborId || "";
    switchActiveTab(e.state.tab || "home", true);
  } finally {
    _handlingPopstate = false;
  }
});
