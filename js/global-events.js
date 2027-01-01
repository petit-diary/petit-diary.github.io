/* ----------------------------------------------------------
   Global Events
---------------------------------------------------------- */
setInterval(() => {
  if (document.hidden) return;
  if (skyAuto) applyTheme();
}, 30000);
document.addEventListener("visibilitychange", () => {
  document.documentElement.classList.toggle("page-hidden", document.hidden);
  if (!document.hidden) {
    tickServerTimer();
    if (skyAuto) applyTheme();
  }
});

document.getElementById("languageSelect").addEventListener("change", e => {
  language = e.target.value;
  localStorage.setItem("ppt_language", language);
  render();
});

window.addEventListener("storage", e => {
  if (e.key !== "ppt_state") return;
  const prevScrollY = window.scrollY || document.documentElement.scrollTop || 0;
  state = normalizeState(loadStoredState());
  renderStats();
  renderTabs();
  renderContent();
  window.scrollTo({ top: prevScrollY, behavior: "instant" });
});

/* Lock background page scrolling while any modal backdrop is open */
function lockModalScrollEvent(e) {
  const openBackdrop = document.querySelector(".modal-backdrop:not(.hidden)");
  if (!openBackdrop) return;
  const modal = e.target && e.target.closest ? e.target.closest(".modal") : null;
  if (!modal) {
    e.preventDefault();
    return;
  }
  let el = e.target;
  while (el && el !== openBackdrop) {
    const cs = getComputedStyle(el);
    if ((cs.overflowY === "auto" || cs.overflowY === "scroll") && el.scrollHeight > el.clientHeight) {
      return;
    }
    if (el === modal) break;
    el = el.parentElement;
  }
  e.preventDefault();
}
window.addEventListener("wheel", lockModalScrollEvent, { passive: false });
window.addEventListener("touchmove", lockModalScrollEvent, { passive: false });
