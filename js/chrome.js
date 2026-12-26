function syncServerPickButtons() {
  document.querySelectorAll("[data-srv-pick]").forEach(b => {
    const isOn = b.dataset.srvPick === serverId;
    b.classList.toggle("active", isOn);
    if (b.getAttribute("role") === "menuitemradio") b.setAttribute("aria-checked", isOn ? "true" : "false");
  });
}

function setServerChoice(id) {
  serverId = id;
  localStorage.setItem("ppt_server", serverId);
  const sel = document.getElementById("serverSelect");
  if (sel) sel.value = serverId;
  syncServerPickButtons();
  tickServerTimer();
  if (active === "creatures" && creaNow) renderContent();
}

function applyChromeText() {
  document.documentElement.lang = language;
  document.getElementById("languageSelect").value = language;
  const bSub = document.getElementById("brandSub"); if (bSub) bSub.textContent = t("brandSub");
  const pt = document.getElementById("pageTitle"); if (pt) pt.textContent = t("pageTitle");
  const ps = document.getElementById("pageSub"); if (ps) ps.textContent = t("pageSub");
  const kc = document.getElementById("kpiCollectedLabel"); if (kc) kc.textContent = t("kpiCollected");
  const kp = document.getElementById("kpiPercentLabel"); if (kp) kp.textContent = t("kpiPercent");
  const kh = document.getElementById("kpiHybridsLabel"); if (kh) kh.textContent = t("kpiHybrids");
  const mb = document.getElementById("mobileNavBtn"); if (mb) mb.setAttribute("aria-label", t("menuLabel"));
  document.getElementById("accountModalTitle").textContent = t("modalTitle");
  const pst = document.getElementById("profileSecTitle"); if (pst) pst.textContent = t("profileTitle");
  document.getElementById("profileNickInput").placeholder = t("nickPlaceholder");
  document.getElementById("profileStarInput").placeholder = t("starCodePlaceholder");
  document.getElementById("openShareCardBtn").textContent = t("shareCardBtn");
  document.getElementById("globalSearchInput").placeholder = t("searchGlobalPlaceholder");
  document.getElementById("resetLabel").textContent = t("resetIn");
  const sl = document.getElementById("serverLabel"); if (sl) sl.textContent = t("serverLabel");
  const srvSel = document.getElementById("serverSelect");
  if (srvSel) {
    srvSel.value = serverId;
    srvSel.options[0].textContent = t("serverEu");
    srvSel.options[1].textContent = t("serverAsia");
    srvSel.options[2].textContent = t("serverNa");
  }
  const tsTitle = document.getElementById("topbarSrvTitle"); if (tsTitle) tsTitle.textContent = t("serverLabel");
  const tsEu = document.getElementById("topSrvEu"); if (tsEu) tsEu.textContent = t("serverEu");
  const tsAsia = document.getElementById("topSrvAsia"); if (tsAsia) tsAsia.textContent = t("serverAsia");
  const tsNa = document.getElementById("topSrvNa"); if (tsNa) tsNa.textContent = t("serverNa");
  syncServerPickButtons();
  document.getElementById("shareCardTitle").textContent = t("shareCardTitle");
  document.getElementById("downloadCardBtn").textContent = t("downloadPng");
  document.getElementById("copyCardTextBtn").textContent = t("copyText");
  document.getElementById("saveNickBtn").textContent = t("saveNick");
  document.getElementById("uploadAvatarBtn").textContent = t("uploadAvatar");
  document.getElementById("resetAvatarBtn").textContent = t("resetAvatar");
  document.getElementById("presetAvatarsLabel").textContent = t("presetAvatars");
  document.getElementById("authIntro").textContent = t("authIntro");
  document.getElementById("emailLabel").textContent = t("email");
  document.getElementById("passwordLabel").textContent = t("password");
  document.getElementById("authPassword").placeholder = t("passwordPlaceholder");
  document.getElementById("signIn").textContent = t("signIn");
  document.getElementById("signUp").textContent = t("signUp");
  const tabInEl = document.getElementById("authTabIn"); if (tabInEl) tabInEl.textContent = t("signIn");
  const tabUpEl = document.getElementById("authTabUp"); if (tabUpEl) tabUpEl.textContent = t("signUp");
  const orEl = document.getElementById("authOrLabel"); if (orEl) orEl.textContent = t("authOrLabel");
  const orEmailEl = document.getElementById("authOrEmailLabel"); if (orEmailEl) orEmailEl.textContent = t("authOrEmailLabel");
  const localHintEl = document.getElementById("localSyncHint"); if (localHintEl) localHintEl.textContent = t("localSyncHint");
  const lssEl = document.getElementById("localSaveShort"); if (lssEl) lssEl.textContent = t("localSaveShort");
  const olvEl = document.getElementById("openLoginViewBtn"); if (olvEl) olvEl.textContent = t("openLoginBtn");
  const btpEl = document.getElementById("backToProfileBtn"); if (btpEl) btpEl.textContent = t("backToProfileBtn");
  const snEl = document.getElementById("srvBtnNa"); if (snEl) snEl.textContent = t("srvNaShort");
  const seEl = document.getElementById("srvBtnEu"); if (seEl) seEl.textContent = t("srvEuShort");
  const saEl = document.getElementById("srvBtnAsia"); if (saEl) saEl.textContent = t("srvAsiaShort");
  const avToggle = document.getElementById("toggleAvatarPickerBtn");
  const avDrawer = document.getElementById("avatarPickerDrawer");
  if (avToggle && avDrawer) avToggle.textContent = avDrawer.classList.contains("hidden") ? t("changeAvatarBtn") : t("changeAvatarClose");
  const magicEl = document.getElementById("signInMagic"); if (magicEl) magicEl.textContent = t("authMagicBtn");
  const genAuthEl = document.getElementById("genAuthPass"); if (genAuthEl) genAuthEl.textContent = t("passGenBtn");
  const genNewEl = document.getElementById("genNewPass"); if (genNewEl) genNewEl.textContent = t("passGenBtn");
  const chgBtnEl = document.getElementById("toggleChangePass"); if (chgBtnEl) chgBtnEl.textContent = t("changePassBtn");
  const newPassLblEl = document.getElementById("newPassLabel"); if (newPassLblEl) newPassLblEl.textContent = t("newPassLabel");
  const newPassInpEl = document.getElementById("newPassword"); if (newPassInpEl) newPassInpEl.placeholder = t("newPassPlaceholder");
  const saveNewEl = document.getElementById("saveNewPassBtn"); if (saveNewEl) saveNewEl.textContent = t("saveNewPassBtn");
  if (typeof refreshPassMeter === "function") {
    refreshPassMeter("authPassword", "passStrengthFill", "passStrengthText", "passStrengthTop");
    refreshPassMeter("newPassword", "newPassStrengthFill", "newPassStrengthText", "newPassStrengthTop");
  }
  document.getElementById("signOut").textContent = t("signOut");
  document.getElementById("syncNow").textContent = t("syncNow");
  document.getElementById("authMessage").textContent = t("authDefaultNote");
  document.getElementById("footerNote").textContent = t("footerNote");
  const fpEl = document.getElementById("footerPrivacyLink"); if (fpEl) fpEl.textContent = t("footerPrivacy");
  const gLblEl = document.getElementById("signInGoogleLbl"); if (gLblEl) gLblEl.textContent = t("signInGoogleLbl");
  applyTheme();
  updateAccountUI();
}
