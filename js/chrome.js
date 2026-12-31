function syncServerPickButtons() {
  document.querySelectorAll("[data-srv-pick]").forEach(b => {
    const isOn = b.dataset.srvPick === serverId;
    b.classList.toggle("active", isOn);
    if (b.getAttribute("role") === "menuitemradio") b.setAttribute("aria-checked", isOn ? "true" : "false");
  });
}

function populateDaytimeSelects() {
  const startSel = document.getElementById("dayStartSelect");
  const endSel = document.getElementById("dayEndSelect");
  [startSel, endSel].forEach(sel => {
    if (!sel || sel.options.length > 0) return;
    for (let h = 0; h < 24; h++) {
      const opt = document.createElement("option");
      opt.value = String(h);
      opt.textContent = `${String(h).padStart(2, "0")}:00`;
      sel.appendChild(opt);
    }
  });
}

function syncDaytimeControls() {
  const startSel = document.getElementById("dayStartSelect");
  const endSel = document.getElementById("dayEndSelect");
  const resetBtn = document.getElementById("topbarDayReset");
  if (startSel) startSel.value = String(dayStartHour);
  if (endSel) endSel.value = String(dayEndHour);
  if (resetBtn) {
    resetBtn.classList.toggle("hidden", dayStartHour === DEFAULT_DAY_START && dayEndHour === DEFAULT_DAY_END);
  }
}

function setDaytimeHours(startH, endH) {
  const s = Number.isInteger(startH) && startH >= 0 && startH <= 23 ? startH : DEFAULT_DAY_START;
  const e = Number.isInteger(endH) && endH >= 0 && endH <= 23 ? endH : DEFAULT_DAY_END;
  dayStartHour = s;
  dayEndHour = e;
  localStorage.setItem("ppt_day_start", String(dayStartHour));
  localStorage.setItem("ppt_day_end", String(dayEndHour));
  syncDaytimeControls();
  tickServerTimer();
  if (active === "home" || active === "creatures") renderContent();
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
  const bSub = document.getElementById("brandSub"); if (bSub) bSub.textContent = t("Encyclopedia & tracker");
  const pt = document.getElementById("pageTitle"); if (pt) pt.textContent = t("Petit Diary");
  const ps = document.getElementById("pageSub"); if (ps) ps.textContent = t("Personal journal for Petit Planet collections, flowers, neighbors & Starsea");
  const kc = document.getElementById("kpiCollectedLabel"); if (kc) kc.textContent = t("Collected");
  const kp = document.getElementById("kpiPercentLabel"); if (kp) kp.textContent = t("Progress");
  const kh = document.getElementById("kpiHybridsLabel"); if (kh) kh.textContent = t("Hybrids");
  const mb = document.getElementById("mobileNavBtn"); if (mb) mb.setAttribute("aria-label", t("Menu"));
  const mfab = document.getElementById("mobileMenuFab"); if (mfab) mfab.setAttribute("aria-label", t("Menu"));
  const mfabLbl = document.getElementById("mobileMenuFabLabel"); if (mfabLbl) mfabLbl.textContent = t("Menu");
  const mhintTxt = document.getElementById("mobileMenuHintText"); if (mhintTxt) mhintTxt.textContent = t("All sections here");
  document.getElementById("accountModalTitle").textContent = t("Cloud sync");
  const pst = document.getElementById("profileSecTitle"); if (pst) pst.textContent = t("Profile");
  document.getElementById("profileNickInput").placeholder = t("Your nickname");
  document.getElementById("profileStarInput").placeholder = t("Star Code (optional)");
  document.getElementById("openShareCardBtn").textContent = t("Player card");
  document.getElementById("globalSearchInput").placeholder = t("Search site");
  document.getElementById("resetLabel").textContent = t("Reset in");
  const sl = document.getElementById("serverLabel"); if (sl) sl.textContent = t("Server");
  const srvSel = document.getElementById("serverSelect");
  if (srvSel) {
    srvSel.value = serverId;
    srvSel.options[0].textContent = t("Europe (UTC+1)");
    srvSel.options[1].textContent = t("Asia (UTC+8)");
    srvSel.options[2].textContent = t("America (UTC-5)");
  }
  const tsTitle = document.getElementById("topbarSrvTitle"); if (tsTitle) tsTitle.textContent = t("Server");
  const tsEu = document.getElementById("topSrvEu"); if (tsEu) tsEu.textContent = t("Europe (UTC+1)");
  const tsAsia = document.getElementById("topSrvAsia"); if (tsAsia) tsAsia.textContent = t("Asia (UTC+8)");
  const tsNa = document.getElementById("topSrvNa"); if (tsNa) tsNa.textContent = t("America (UTC-5)");
  syncServerPickButtons();
  const tdTitle = document.getElementById("topbarDayTitle"); if (tdTitle) tdTitle.textContent = t("Daytime");
  const tdReset = document.getElementById("topbarDayReset"); if (tdReset) tdReset.textContent = t("Reset");
  const dsSel = document.getElementById("dayStartSelect"); if (dsSel) dsSel.setAttribute("aria-label", t("Daytime start"));
  const deSel = document.getElementById("dayEndSelect"); if (deSel) deSel.setAttribute("aria-label", t("Daytime end"));
  populateDaytimeSelects();
  syncDaytimeControls();
  document.getElementById("shareCardTitle").textContent = t("Player card@@shareCardTitle");
  document.getElementById("downloadCardBtn").textContent = t("Download PNG");
  document.getElementById("copyCardTextBtn").textContent = t("Copy text");
  document.getElementById("saveNickBtn").textContent = t("Save");
  document.getElementById("uploadAvatarBtn").textContent = t("Upload custom");
  document.getElementById("resetAvatarBtn").textContent = t("Reset");
  document.getElementById("presetAvatarsLabel").textContent = t("Or pick a character");
  document.getElementById("authIntro").textContent = t("Sign in or create an account to sync across desktop and mobile");
  document.getElementById("emailLabel").textContent = t("Email address");
  document.getElementById("passwordLabel").textContent = t("Password");
  document.getElementById("authPassword").placeholder = t("Min. 6 characters");
  document.getElementById("signIn").textContent = t("Sign in");
  document.getElementById("signUp").textContent = t("Create account");
  const tabInEl = document.getElementById("authTabIn"); if (tabInEl) tabInEl.textContent = t("Sign in");
  const tabUpEl = document.getElementById("authTabUp"); if (tabUpEl) tabUpEl.textContent = t("Create account");
  const orEl = document.getElementById("authOrLabel"); if (orEl) orEl.textContent = t("or");
  const orEmailEl = document.getElementById("authOrEmailLabel"); if (orEmailEl) orEmailEl.textContent = t("or with email");
  const localHintEl = document.getElementById("localSyncHint"); if (localHintEl) localHintEl.textContent = t("Progress saves locally on your device without signing in — an account is only needed for cloud sync across devices.");
  const lssEl = document.getElementById("localSaveShort"); if (lssEl) lssEl.textContent = t("Progress saves locally without signing in");
  const olvEl = document.getElementById("openLoginViewBtn"); if (olvEl) olvEl.textContent = t("Sign in →");
  const btpEl = document.getElementById("backToProfileBtn"); if (btpEl) btpEl.textContent = t("← Back to profile");
  const snEl = document.getElementById("srvBtnNa"); if (snEl) snEl.textContent = t("America");
  const seEl = document.getElementById("srvBtnEu"); if (seEl) seEl.textContent = t("Europe");
  const saEl = document.getElementById("srvBtnAsia"); if (saEl) saEl.textContent = t("Asia");
  const avToggle = document.getElementById("toggleAvatarPickerBtn");
  const avDrawer = document.getElementById("avatarPickerDrawer");
  if (avToggle && avDrawer) avToggle.textContent = avDrawer.classList.contains("hidden") ? t("Change avatar ▾") : t("Hide avatars ▴");
  const magicEl = document.getElementById("signInMagic"); if (magicEl) magicEl.textContent = t("Sign in via email link (passwordless)");
  const genAuthEl = document.getElementById("genAuthPass"); if (genAuthEl) genAuthEl.textContent = t("Generate");
  const genNewEl = document.getElementById("genNewPass"); if (genNewEl) genNewEl.textContent = t("Generate");
  const chgBtnEl = document.getElementById("toggleChangePass"); if (chgBtnEl) chgBtnEl.textContent = t("Change password");
  const newPassLblEl = document.getElementById("newPassLabel"); if (newPassLblEl) newPassLblEl.textContent = t("New strong password");
  const newPassInpEl = document.getElementById("newPassword"); if (newPassInpEl) newPassInpEl.placeholder = t("Min. 8 characters");
  const saveNewEl = document.getElementById("saveNewPassBtn"); if (saveNewEl) saveNewEl.textContent = t("Update password");
  if (typeof refreshPassMeter === "function") {
    refreshPassMeter("authPassword", "passStrengthFill", "passStrengthText", "passStrengthTop");
    refreshPassMeter("newPassword", "newPassStrengthFill", "newPassStrengthText", "newPassStrengthTop");
  }
  document.getElementById("signOut").textContent = t("Sign out");
  document.getElementById("syncNow").textContent = t("Sync now");
  document.getElementById("authMessage").textContent = t("Email verification may be required after registration");
  document.getElementById("footerNote").textContent = t("Fan-made companion for Petit Planet. Not affiliated with HoYoverse.");
  const fclEl = document.getElementById("footerChangelogLink");
  if (fclEl) {
    fclEl.textContent = t("What's New");
    fclEl.onclick = e => {
      e.preventDefault();
      switchActiveTab("changelog");
      window.scrollTo({ top: 0, behavior: "instant" });
    };
  }
  const fsEl = document.getElementById("footerSourcesLink");
  if (fsEl) {
    fsEl.textContent = t("Sources");
    fsEl.onclick = e => {
      e.preventDefault();
      switchActiveTab("sources");
      window.scrollTo({ top: 0, behavior: "instant" });
    };
  }
  const fpEl = document.getElementById("footerPrivacyLink"); if (fpEl) fpEl.textContent = t("Privacy");
  const ftEl = document.getElementById("footerTermsLink"); if (ftEl) ftEl.textContent = t("Terms");
  if (typeof renderVisitCount === "function") renderVisitCount();
  const gLblEl = document.getElementById("signInGoogleLbl"); if (gLblEl) gLblEl.textContent = t("Continue with Google");
  applyTheme();
  updateAccountUI();
  if (typeof renderTopbarDailyUi === "function") renderTopbarDailyUi();
}
