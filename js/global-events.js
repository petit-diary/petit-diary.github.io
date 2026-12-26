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
