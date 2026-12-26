const modal = document.getElementById("accountModal");
document.getElementById("openAccountBtn").onclick = () => {
  const mv = document.getElementById("accMainView");
  const lv = document.getElementById("accLoginView");
  const dr = document.getElementById("avatarPickerDrawer");
  const at = document.getElementById("toggleAvatarPickerBtn");
  if (mv) mv.classList.remove("hidden");
  if (lv) lv.classList.add("hidden");
  if (dr) dr.classList.add("hidden");
  if (at) at.textContent = t("changeAvatarBtn");
  document.querySelectorAll("[data-srv-pick]").forEach(b => b.classList.toggle("active", b.dataset.srvPick === serverId));
  tickServerTimer();
  updateProfileUI();
  modal.classList.remove("hidden");
};
document.getElementById("closeAccountBtn").onclick = () => modal.classList.add("hidden");
modal.addEventListener("click", e => { if (e.target === modal) modal.classList.add("hidden"); });

const toggleAvatarDrawer = () => {
  const dr = document.getElementById("avatarPickerDrawer");
  const at = document.getElementById("toggleAvatarPickerBtn");
  if (!dr) return;
  const hiddenNow = dr.classList.toggle("hidden");
  if (at) at.textContent = hiddenNow ? t("changeAvatarBtn") : t("changeAvatarClose");
};
const avToggleBtn = document.getElementById("toggleAvatarPickerBtn");
if (avToggleBtn) avToggleBtn.onclick = toggleAvatarDrawer;
const avPreviewEl = document.getElementById("profilePreview");
if (avPreviewEl) avPreviewEl.onclick = toggleAvatarDrawer;
const openLoginBtn = document.getElementById("openLoginViewBtn");
if (openLoginBtn) openLoginBtn.onclick = () => {
  document.getElementById("accMainView")?.classList.add("hidden");
  document.getElementById("accLoginView")?.classList.remove("hidden");
};
const backProfBtn = document.getElementById("backToProfileBtn");
if (backProfBtn) backProfBtn.onclick = () => {
  document.getElementById("accLoginView")?.classList.add("hidden");
  document.getElementById("accMainView")?.classList.remove("hidden");
};
function closeTopbarSrvDrop() {
  const drop = document.getElementById("topbarSrvDrop");
  const btn = document.getElementById("topbarTimerBtn");
  if (drop) drop.classList.add("hidden");
  if (btn) btn.setAttribute("aria-expanded", "false");
}
const topbarTimerBtn = document.getElementById("topbarTimerBtn");
if (topbarTimerBtn) {
  topbarTimerBtn.onclick = e => {
    e.stopPropagation();
    const drop = document.getElementById("topbarSrvDrop");
    if (!drop) return;
    const willOpen = drop.classList.contains("hidden");
    drop.classList.toggle("hidden", !willOpen);
    topbarTimerBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
    if (willOpen) {
      document.querySelectorAll("[data-srv-pick]").forEach(b => {
        const isOn = b.dataset.srvPick === serverId;
        b.classList.toggle("active", isOn);
        if (b.getAttribute("role") === "menuitemradio") b.setAttribute("aria-checked", isOn ? "true" : "false");
      });
    }
  };
}
document.addEventListener("click", e => {
  if (!e.target.closest("#topbarTimerWrap")) closeTopbarSrvDrop();
});
document.querySelectorAll("[data-srv-pick]").forEach(btn => {
  btn.onclick = () => {
    serverId = btn.dataset.srvPick;
    localStorage.setItem("ppt_server", serverId);
    const sel = document.getElementById("serverSelect");
    if (sel) sel.value = serverId;
    document.querySelectorAll("[data-srv-pick]").forEach(b => {
      const isOn = b.dataset.srvPick === serverId;
      b.classList.toggle("active", isOn);
      if (b.getAttribute("role") === "menuitemradio") b.setAttribute("aria-checked", isOn ? "true" : "false");
    });
    closeTopbarSrvDrop();
    tickServerTimer();
    if (active === "creatures" && creaNow) renderContent();
  };
});

const saveNick = () => {
  const inp = document.getElementById("profileNickInput");
  const starInp = document.getElementById("profileStarInput");
  const galSel = document.getElementById("profileGalaxySelect");
  const plInp = document.getElementById("profilePlanetInput");
  saveCardPrefs({
    nick: (inp.value || "").trim().slice(0, 24),
    starCode: starInp ? (starInp.value || "").trim().slice(0, 24) : (state.profile?.starCode || ""),
    galaxy: galSel ? galSel.value : (state.profile?.galaxy || "hexia"),
    planetName: plInp ? (plInp.value || "").trim().slice(0, 24) : (state.profile?.planetName || "")
  });
  inp.value = state.profile.nick;
  if (starInp) starInp.value = state.profile.starCode;
  if (plInp) plInp.value = state.profile.planetName;
  setProfileMessage(t("profileSaved"));
  setTimeout(() => setProfileMessage(""), 1800);
};
document.getElementById("saveNickBtn").onclick = saveNick;
const profGalEl = document.getElementById("profileGalaxySelect");
if (profGalEl) profGalEl.onchange = e => saveCardPrefs({ galaxy: e.target.value });
const profPlanEl = document.getElementById("profilePlanetInput");
if (profPlanEl) {
  profPlanEl.addEventListener("change", e => saveCardPrefs({ planetName: e.target.value }));
  profPlanEl.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); saveNick(); } });
}
document.getElementById("profileNickInput").addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); saveNick(); }
});
document.getElementById("profileStarInput").addEventListener("keydown", e => {
  if (e.key === "Enter") { e.preventDefault(); saveNick(); }
});
