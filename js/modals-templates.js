/* ----------------------------------------------------------
   Modal Templates (account, puzzles easter egg, share card)
   Injected once before application scripts run.
---------------------------------------------------------- */
(function () {
  const root = document.getElementById("modalsRoot");
  if (!root) return;
  root.outerHTML = `
<!-- Auth & Cloud Modal -->
<div class="modal-backdrop hidden" id="accountModal" role="dialog" aria-modal="true" aria-labelledby="accountModalTitle">
  <div class="modal">
    <div class="modal-head">
      <h3 id="accountModalTitle">Облачная синхронизация</h3>
      <button type="button" class="btn btn-icon" id="closeAccountBtn" aria-label="Close">
        <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <path d="M6 6l12 12M18 6 6 18"></path>
        </svg>
      </button>
    </div>

    <div id="accMainView">
      <div class="profile-box">
        <div class="profile-preview profile-preview--clickable" id="profilePreview" title="Сменить аватарку"></div>
        <div class="profile-fields">
          <input id="profileNickInput" class="input" type="text" maxlength="24" placeholder="Ваш никнейм">
          <button type="button" class="btn btn-primary" id="saveNickBtn">Сохранить</button>
        </div>
      </div>
      <div class="profile-avatar-bar">
        <button type="button" class="avatar-toggle-link" id="toggleAvatarPickerBtn">Сменить аватарку ▾</button>
        <span class="profile-hint" id="profileMsg"></span>
      </div>

      <div id="avatarPickerDrawer" class="avatar-picker-drawer hidden">
        <div class="profile-actions profile-actions--flush">
          <input type="file" id="avatarFileInput" accept="image/*" class="hidden">
          <button type="button" class="btn btn-sm" id="uploadAvatarBtn">Загрузить свою</button>
          <button type="button" class="btn btn-sm hidden" id="resetAvatarBtn">Сбросить</button>
        </div>
        <div class="profile-sub" id="presetAvatarsLabel">Или выберите персонажа</div>
        <div class="avatar-grid" id="avatarPresetGrid"></div>
      </div>

      <div class="profile-actions">
        <input id="profileStarInput" class="input profile-star-input" type="text" maxlength="24" placeholder="Star Code (необязательно)">
        <button type="button" class="btn" id="openShareCardBtn">Визитка</button>
      </div>
      <div class="profile-actions profile-planet-grid">
        <select id="profileGalaxySelect" class="select profile-planet-field" aria-label="Galaxy">
          <option value="hexia" id="profOptHexia">Галактика Хэся</option>
          <option value="taffeh" id="profOptTaffeh">Галактика Тафис</option>
        </select>
        <input id="profilePlanetInput" class="input profile-planet-field" type="text" maxlength="24" placeholder="Название планеты">
      </div>

      <div class="acc-srv-card">
        <div class="acc-srv-head">
          <span class="acc-srv-lbl" id="serverLabel">Сервер</span>
          <span class="acc-srv-clock" id="accSrvClock">--:--</span>
        </div>
        <div class="acc-srv-tabs" role="group" aria-label="Server">
          <button type="button" class="acc-srv-btn" data-srv-pick="na" id="srvBtnNa">Америка</button>
          <button type="button" class="acc-srv-btn" data-srv-pick="eu" id="srvBtnEu">Европа</button>
          <button type="button" class="acc-srv-btn" data-srv-pick="asia" id="srvBtnAsia">Азия</button>
        </div>
        <select id="serverSelect" class="hidden" aria-hidden="true">
          <option value="eu">Европа (UTC+1)</option>
          <option value="asia">Азия (UTC+8)</option>
          <option value="na">Америка (UTC-5)</option>
        </select>
      </div>

      <div class="profile-divider"></div>

      <div class="acc-status-row">
        <span class="tag" id="accountBadge">Не выполнен вход</span>
        <span class="acc-cloud-status" id="cloudStatus">Подключение</span>
      </div>

      <div id="accSignedOutBar" class="acc-signed-out-bar">
        <span id="localSaveShort">Прогресс хранится на устройстве без входа</span>
        <button type="button" class="btn btn-primary btn-sm" id="openLoginViewBtn">Войти →</button>
      </div>

      <div id="signedIn" class="hidden">
        <div class="signed-card" id="signedEmail"></div>
        <div class="actions acc-signed-actions">
          <button type="button" class="btn btn-primary btn-sm" id="syncNow">Синхронизировать</button>
          <button type="button" class="btn btn-sm" id="toggleChangePass">Сменить пароль</button>
          <button type="button" class="btn btn-danger btn-sm" id="signOut">Выйти</button>
        </div>
        <form id="changePassBox" class="chg-pass-box hidden" novalidate>
          <div class="field">
            <label for="newPassword" id="newPassLabel">Новый надёжный пароль</label>
            <div class="pass-wrap">
              <input id="newPassword" class="input" type="password" autocomplete="new-password" placeholder="От 8 символов">
              <button type="button" class="pass-eye-btn" id="toggleNewPass" aria-label="Show password">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              </button>
            </div>
            <div class="pass-strength-row">
              <div class="pass-strength-bar"><i id="newPassStrengthFill"></i></div>
              <div class="pass-strength-top" id="newPassStrengthTop">
                <span id="newPassStrengthText"></span>
                <button type="button" class="pass-gen-btn" id="genNewPass">Сгенерировать</button>
              </div>
            </div>
          </div>
          <div class="actions">
            <button type="submit" class="btn btn-primary btn-flex" id="saveNewPassBtn">Сохранить пароль</button>
          </div>
          <div class="auth-note" id="changePassMsg"></div>
        </form>
      </div>
    </div>

    <div id="accLoginView" class="hidden">
      <button type="button" class="acc-back-btn" id="backToProfileBtn">← Назад к профилю</button>
      <div id="authForms">
        <p class="acc-auth-intro" id="authIntro">Войдите или создайте аккаунт для синхронизации между устройствами</p>
        <div class="local-sync-hint" id="localSyncHint">Прогресс сохраняется на устройстве без входа — аккаунт нужен только для облачной синхронизации между устройствами.</div>
        <div class="oauth-row">
          <button type="button" class="oauth-btn google" id="signInGoogle">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12S6.7 21.6 12 21.6c6.9 0 9.6-4.8 9.6-7.3 0-.5-.1-.9-.1-1.3H12Z"/></svg>
            <span id="signInGoogleLbl">Войти через Google</span>
          </button>
        </div>
        <div class="auth-alt-row"><span id="authOrEmailLabel">или по почте</span></div>
        <div class="auth-tabs" role="tablist" aria-label="Auth mode">
          <button type="button" class="auth-tab active" id="authTabIn" role="tab" aria-selected="true">Войти</button>
          <button type="button" class="auth-tab" id="authTabUp" role="tab" aria-selected="false">Регистрация</button>
        </div>
        <form id="authForm" novalidate>
          <div class="field">
            <label for="authEmail" id="emailLabel">Электронная почта</label>
            <input id="authEmail" class="input" type="email" autocomplete="username" placeholder="you@example.com">
          </div>
          <div class="field">
            <label for="authPassword" id="passwordLabel">Пароль</label>
            <div class="pass-wrap">
              <input id="authPassword" class="input" type="password" autocomplete="current-password" placeholder="От 6 символов">
              <button type="button" class="pass-eye-btn" id="toggleAuthPass" aria-label="Show password">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              </button>
            </div>
            <div class="pass-strength-row hidden" id="passStrengthRow">
              <div class="pass-strength-bar"><i id="passStrengthFill"></i></div>
              <div class="pass-strength-top" id="passStrengthTop">
                <span id="passStrengthText"></span>
                <button type="button" class="pass-gen-btn" id="genAuthPass">Сгенерировать</button>
              </div>
            </div>
          </div>
          <div class="actions acc-auth-submit-row">
            <button type="submit" class="btn btn-primary btn-flex" id="signIn">Войти</button>
            <button type="button" class="btn btn-primary btn-flex hidden" id="signUp">Регистрация</button>
          </div>
        </form>
        <div class="auth-alt-row"><span id="authOrLabel">или</span></div>
        <button type="button" class="btn auth-magic-btn" id="signInMagic">Войти по ссылке на почту (без пароля)</button>
        <div class="auth-note" id="authMessage">После регистрации может потребоваться подтверждение почты</div>
      </div>
    </div>
  </div>
</div>

<!-- Mr. Puzzles Easter Egg Modal -->
<div class="modal-backdrop hidden" id="puzzlesModal" role="dialog" aria-modal="true" aria-labelledby="puzzlesTitle">
  <div class="modal modal-puzzles">
    <div class="modal-head modal-head--end">
      <button type="button" class="btn btn-icon" id="closePuzzlesBtn" aria-label="Close">
        <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <path d="M6 6l12 12M18 6 6 18"></path>
        </svg>
      </button>
    </div>
    <div class="puzzles-badge" id="puzzlesBadge">КАНАЛ ПЕРЕХВАЧЕН · ЗЛОДЕИ: ОБЩИЙ СБОР</div>
    <div class="puzzles-stage">
      <img data-src="assets/mr-puzzles.png" alt="Mr. Puzzles" id="puzzlesPortrait" loading="lazy" decoding="async">
    </div>
    <h3 class="puzzles-title" id="puzzlesTitle">Мистер Паззлс</h3>
    <p class="puzzles-quote" id="puzzlesQuote"></p>
    <div class="puzzles-stars" id="puzzlesStars" role="group" aria-label="Rating">
      <button type="button" class="puzzles-star" data-star="1">★</button>
      <button type="button" class="puzzles-star" data-star="2">★</button>
      <button type="button" class="puzzles-star" data-star="3">★</button>
      <button type="button" class="puzzles-star" data-star="4">★</button>
      <button type="button" class="puzzles-star" data-star="5">★</button>
    </div>
    <div class="puzzles-rate-msg" id="puzzlesRateMsg"></div>
    <div class="actions puzzles-actions">
      <button type="button" class="btn btn-primary" id="puzzlesEquipBtn">Поставить на аватарку</button>
      <button type="button" class="btn" id="puzzlesNextQuoteBtn">Ещё реплику</button>
      <button type="button" class="btn" id="puzzlesCloseFooterBtn">Выключить ТВ</button>
    </div>
  </div>
</div>

<!-- Share Card Modal -->
<div class="modal-backdrop hidden" id="shareCardModal" role="dialog" aria-modal="true" aria-labelledby="shareCardTitle">
  <div class="modal modal-share">
    <div class="modal-head">
      <h3 id="shareCardTitle">Визитка игрока</h3>
      <button type="button" class="btn btn-icon" id="closeShareCardBtn" aria-label="Close">
        <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
          <path d="M6 6l12 12M18 6 6 18"></path>
        </svg>
      </button>
    </div>
    <div class="share-controls">
      <div class="share-bg-pills" role="group" aria-label="Card background">
        <button type="button" class="share-bg-pill" data-card-bg="snowfall" id="cardBgSnowfall">Снежный сезон</button>
        <button type="button" class="share-bg-pill" data-card-bg="hoyolab" id="cardBgHoyolab">HoYoLAB</button>
      </div>
      <div class="share-row">
        <select id="shareFavSelect" class="select" aria-label="Favorite neighbor"></select>
        <select id="shareGalaxySelect" class="select" aria-label="Galaxy">
          <option value="hexia" id="cardOptHexia">Галактика Хэся</option>
          <option value="taffeh" id="cardOptTaffeh">Галактика Тафис</option>
        </select>
        <input id="sharePlanetInput" class="input" type="text" maxlength="24" placeholder="Название планеты">
      </div>
    </div>
    <canvas id="shareCardCanvas" class="share-card-canvas" width="1080" height="760"></canvas>
    <div class="actions share-card-actions">
      <button type="button" class="btn btn-primary" id="downloadCardBtn">Скачать PNG</button>
      <button type="button" class="btn" id="copyCardTextBtn">Скопировать текст</button>
      <span class="profile-hint" id="shareCardMsg"></span>
    </div>
  </div>
</div>
`;
})();
