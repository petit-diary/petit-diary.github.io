/* ----------------------------------------------------------
   Supabase Cloud Sync
---------------------------------------------------------- */
function setCloudStatus(msg, mode) {
  const el = document.getElementById("cloudStatus");
  const mini = document.getElementById("footerCloudMini");
  const dot = document.getElementById("headerDot");
  if (el) el.textContent = msg;
  if (mini) mini.textContent = currentUser ? msg : "";
  if (dot) {
    dot.classList.remove("online", "syncing");
    if (currentUser) {
      dot.classList.add("online");
    } else {
      if (mode === "online") dot.classList.add("online");
      if (mode === "syncing") dot.classList.add("syncing");
    }
  }
}

function setAuthMessage(msg) {
  const el = document.getElementById("authMessage");
  if (el) el.textContent = msg;
}

function setProfileMessage(msg) {
  const el = document.getElementById("profileMsg");
  if (el) el.textContent = msg;
}

function flashProfileSaved() {
  setProfileMessage(t("Saved"));
  setTimeout(() => setProfileMessage(""), 1800);
}

function applyProfileAvatar(avatar) {
  state.profile = { ...state.profile, avatar };
  save();
  updateProfileUI();
  flashProfileSaved();
}

function updateProfileUI() {
  const prof = state.profile || { nick: "", avatar: "" };
  const avSrc = resolveAvatarSrc(prof.avatar);

  const headerWrap = document.getElementById("headerAvatarWrap");
  if (headerWrap) {
    headerWrap.innerHTML = avSrc
      ? `<img class="account-avatar" src="${esc(avSrc)}" alt="" decoding="async" referrerpolicy="no-referrer">`
      : DEFAULT_CLOUD_ICON_SVG;
  }

  const headerText = document.getElementById("headerAccountText");
  if (headerText) {
    headerText.textContent = prof.nick ? prof.nick : (currentUser ? t("Synced") : t("Account"));
  }

  const preview = document.getElementById("profilePreview");
  if (preview) {
    preview.innerHTML = avSrc
      ? `<img src="${esc(avSrc)}" alt="" decoding="async" referrerpolicy="no-referrer">`
      : DEFAULT_PROFILE_ICON_SVG;
  }

  const nickInput = document.getElementById("profileNickInput");
  if (nickInput && document.activeElement !== nickInput) {
    nickInput.value = prof.nick;
  }

  const starInput = document.getElementById("profileStarInput");
  if (starInput && document.activeElement !== starInput) {
    starInput.value = prof.starCode || "";
  }

  const pGal = document.getElementById("profileGalaxySelect");
  if (pGal) {
    pGal.value = prof.galaxy === "taffeh" ? "taffeh" : "hexia";
    const oh = document.getElementById("profOptHexia"); if (oh) oh.textContent = t("Hexia Galaxy");
    const ot = document.getElementById("profOptTaffeh"); if (ot) ot.textContent = t("Taffeh Galaxy");
  }
  const pPlan = document.getElementById("profilePlanetInput");
  if (pPlan) {
    pPlan.placeholder = t("Planet name");
    if (document.activeElement !== pPlan) pPlan.value = prof.planetName || "";
  }

  const resetBtn = document.getElementById("resetAvatarBtn");
  if (resetBtn) resetBtn.classList.toggle("hidden", !prof.avatar);

  const grid = document.getElementById("avatarPresetGrid");
  if (grid) {
    grid.innerHTML = AVATAR_PRESETS.filter(p => !p.easter).map(p => {
      const src = p.local ? p.img : resolveImg(p.img);
      const label = language === "en" ? p.en : p.ru;
      const isActive = prof.avatar === `preset:${p.id}`;
      return `<button type="button" class="avatar-opt${p.easter ? " is-easter" : ""}${isActive ? " active" : ""}" data-preset-av="${esc(p.id)}" title="${esc(label)}" aria-label="${esc(label)}"><img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"></button>`;
    }).join("");
    grid.querySelectorAll("[data-preset-av]").forEach(btn => {
      btn.onclick = () => applyProfileAvatar(`preset:${btn.dataset.presetAv}`);
    });
  }
}

function handleAvatarFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 128;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        let dataUrl = canvas.toDataURL("image/webp", 0.82);
        if (!dataUrl.startsWith("data:image/webp")) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        }
        if (dataUrl.length > 40000) {
          dataUrl = canvas.toDataURL("image/jpeg", 0.65);
        }
        if (dataUrl.length > 50000) {
          setProfileMessage(t("Image is too large"));
          return;
        }
        applyProfileAvatar(dataUrl);
      } catch {
        setProfileMessage(t("Could not load the image"));
      }
    };
    img.onerror = () => setProfileMessage(t("Could not load the image"));
    img.src = reader.result;
  };
  reader.onerror = () => setProfileMessage(t("Could not load the image"));
  reader.readAsDataURL(file);
}

function updateAccountUI() {
  const mainView = document.getElementById("accMainView");
  const loginView = document.getElementById("accLoginView");
  const outBar = document.getElementById("accSignedOutBar");
  const signed = document.getElementById("signedIn");
  const badge = document.getElementById("accountBadge");
  const dot = document.getElementById("headerDot");

  if (dot) {
    if (currentUser) {
      dot.classList.remove("syncing");
      dot.classList.add("online");
    } else {
      dot.classList.remove("online", "syncing");
    }
  }

  if (currentUser) {
    if (mainView) mainView.classList.remove("hidden");
    if (loginView) loginView.classList.add("hidden");
    if (outBar) outBar.classList.add("hidden");
    if (signed) signed.classList.remove("hidden");
    badge.textContent = t("Connected");
    badge.classList.add("tag-accent");
    document.getElementById("signedEmail").textContent = t("Signed in as {email}", { email: currentUser.email });
  } else {
    if (outBar) outBar.classList.remove("hidden");
    if (signed) signed.classList.add("hidden");
    badge.textContent = t("Not signed in");
    badge.classList.remove("tag-accent");
  }
  updateProfileUI();
}

let cloudDirty = false;
let cloudSaveInFlight = false;
let cloudSyncInFlight = false;
let cloudRetryTimer = null;
let syncedUserId = null;
let cloudListenersBound = false;
let lastCloudPullAt = 0;
let currentAccessToken = "";

function hasUserProgress(s) {
  if (!s || typeof s !== "object") return false;
  const mapKeys = ["owned", "wish", "donated", "stars", "diyLearned", "usedCodes", "custom", "harvests", "neighbors", "residents", "achStages"];
  for (const k of mapKeys) {
    if (s[k] && typeof s[k] === "object" && Object.keys(s[k]).length > 0) return true;
  }
  if (s.daily && typeof s.daily === "object") {
    if (s.daily.checked && typeof s.daily.checked === "object" && Object.keys(s.daily.checked).length > 0) return true;
    if (Array.isArray(s.daily.custom) && s.daily.custom.length > 0) return true;
    if (s.daily.hidden && typeof s.daily.hidden === "object" && Object.keys(s.daily.hidden).length > 0) return true;
  }
  if (Array.isArray(s.favNeighbors) && s.favNeighbors.length > 0) return true;
  const p = s.profile;
  if (p && typeof p === "object") {
    if (p.nick || p.avatar || p.starCode || p.planetName) return true;
  }
  return false;
}

async function syncFromCloud() {
  if (!cloud || !currentUser || cloudSyncInFlight) return;
  cloudSyncInFlight = true;
  try {
    if (cloudDirty) await syncToCloud();
    setCloudStatus(t("Loading collection"), "syncing");
    const { data, error } = await cloud.from("tracker_data").select("data").eq("user_id", currentUser.id).maybeSingle();
    if (error) { setCloudStatus(t("Load error: ") + error.message, ""); return; }
    if (data?.data) {
      const remoteState = normalizeState(data.data);
      if (!hasUserProgress(remoteState) && hasUserProgress(state)) {
        await syncToCloud();
      } else {
        const unchanged = JSON.stringify(remoteState) === JSON.stringify(state);
        if (!unchanged) {
          applyingRemote = true;
          const prevScrollY = window.scrollY || document.documentElement.scrollTop || 0;
          state = remoteState;
          if (!active) active = "home";
          try { localStorage.setItem("ppt_state", JSON.stringify(state)); } catch {}
          render();
          window.scrollTo({ top: prevScrollY, behavior: "instant" });
          applyingRemote = false;
        }
        setCloudStatus(t("Synced@@cloudSynced") + " · " + new Date().toLocaleTimeString(), "online");
      }
    } else if (hasUserProgress(state)) {
      await syncToCloud();
    } else {
      setCloudStatus(t("Synced@@cloudSynced") + " · " + new Date().toLocaleTimeString(), "online");
    }
    syncedUserId = currentUser.id;
    lastCloudPullAt = Date.now();
  } finally {
    cloudSyncInFlight = false;
  }
}

function flushCloudSaveOnLeave() {
  if (!cloudDirty || !currentUser) return;
  clearTimeout(saveTimer);
  clearTimeout(cloudRetryTimer);
  cloudRetryTimer = null;
  const body = JSON.stringify({ user_id: currentUser.id, data: state, updated_at: new Date().toISOString() });
  if (currentAccessToken && body.length <= 60000 && typeof SUPABASE_URL === "string" && typeof SUPABASE_KEY === "string") {
    cloudDirty = false;
    try {
      fetch(`${SUPABASE_URL}/rest/v1/tracker_data?on_conflict=user_id`, {
        method: "POST",
        keepalive: true,
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${currentAccessToken}`,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal"
        },
        body
      }).then(res => {
        if (!res.ok) cloudDirty = true;
      }).catch(() => {
        cloudDirty = true;
      });
      return;
    } catch {
      cloudDirty = true;
    }
  }
  syncToCloud();
}

async function syncToCloud() {
  if (!cloud || !currentUser) return;
  clearTimeout(saveTimer);
  clearTimeout(cloudRetryTimer);
  cloudRetryTimer = null;
  if (cloudSaveInFlight) {
    cloudDirty = true;
    return;
  }
  cloudSaveInFlight = true;
  cloudDirty = false;
  try {
    setCloudStatus(t("Pending sync"), "syncing");
    const payload = { user_id: currentUser.id, data: state, updated_at: new Date().toISOString() };
    const { error } = await cloud.from("tracker_data").upsert(payload, { onConflict: "user_id" });
    if (error) {
      cloudDirty = true;
      setCloudStatus(t("Save error: ") + error.message, "");
      if (currentUser) {
        cloudRetryTimer = setTimeout(() => {
          if (cloudDirty && currentUser) syncToCloud();
        }, 5000);
      }
    } else {
      setCloudStatus(t("Saved") + " · " + new Date().toLocaleTimeString(), "online");
    }
  } finally {
    cloudSaveInFlight = false;
    if (cloudDirty && currentUser) syncToCloud();
  }
}

function queueCloudSave() {
  if (!currentUser || applyingRemote) return;
  cloudDirty = true;
  clearTimeout(saveTimer);
  setCloudStatus(t("Pending sync"), "syncing");
  saveTimer = setTimeout(syncToCloud, 700);
}

async function initCloud() {
  await loadSupabaseSdk();
  if (!cloud) { setCloudStatus(t("Supabase SDK unavailable, local save active"), ""); return; }
  setCloudStatus(t("Ready to sign in"), "");

  if (!cloudListenersBound) {
    cloudListenersBound = true;
    const maybePullOnReturn = () => {
      if (currentUser && !cloudDirty && !cloudSaveInFlight && !cloudSyncInFlight && Date.now() - lastCloudPullAt > 5000) {
        syncFromCloud();
      }
    };
    window.addEventListener("online", () => {
      if (cloudDirty && currentUser) syncToCloud();
      else maybePullOnReturn();
    });
    window.addEventListener("focus", maybePullOnReturn);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && cloudDirty && currentUser) flushCloudSaveOnLeave();
      else if (document.visibilityState === "visible") maybePullOnReturn();
    });
    window.addEventListener("pagehide", () => {
      if (cloudDirty && currentUser) flushCloudSaveOnLeave();
    });
  }

  const { data: { session } } = await cloud.auth.getSession();
  currentUser = session?.user || null;
  currentAccessToken = session?.access_token || "";
  updateAccountUI();
  if (currentUser) await syncFromCloud();

  cloud.auth.onAuthStateChange(async (event, session) => {
    currentUser = session?.user || null;
    currentAccessToken = session?.access_token || "";
    updateAccountUI();
    if (currentUser) {
      if (currentUser.id !== syncedUserId) {
        await syncFromCloud();
      }
    } else {
      syncedUserId = null;
      lastCloudPullAt = 0;
      cloudDirty = false;
      clearTimeout(saveTimer);
      clearTimeout(cloudRetryTimer);
      cloudRetryTimer = null;
      setCloudStatus(t("Signed out, local copy remains in this browser"), "");
    }
  });

  let _lastAuthActionAt = 0;
  let _lastOtpAt = 0;
  document.getElementById("signIn").onclick = async () => {
    const now = Date.now();
    if (now - _lastAuthActionAt < 3000) return;
    const email = document.getElementById("authEmail").value.trim();
    const pwEl = document.getElementById("authPassword");
    const password = pwEl.value;
    if (!email || !password) return setAuthMessage(t("Enter your email and password"));
    _lastAuthActionAt = now;
    setAuthMessage(t("Signing in"));
    const { error } = await cloud.auth.signInWithPassword({ email, password });
    if (!error) {
      pwEl.value = "";
      pwEl.type = "password";
    }
    setAuthMessage(error ? error.message : t("Signed in"));
  };
  document.getElementById("signUp").onclick = async () => {
    const now = Date.now();
    if (now - _lastAuthActionAt < 3000) return;
    const email = document.getElementById("authEmail").value.trim();
    const pwEl = document.getElementById("authPassword");
    const password = pwEl.value;
    if (!email || password.length < 6) return setAuthMessage(t("Password must be at least 6 characters"));
    _lastAuthActionAt = now;
    setAuthMessage(t("Creating account"));
    const { data, error } = await cloud.auth.signUp({ email, password });
    if (!error) {
      pwEl.value = "";
      pwEl.type = "password";
    }
    setAuthMessage(error ? error.message : (data.session ? t("Account created") : t("Account created. Confirm your email, then sign in")));
  };
  document.getElementById("signInMagic").onclick = async () => {
    const now = Date.now();
    if (now - _lastOtpAt < 15000) return;
    const email = document.getElementById("authEmail").value.trim();
    if (!email) return setAuthMessage(t("Enter your email address"));
    _lastOtpAt = now;
    setAuthMessage(t("Sending sign-in link…"));
    const opts = location.protocol.startsWith("http")
      ? { emailRedirectTo: location.origin + location.pathname }
      : undefined;
    const { error } = await cloud.auth.signInWithOtp({ email, options: opts });
    setAuthMessage(error ? error.message : t("Sign-in link sent to your email"));
  };
  const chgForm = document.getElementById("changePassBox");
  const chgMsg = document.getElementById("changePassMsg");
  document.getElementById("toggleChangePass").onclick = () => {
    const open = chgForm.classList.toggle("hidden");
    if (open) {
      document.getElementById("newPassword").value = "";
      document.getElementById("newPassword").type = "password";
      if (chgMsg) chgMsg.textContent = "";
      refreshPassMeter("newPassword", "newPassStrengthFill", "newPassStrengthText", "newPassStrengthTop");
    }
  };
  chgForm.onsubmit = async (e) => {
    e.preventDefault();
    const npEl = document.getElementById("newPassword");
    const newPassword = npEl.value;
    if (newPassword.length < 6) {
      if (chgMsg) chgMsg.textContent = t("Password must be at least 6 characters");
      return;
    }
    if (chgMsg) chgMsg.textContent = t("Updating password…");
    const { error } = await cloud.auth.updateUser({ password: newPassword });
    if (!error) {
      npEl.value = "";
      npEl.type = "password";
      refreshPassMeter("newPassword", "newPassStrengthFill", "newPassStrengthText", "newPassStrengthTop");
    }
    if (chgMsg) chgMsg.textContent = error ? error.message : t("Password updated");
  };
  const signInWithProvider = async (provider) => {
    if (!location.protocol.startsWith("http")) return setAuthMessage(t("Google sign-in works on the live https:// site"));
    setAuthMessage(t("Signing in"));
    const { error } = await cloud.auth.signInWithOAuth({
      provider,
      options: { redirectTo: location.origin + location.pathname }
    });
    if (error) setAuthMessage(error.message);
  };
  const gBtn = document.getElementById("signInGoogle");
  if (gBtn) gBtn.onclick = () => signInWithProvider("google");

  document.getElementById("signOut").onclick = async () => { await cloud.auth.signOut(); };
  document.getElementById("syncNow").onclick = syncToCloud;
}

/* Password UI helpers (independent of SDK load) */
let authMode = "signin";
function generateStrongPassword(len = 14) {
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const syms = "!@#$%&*-_";
  const all = lower + upper + digits + syms;
  const pick = (str) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return str[arr[0] % str.length];
  };
  const chars = [pick(lower), pick(upper), pick(digits), pick(syms)];
  while (chars.length < len) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    const j = arr[0] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

function evalPasswordStrength(pw) {
  if (!pw) return { score: 0, pct: 0, cls: "", label: "" };
  const commonWeak = /^(123456|12345678|password|qwerty|111111|admin|petit|planet|abc123)/i.test(pw);
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^a-zA-Z0-9]/.test(pw)) score++;
  if (commonWeak || pw.length < 7) {
    return { score: 1, pct: 33, cls: "weak", label: t("Weak — browser may warn") };
  }
  if (score >= 4 && pw.length >= 10) {
    return { score: 3, pct: 100, cls: "strong", label: t("Strong") };
  }
  if (score >= 2) {
    return { score: 2, pct: 66, cls: "medium", label: t("Medium") };
  }
  return { score: 1, pct: 33, cls: "weak", label: t("Weak — browser may warn") };
}

function refreshPassMeter(inputId, fillId, textId, topId) {
  const inp = document.getElementById(inputId);
  const fill = document.getElementById(fillId);
  const txt = document.getElementById(textId);
  const top = document.getElementById(topId);
  if (!inp || !fill || !txt || !top) return;
  const st = evalPasswordStrength(inp.value);
  fill.style.width = st.pct + "%";
  fill.className = st.cls;
  top.className = "pass-strength-top" + (st.cls ? " " + st.cls : "");
  txt.textContent = st.label;
}

function setAuthMode(mode) {
  authMode = mode === "signup" ? "signup" : "signin";
  const isUp = authMode === "signup";
  const tabIn = document.getElementById("authTabIn");
  const tabUp = document.getElementById("authTabUp");
  const pw = document.getElementById("authPassword");
  const strRow = document.getElementById("passStrengthRow");
  const bIn = document.getElementById("signIn");
  const bUp = document.getElementById("signUp");
  if (tabIn) { tabIn.classList.toggle("active", !isUp); tabIn.setAttribute("aria-selected", String(!isUp)); }
  if (tabUp) { tabUp.classList.toggle("active", isUp); tabUp.setAttribute("aria-selected", String(isUp)); }
  if (pw) pw.setAttribute("autocomplete", isUp ? "new-password" : "current-password");
  if (strRow) strRow.classList.toggle("hidden", !isUp);
  if (bIn) { bIn.classList.toggle("hidden", isUp); bIn.type = isUp ? "button" : "submit"; }
  if (bUp) { bUp.classList.toggle("hidden", !isUp); bUp.type = isUp ? "submit" : "button"; }
  if (isUp) refreshPassMeter("authPassword", "passStrengthFill", "passStrengthText", "passStrengthTop");
}

function bindAuthUiHelpers() {
  const tabIn = document.getElementById("authTabIn");
  const tabUp = document.getElementById("authTabUp");
  if (tabIn) tabIn.onclick = () => setAuthMode("signin");
  if (tabUp) tabUp.onclick = () => setAuthMode("signup");
  const form = document.getElementById("authForm");
  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const targetBtn = document.getElementById(authMode === "signup" ? "signUp" : "signIn");
      if (targetBtn && typeof targetBtn.onclick === "function") targetBtn.onclick();
    };
  }
  const bindEye = (btnId, inpId) => {
    const b = document.getElementById(btnId);
    const i = document.getElementById(inpId);
    if (!b || !i) return;
    b.onclick = () => { i.type = i.type === "password" ? "text" : "password"; };
  };
  bindEye("toggleAuthPass", "authPassword");
  bindEye("toggleNewPass", "newPassword");

  const bindGen = (btnId, inpId, fillId, textId, topId, msgId) => {
    const b = document.getElementById(btnId);
    const i = document.getElementById(inpId);
    if (!b || !i) return;
    b.onclick = () => {
      const pw = generateStrongPassword(14);
      i.value = pw;
      i.type = "text";
      refreshPassMeter(inpId, fillId, textId, topId);
      navigator.clipboard?.writeText(pw).catch(() => {});
      const m = msgId ? document.getElementById(msgId) : null;
      if (m) m.textContent = t("Strong password filled & copied");
    };
  };
  bindGen("genAuthPass", "authPassword", "passStrengthFill", "passStrengthText", "passStrengthTop", "authMessage");
  bindGen("genNewPass", "newPassword", "newPassStrengthFill", "newPassStrengthText", "newPassStrengthTop", "changePassMsg");

  const ap = document.getElementById("authPassword");
  if (ap) ap.addEventListener("input", () => {
    if (authMode === "signup") refreshPassMeter("authPassword", "passStrengthFill", "passStrengthText", "passStrengthTop");
  });
  const np = document.getElementById("newPassword");
  if (np) np.addEventListener("input", () => {
    refreshPassMeter("newPassword", "newPassStrengthFill", "newPassStrengthText", "newPassStrengthTop");
  });
}
bindAuthUiHelpers();
