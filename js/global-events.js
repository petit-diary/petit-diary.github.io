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

/* Back-to-top button & mobile topbar auto-hide on scroll */
(function () {
  const scrollBtn = document.getElementById("scrollTopBtn");
  const topbar = document.querySelector(".topbar");
  if (!scrollBtn && !topbar) return;

  if (scrollBtn) {
    scrollBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  let lastY = window.scrollY || 0;
  let ticking = false;

  const hasOpenTopbarMenu = () => {
    if (!topbar) return false;
    if (topbar.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return true;
    const srv = document.getElementById("topbarSrvDrop");
    if (srv && !srv.classList.contains("hidden")) return true;
    const daily = document.getElementById("topbarDailyDrop");
    if (daily && !daily.classList.contains("hidden")) return true;
    const gs = document.getElementById("globalSearchResults");
    if (gs && !gs.classList.contains("hidden")) return true;
    return false;
  };

  const updateScrollUI = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY || document.documentElement.scrollTop || 0);
    if (scrollBtn) {
      scrollBtn.classList.toggle("is-visible", y > 450);
    }
    if (topbar) {
      const isMobile = window.innerWidth <= 900;
      if (!isMobile || y < 80 || hasOpenTopbarMenu() || document.body.classList.contains("sidebar-open")) {
        topbar.classList.remove("is-scroll-hidden");
      } else {
        const delta = y - lastY;
        if (y > 140 && delta > 12) {
          topbar.classList.add("is-scroll-hidden");
        } else if (delta < -8) {
          topbar.classList.remove("is-scroll-hidden");
        }
      }
    }
    lastY = y;
  };

  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateScrollUI);
    }
  }, { passive: true });
  window.addEventListener("resize", updateScrollUI, { passive: true });
  updateScrollUI();
})();
