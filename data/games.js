(() => {
  "use strict";

  const STORAGE_SUIKA_BEST = "ppt_game_suika_best";
  const STORAGE_SUIKA_STATE = "ppt_game_suika_state_v1";
  const STORAGE_GARDEN = "ppt_game_garden_v2";
  const STORAGE_LB_UID = "ppt_lb_uid";

  const SUIKA_TIERS = [
    { id: "tika",     ru: "Тика",       en: "Tika",      r: 17, color: "#8ec5b0", pts: 2 },
    { id: "medowlyn", ru: "Мэдоулин",   en: "Medowlyn",  r: 22, color: "#9dc5ee", pts: 4 },
    { id: "nerina",   ru: "Нерина",     en: "Nerina",    r: 27, color: "#a9b4e5", pts: 8 },
    { id: "manman",   ru: "Манна",      en: "Manna",     r: 33, color: "#f09a72", pts: 16 },
    { id: "yunguo",   ru: "Юньго",      en: "Yunguo",    r: 39, color: "#d97c66", pts: 32 },
    { id: "rebella",  ru: "Ребелла",    en: "Rebella",   r: 46, color: "#9ea8bc", pts: 64 },
    { id: "hapeno",   ru: "Харпено",    en: "Harpeno",   r: 53, color: "#8b96a8", pts: 128 },
    { id: "safiri",   ru: "Мсафири",    en: "Msafiri",   r: 61, color: "#dcc28b", pts: 256 },
    { id: "heyu",     ru: "Хэюй",       en: "Heyu",      r: 70, color: "#c97b6d", pts: 512 },
    { id: "dorje",    ru: "Дорджеланг", en: "Dorjelang", r: 80, color: "#a8906e", pts: 1024 },
    { id: "izochi",   ru: "Исаки",      en: "Isaki",     r: 92, color: "#eab354", pts: 2048 }
  ];

  const PLOT_UNLOCK_COSTS = [50, 95, 180, 340, 650, 1200, 2300, 4400, 8500, 16000, 30000, 58000];
  const SPECIES_MULTS = [1.0, 2.0, 4.0, 8.0, 15.0, 28.0, 50.0, 90.0, 160.0, 280.0, 500.0, 900.0, 1600.0];
  const fmtMult = m => m >= 10 ? `×${Math.round(m)}` : `×${m.toFixed(1)}`;
  const seedCost = (si, tier) => (!tier ? 0 : Math.round([0, 8, 35, 140][Math.min(tier, 3)] * (SPECIES_MULTS[si] || 1)));

  const GARDEN_HELPERS = [
    { id: "medowlyn", ru: "Мэдоулин", en: "Medowlyn", img: "assets/neighbors/medowlyn.webp", costs: [65, 190, 480],   vals: ["6с", "3.5с", "2с"],   descRu: "Автополив каждые {v}", descEn: "Auto-water every {v}" },
    { id: "izochi",   ru: "Исаки",    en: "Isaki",    img: "assets/neighbors/izochi.webp",   costs: [110, 290, 700],  vals: ["+40%", "+80%", "+130%"], descRu: "Скорость роста {v}", descEn: "Growth speed {v}" },
    { id: "yunguo",   ru: "Юньго",    en: "Yunguo",   img: "assets/neighbors/yunguo.webp",   costs: [160, 420, 980],  vals: ["+15%", "+30%", "+50%"],  descRu: "Шанс мутаций {v}", descEn: "Mutation chance {v}" },
    { id: "safiri",   ru: "Мсафири",  en: "Msafiri",  img: "assets/neighbors/safiri.webp",   costs: [220, 560, 1250], vals: ["+35%", "+75%", "+125%"], descRu: "Доход и заказы {v}", descEn: "Coins & orders {v}" }
  ];

  const GIC_PATHS = {
    merge: `<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>`,
    coin: `<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4.5"/>`,
    garden: `<circle cx="12" cy="12" r="2.2"/><path d="M12 4.5a2.6 2.6 0 0 1 2.2 4 2.6 2.6 0 0 1 4 2.2 2.6 2.6 0 0 1-1.3 4.6 2.6 2.6 0 0 1-2.7 4 2.6 2.6 0 0 1-4.4 0 2.6 2.6 0 0 1-2.7-4 2.6 2.6 0 0 1-1.3-4.6 2.6 2.6 0 0 1 4-2.2 2.6 2.6 0 0 1 2.2-4Z"/>`,
    plant: `<path d="M12 20V11"/><path d="M12 11c-4.5 0-7-2.5-7-6 3.5 0 6 2 7 6Z"/><path d="M12 13c4 0 7-2 7-5.5-3.5 0-6 1.8-7 5.5Z"/>`,
    water: `<path d="M12 3.5c3.5 4.2 6.5 7.4 6.5 11a6.5 6.5 0 1 1-13 0c0-3.6 3-6.8 6.5-11Z"/>`,
    dry: `<path d="M12 3.5c3.5 4.2 6.5 7.4 6.5 11a6.5 6.5 0 0 1-1.3 3.9"/><path d="M7.4 9.5C6.2 11.2 5.5 12.9 5.5 14.5a6.5 6.5 0 0 0 9.1 6"/><path d="M4 4l16 16"/>`,
    fert: `<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z"/><path d="M18.5 16l.8 2.2L21.5 19l-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>`,
    harvest: `<circle cx="6.5" cy="7.5" r="2.5"/><circle cx="6.5" cy="16.5" r="2.5"/><path d="M8.5 9l11.5 9"/><path d="M8.5 15L20 6"/>`,
    remove: `<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6.5 7l1 12a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5l1-12"/><path d="M10 11.5v5"/><path d="M14 11.5v5"/>`,
    helpers: `<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M16.5 14.5c2 0 3.5 1.1 4 3.5"/>`,
    house: `<path d="M4 11l8-6.5L20 11"/><path d="M6.5 9.5V19.5h11V9.5"/><path d="M10 19.5v-5h4v5"/>`,
    tent: `<path d="M3.5 19L12 5l8.5 14H3.5Z"/><path d="M12 19v-5.5"/>`,
    greenhouse: `<path d="M4 19.5V12a8 8 0 0 1 16 0v7.5H4Z"/><path d="M12 4v15.5"/><path d="M4 12.5h16"/>`,
    villa: `<path d="M3 10.5L12 4l9 6.5"/><path d="M5 9.5V20h14V9.5"/><path d="M9 20v-4.5a3 3 0 0 1 6 0V20"/><path d="M9 11h6"/>`,
    palace: `<path d="M4 20V11l4 2.5L12 7l4 6.5 4-2.5v9H4Z"/><path d="M10 20v-4h4v4"/><path d="M12 4v3"/>`,
    lantern: `<path d="M9 5h6"/><path d="M8.5 8h7a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2Z"/><path d="M12 3v2"/><path d="M12 17v3"/>`,
    fountain: `<path d="M4.5 15.5h15a7.5 4.5 0 0 1-15 0Z"/><path d="M12 15.5V7"/><path d="M12 7c-2.5-2.5-5-1.5-5 1"/><path d="M12 7c2.5-2.5 5-1.5 5 1"/>`,
    hive: `<path d="M12 4l6 3.5v7L12 18l-6-3.5v-7L12 4Z"/><path d="M12 9.5v3"/><path d="M9.5 11h5"/><path d="M12 18v2"/>`,
    chime: `<path d="M6 5h12"/><path d="M8.5 5v8"/><path d="M12 5v11"/><path d="M15.5 5v7"/><path d="M11 19l1-3 1 3-1 1.5-1-1.5Z"/>`,
    tree: `<path d="M12 20v-6"/><path d="M12 4a4.5 4.5 0 0 1 4.2 6.1 3.5 3.5 0 0 1-.7 6.4H8.5a3.5 3.5 0 0 1-.7-6.4A4.5 4.5 0 0 1 12 4Z"/>`,
    hybrid: `<circle cx="6.5" cy="12" r="2.2"/><circle cx="17.5" cy="7" r="2.2"/><circle cx="17.5" cy="17" r="2.2"/><path d="M8.7 11.1l6.6-3.2"/><path d="M8.7 12.9l6.6 3.2"/>`,
    grid: `<rect x="4.5" y="4.5" width="6" height="6" rx="1.2"/><rect x="13.5" y="4.5" width="6" height="6" rx="1.2"/><rect x="4.5" y="13.5" width="6" height="6" rx="1.2"/><rect x="13.5" y="13.5" width="6" height="6" rx="1.2"/>`,
    lock: `<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>`,
    check: `<path d="M5 12.5l4.5 4.5L19 7.5"/>`,
    trophy: `<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5a1 1 0 0 0-1 1v1a3 3 0 0 0 3 3h1"/><path d="M16 6h3a1 1 0 0 1 1 1v1a3 3 0 0 1-3 3h-1"/><path d="M12 13v4"/><path d="M8.5 20h7"/><path d="M10 17h4"/>`,
    clock: `<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>`,
    refresh: `<path d="M20 11a8 8 0 0 0-14.3-4.7L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.7L20 16"/><path d="M20 20v-4h-4"/>`
  };
  function gic(name, extraCls) {
    const body = GIC_PATHS[name] || "";
    const cls = extraCls ? `g-ic ${extraCls}` : "g-ic";
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  const GARDEN_HOUSES = [
    { lv: 0, icon: "tent",       cost: 0,    coinBonus: 0,    mutBonus: 0,    ru: "Походная палатка",   en: "Camp Tent" },
    { lv: 1, icon: "house",      cost: 300,  coinBonus: 0.20, mutBonus: 0,    ru: "Деревянный коттедж", en: "Wooden Cottage" },
    { lv: 2, icon: "greenhouse", cost: 1100, coinBonus: 0.45, mutBonus: 0.10, ru: "Оранжерея",          en: "Greenhouse" },
    { lv: 3, icon: "villa",      cost: 3500, coinBonus: 0.90, mutBonus: 0.20, ru: "Звёздная вилла",     en: "Starlight Villa" },
    { lv: 4, icon: "palace",     cost: 9000, coinBonus: 1.60, mutBonus: 0.30, ru: "Дворец Луки",        en: "Luca Palace" }
  ];

  const GARDEN_DECOR = [
    { id: "lantern",  icon: "lantern",  cost: 140,  ru: "Садовый фонарик",     en: "Garden Lantern", descRu: "Полив держится +50%",    descEn: "Water lasts +50% longer" },
    { id: "fountain", icon: "fountain", cost: 450,  ru: "Каменный фонтан",     en: "Stone Fountain", descRu: "Рост цветов +25%",       descEn: "Growth speed +25%" },
    { id: "hive",     icon: "hive",     cost: 950,  ru: "Домик пчёл",          en: "Beehive",        descRu: "Шанс мутаций +15%",      descEn: "Mutation chance +15%" },
    { id: "chime",    icon: "chime",    cost: 2000, ru: "Хрустальный ветерок", en: "Wind Chime",     descRu: "Награда за квесты +45%", descEn: "Quest rewards +45%" },
    { id: "lucatree", icon: "tree",     cost: 5500, ru: "Мини-Лука-дерево",    en: "Mini Luca Tree", descRu: "+15 монет каждые 5 сек", descEn: "+15 coins every 5s" }
  ];

  const ORDER_NEIGHBORS = [
    { id: "yunguo",   ru: "Юньго",     en: "Yunguo" },
    { id: "medowlyn", ru: "Мэдоулин",  en: "Medowlyn" },
    { id: "izochi",   ru: "Исаки",     en: "Isaki" },
    { id: "rebella",  ru: "Ребелла",   en: "Rebella" },
    { id: "safiri",   ru: "Мсафири",   en: "Msafiri" },
    { id: "heyu",     ru: "Хэюй",      en: "Heyu" },
    { id: "tika",     ru: "Тика",      en: "Tika" },
    { id: "manman",   ru: "Манна",     en: "Manna" }
  ];

  const STR = {
    ru: {
      gamesTitle: "Мини-игры",
      gamesSub: "Слияние соседей и мини-сад скрещивания цветов",
      tabSuika: "Слияние соседей",
      tabGarden: "Мини-сад",
      tabLeaderboard: "Топ игроков",
      // Leaderboard
      lbSuikaTitle: "Слияние соседей · очки",
      lbGardenTitle: "Мини-сад · время",
      lbYourNick: "Ваш ник для топа",
      lbSubmit: "Отправить рекорд",
      lbRefresh: "Обновить",
      lbLoading: "Загрузка рейтинга...",
      lbEmpty: "Пока нет записей. Станьте первым",
      lbYou: "Вы",
      lbFinished: "Финиш 13/13",
      lbProgress: "{sp}/13 видов · {hyb}/49 гибр.",
      lbSavedOk: "Результат обновлён в топе",
      lbNeedNick: "Укажите ник для публикации в топе",
      lbNeedPlay: "Сыграйте хотя бы партию, чтобы попасть в топ",
      lbOffline: "Общий топ пока пуст (таблица не создана в базе)",
      lbSyncHint: "Ваш локальный результат: Слияние {score} · Мини-сад {garden}",
      lbGardenEmpty: "Пока никто не прошёл все 13 видов",
      gardenTimerDone: "Финиш",
      gardenTimerStart: "Старт",
      gardenWaitStart: "Нажмите «Старт», чтобы начать сад и запустить таймер",
      gardenStartResetConfirm: "Начать забег на время с чистого сада? Текущий прогресс сада сбросится",
      // Suika
      score: "Счёт",
      best: "Рекорд",
      next: "Следующий",
      restart: "Заново",
      suikaHint: "Наведите и кликните, чтобы сбросить соседа. Одинаковые сливаются в следующего",
      suikaEvo: "Цепочка слияний",
      suikaOver: "Стакан переполнен",
      suikaOverSub: "Попробуйте побить рекорд",
      suikaPlayAgain: "Играть снова",
      suikaDanger: "Опасно, стакан почти полон",
      suikaMaxMerge: "Два Исаки +4096",
      // Garden (Expanded 4x4 Tycoon)
      gardenCoins: "Монеты",
      gardenFound: "Гибриды",
      gardenPlots: "Грядки",
      gardenSpecies: "Вид",
      gardenToolPlant: "Сажать",
      gardenToolWater: "Полить",
      gardenToolFert: "Удобрить ({c} монет)",
      gardenToolHarvest: "Собрать",
      gardenToolRemove: "Удалить",
      gardenModePlant: "Посадка · клик по пустой грядке (на занятой — полив)",
      gardenModeWater: "Полив · клик по посаженному цветку",
      gardenModeFert: "Удобрение ({c} монет) · аура ×2.5 и +35% к росту",
      gardenModeHarvest: "Сбор · клик по готовому цветку",
      gardenModeRemove: "Удаление · клик по цветку, чтобы выкопать и освободить грядку",
      gardenRemoved: "Цветок удалён",
      gardenSideHelpers: "Помощники",
      gardenSideHouse: "Домик",
      gardenQuestLbl: "Квест {step}/{total} · {sp}",
      gardenQuestBonusLbl: "Бонус-квест",
      gardenQuestDone: "Квест выполнен · +{c} монет",
      gardenQuestReadyTitle: "Все цветы вида «{sp}» сданы",
      gardenQuestReadySub: "Доступен следующий вид: {next}",
      gardenNextSpecies: "Следующий вид",
      gardenNextLockedHint: "Сдайте все цветы вида «{sp}» ({done}/{total})",
      gardenUnlockNextBtn: "Открыть «{name}»",
      gardenAllSpeciesOpen: "Все виды цветов открыты",
      gardenHouseLbl: "Дом сада",
      gardenHouseUp: "Улучшить дом",
      gardenHouseMax: "Максимум",
      gardenDecorLbl: "Декор и бонусы",
      gardenOwned: "Есть",
      gardenUnlockPlot: "Открыть",
      gardenLv: "Ур. {lv}/3",
      gardenMax: "Макс",
      gardenNeedCoins: "Не хватает монет",
      gardenNoWater: "Сухой",
      gardenMature: "Готов",
      gardenFertOn: "Удобрен",
      gardenNewHybrid: "Новый гибрид: {name} (+{coins} монет)",
      gardenHarvested: "+{coins} монет",
      gardenPassiveLine: "+{c} монет / 5с",
      gardenHint: "Два цветка одного вида рядом и полив дают гибриды. Квесты открывают новые виды, монеты идут на улучшения",
      gardenReset: "Сбросить сад",
      gardenRecipes: "Рецепты вида",
      gardenResetConfirm: "Сбросить мини-сад (монеты, грядки, дом, декор, помощников и открытые гибриды)?",
      gardenEmpty: "Посадить",
      gardenFree: "беспл.",
      gardenCost: "{c} монет",
      gardenTier0: "База",
      gardenTier1: "2-е пок.",
      gardenTier2: "Редкий",
      gardenTier3: "Супер",
      gardenBonusCoins: "Монеты +{p}%",
      gardenBonusMut: "Мутации +{p}%",
      gardenLocked: "Закрыто",
      gardenUnlockToast: "Открыто: {name}"
    },
    en: {
      gamesTitle: "Mini-games",
      gamesSub: "Neighbor Merge and flower breeding mini-garden",
      tabSuika: "Neighbor Merge",
      tabGarden: "Mini Garden",
      tabLeaderboard: "Leaderboard",
      // Leaderboard
      lbSuikaTitle: "Neighbor Merge · Score",
      lbGardenTitle: "Mini Garden · Time",
      lbYourNick: "Your leaderboard name",
      lbSubmit: "Submit record",
      lbRefresh: "Refresh",
      lbLoading: "Loading leaderboard...",
      lbEmpty: "No entries yet. Be the first",
      lbYou: "You",
      lbFinished: "Finished 13/13",
      lbProgress: "{sp}/13 species · {hyb}/49 hybrids",
      lbSavedOk: "Record updated on leaderboard",
      lbNeedNick: "Enter a nickname to publish",
      lbNeedPlay: "Play a round first to submit",
      lbOffline: "Global leaderboard is empty (table not created yet)",
      lbSyncHint: "Your local stats: Merge {score} · Garden {garden}",
      lbGardenEmpty: "No one has finished all 13 species yet",
      gardenTimerDone: "Done",
      gardenTimerStart: "Start",
      gardenWaitStart: "Press Start to begin the garden and start the timer",
      gardenStartResetConfirm: "Start a timed run from a fresh garden? Current garden progress will reset",
      // Suika
      score: "Score",
      best: "Best",
      next: "Next",
      restart: "Restart",
      suikaHint: "Aim and click to drop a neighbor. Matching ones merge into the next tier",
      suikaEvo: "Merge chain",
      suikaOver: "Jar is full",
      suikaOverSub: "Try to beat your best score",
      suikaPlayAgain: "Play again",
      suikaDanger: "Danger, jar almost full",
      suikaMaxMerge: "Two Isakis +4096",
      // Garden (Expanded 4x4 Tycoon)
      gardenCoins: "Coins",
      gardenFound: "Hybrids",
      gardenPlots: "Plots",
      gardenSpecies: "Species",
      gardenToolPlant: "Plant",
      gardenToolWater: "Water",
      gardenToolFert: "Fertilize ({c} coins)",
      gardenToolHarvest: "Harvest",
      gardenToolRemove: "Remove",
      gardenModePlant: "Plant · click an empty plot (waters planted ones)",
      gardenModeWater: "Water · click a planted flower",
      gardenModeFert: "Fertilize ({c} coins) · ×2.5 aura and +35% growth",
      gardenModeHarvest: "Harvest · click a ready flower",
      gardenModeRemove: "Remove · click any planted flower to clear the plot",
      gardenRemoved: "Flower removed",
      gardenSideHelpers: "Helpers",
      gardenSideHouse: "House",
      gardenQuestLbl: "Quest {step}/{total} · {sp}",
      gardenQuestBonusLbl: "Bonus Quest",
      gardenQuestDone: "Quest complete · +{c} coins",
      gardenQuestReadyTitle: "All {sp} flowers delivered",
      gardenQuestReadySub: "Next species ready: {next}",
      gardenNextSpecies: "Next species",
      gardenNextLockedHint: "Deliver all {sp} flowers ({done}/{total})",
      gardenUnlockNextBtn: "Unlock {name}",
      gardenAllSpeciesOpen: "All flower species unlocked",
      gardenHouseLbl: "Garden House",
      gardenHouseUp: "Upgrade",
      gardenHouseMax: "Maxed",
      gardenDecorLbl: "Decor & Bonuses",
      gardenOwned: "Owned",
      gardenUnlockPlot: "Unlock",
      gardenLv: "Lv {lv}/3",
      gardenMax: "Max",
      gardenNeedCoins: "Not enough coins",
      gardenNoWater: "Dry",
      gardenMature: "Ready",
      gardenFertOn: "Fertilized",
      gardenNewHybrid: "New hybrid: {name} (+{coins} coins)",
      gardenHarvested: "+{coins} coins",
      gardenPassiveLine: "+{c} coins / 5s",
      gardenHint: "Two watered adjacent flowers of the same species sprout hybrids. Quests unlock species; coins buy upgrades",
      gardenReset: "Reset garden",
      gardenRecipes: "Species recipes",
      gardenResetConfirm: "Reset the mini garden (coins, plots, house, decor, helpers & discovered hybrids)?",
      gardenEmpty: "Plant",
      gardenFree: "free",
      gardenCost: "{c} coins",
      gardenTier0: "Base",
      gardenTier1: "Gen 2",
      gardenTier2: "Rare",
      gardenTier3: "Super",
      gardenBonusCoins: "Coins +{p}%",
      gardenBonusMut: "Mutations +{p}%",
      gardenLocked: "Locked",
      gardenUnlockToast: "Unlocked: {name}"
    }
  };

  let activeCtx = null;
  let rootEl = null;
  let activeSub = "suika";
  let currentCleanup = null;

  function lang() {
    return (activeCtx && activeCtx.getLang && activeCtx.getLang() === "en") ? "en" : "ru";
  }
  function isEn() { return lang() === "en"; }
  function gt(key, vars) {
    let s = (STR[lang()] && STR[lang()][key]) || STR.ru[key] || key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    }
    return s;
  }
  function esc(v) {
    return activeCtx && activeCtx.esc ? activeCtx.esc(v) : String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[ch]));
  }
  function safeGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v == null ? fallback : v;
    } catch { return fallback; }
  }
  function fmtCoins(n) {
    const v = Math.round(Number(n) || 0);
    if (v >= 1e6) return `${(v / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
    if (v >= 1e4) return `${(v / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
    return String(v);
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch {}
  }
  function fmtDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const pad = n => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${pad(m)}:${pad(rem)}`;
  }

  /* ---- Leaderboard helpers (Supabase table: public.game_leaderboard) ---- */
  function getPlayerId() {
    const user = activeCtx?.getUser?.();
    if (user && user.id) return String(user.id);
    let gid = safeGet(STORAGE_LB_UID, "");
    if (!gid) {
      gid = `g-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      safeSet(STORAGE_LB_UID, gid);
    }
    return gid;
  }

  function readLocalStats() {
    const fData = (activeCtx && activeCtx.flowerData) || [];
    const suikaBest = Math.max(0, Math.round(Number(safeGet(STORAGE_SUIKA_BEST, "0")) || 0));
    const gs = loadGardenState(fData.length || 13);
    const gardenDone = !!gs.allDone;
    const gardenSpecies = Math.max(1, (gs.unlockedSpecies || [0]).length);
    const gardenHybrids = Object.keys(gs.discovered || {}).length;
    const gardenTimeSec = gardenDone ? Math.max(1, Math.round((gs.completedTimeSec || gs.elapsedSec) || 0)) : 0;
    const prof = activeCtx?.getProfile?.() || {};
    const nick = typeof prof.nick === "string" ? prof.nick.trim().slice(0, 24) : "";
    const avatar = (typeof prof.avatar === "string" && prof.avatar.startsWith("preset:")) ? prof.avatar : "";
    const favNeighbor = typeof prof.favNeighbor === "string" ? prof.favNeighbor.trim().slice(0, 24) : "";
    return {
      id: getPlayerId(),
      nick,
      avatar,
      fav_neighbor: favNeighbor,
      suika_best: suikaBest,
      garden_done: gardenDone,
      garden_species: gardenSpecies,
      garden_hybrids: gardenHybrids,
      garden_time_sec: gardenTimeSec
    };
  }

  function isMissingTableErr(error) {
    if (!error) return false;
    const msg = `${error.code || ""} ${error.message || ""}`.toLowerCase();
    return msg.includes("42p01") || msg.includes("pgrst205") || msg.includes("does not exist") || msg.includes("could not find the table");
  }

  function sortLeaderboards(rows) {
    const suikaTop = rows
      .filter(r => Number(r.suika_best) > 0)
      .sort((a, b) => Number(b.suika_best) - Number(a.suika_best))
      .slice(0, 25);
    const gardenTop = rows
      .filter(r => !!r.garden_done && Number(r.garden_time_sec) > 0)
      .sort((a, b) => Number(a.garden_time_sec) - Number(b.garden_time_sec))
      .slice(0, 25);
    return { suikaTop, gardenTop };
  }

  async function submitLeaderboardScore(silent, nickOverride) {
    const stats = readLocalStats();
    const nick = (nickOverride != null ? String(nickOverride) : stats.nick).trim().slice(0, 24);
    if (!nick || nick.length < 2) {
      return { ok: false, reason: "nick" };
    }
    const hasProgress = stats.suika_best > 0 || (stats.garden_done && stats.garden_time_sec > 0);
    if (!hasProgress) {
      return { ok: false, reason: "play" };
    }
    const cloud = activeCtx?.getCloud?.();
    if (!cloud) return { ok: false, missingTable: true };
    try {
      const row = {
        ...stats,
        nick,
        updated_at: new Date().toISOString()
      };
      const { error } = await cloud.from("game_leaderboard").upsert(row, { onConflict: "id" });
      if (error) {
        return { ok: false, error: error.message, missingTable: isMissingTableErr(error) };
      }
      return { ok: true };
    } catch (e) {
      if (!silent) return { ok: false, error: String(e?.message || e), missingTable: true };
      return { ok: false };
    }
  }

  async function fetchLeaderboard() {
    const local = readLocalStats();
    const cloud = activeCtx?.getCloud?.();
    if (!cloud) return { offline: true, suikaTop: [], gardenTop: [], local };
    try {
      const { data, error } = await cloud
        .from("game_leaderboard")
        .select("id,nick,avatar,fav_neighbor,suika_best,garden_done,garden_species,garden_hybrids,garden_time_sec,updated_at")
        .limit(100);
      if (error) {
        return { offline: true, missingTable: isMissingTableErr(error), suikaTop: [], gardenTop: [], local };
      }
      const rows = Array.isArray(data) ? data : [];
      return { offline: false, ...sortLeaderboards(rows), local };
    } catch {
      return { offline: true, suikaTop: [], gardenTop: [], local };
    }
  }

  function cleanupActiveGame() {
    if (typeof currentCleanup === "function") {
      try { currentCleanup(); } catch {}
    }
    currentCleanup = null;
  }

  function unmount() {
    cleanupActiveGame();
    rootEl = null;
  }

  function getSubTab() { return activeSub; }

  function mount(containerEl, ctx, initialSubTab) {
    cleanupActiveGame();
    rootEl = containerEl;
    activeCtx = ctx || activeCtx;
    if (initialSubTab && ["suika", "garden", "leaderboard"].includes(initialSubTab)) {
      activeSub = initialSubTab;
    }
    renderShell();
  }

  function renderShell() {
    if (!rootEl) return;
    cleanupActiveGame();
    const iconHtml = (activeCtx && activeCtx.renderCatIcon) ? activeCtx.renderCatIcon("games") : "";
    rootEl.innerHTML = `
      <div class="card games-head-card">
        <div class="section-head" style="margin-bottom:10px">
          <div class="cat-header">
            <div class="cat-icon-box">${iconHtml}</div>
            <div>
              <h2>${esc(gt("gamesTitle"))}</h2>
              <p>${esc(gt("gamesSub"))}</p>
            </div>
          </div>
        </div>
        <div class="games-tabs" role="tablist" aria-label="${esc(gt("gamesTitle"))}">
          <button type="button" class="games-tab-btn${activeSub === "suika" ? " active" : ""}" data-gtag="suika" role="tab" aria-selected="${activeSub === "suika"}">
            ${gic("merge")}<span>${esc(gt("tabSuika"))}</span>
          </button>
          <button type="button" class="games-tab-btn${activeSub === "garden" ? " active" : ""}" data-gtag="garden" role="tab" aria-selected="${activeSub === "garden"}">
            ${gic("garden")}<span>${esc(gt("tabGarden"))}</span>
          </button>
          <button type="button" class="games-tab-btn${activeSub === "leaderboard" ? " active" : ""}" data-gtag="leaderboard" role="tab" aria-selected="${activeSub === "leaderboard"}">
            ${gic("trophy")}<span>${esc(gt("tabLeaderboard"))}</span>
          </button>
        </div>
      </div>
      <div id="gamesStage"></div>
    `;
    rootEl.querySelectorAll("[data-gtag]").forEach(btn => {
      btn.onclick = () => {
        const next = btn.dataset.gtag;
        if (next === activeSub) return;
        activeSub = next;
        renderShell();
      };
    });
    const stage = rootEl.querySelector("#gamesStage");
    if (!stage) return;
    if (activeSub === "suika") currentCleanup = mountSuika(stage);
    else if (activeSub === "garden") currentCleanup = mountGarden(stage);
    else currentCleanup = mountLeaderboard(stage);
  }

  /* =========================================================================
     GAME 1: SUIKA (Neighbor Merge)
  ========================================================================= */
  function mountSuika(stage) {
    const W = 400;
    const H = 520;
    const DANGER_Y = 84;
    const GRAVITY = 980;
    const SUBSTEPS = 6;
    const DROP_COOLDOWN_MS = 420;
    const SPAWN_MAX_TIER = 4; // 0..4 (Tika..Yunguo)

    let bestScore = Math.max(0, Number(safeGet(STORAGE_SUIKA_BEST, "0")) || 0);
    let score = 0;
    let gameOver = false;
    let dangerTimer = 0;
    let nextId = 1;
    let balls = [];
    let particles = [];
    let popups = [];
    let lastDropAt = 0;
    let maxBannerText = "";
    let maxBannerTimer = 0;
    let rafId = 0;
    let lastTs = 0;
    let dirty = false;
    let lastSavedAt = 0;

    function randSpawnTier() {
      const r = Math.random();
      if (r < 0.30) return 0;
      if (r < 0.56) return 1;
      if (r < 0.78) return 2;
      if (r < 0.92) return 3;
      return SPAWN_MAX_TIER;
    }

    function clampAim(x, tier) {
      const r = SUIKA_TIERS[tier].r;
      return Math.max(r + 6, Math.min(W - r - 6, x));
    }

    let curTier = randSpawnTier();
    let nextTier = randSpawnTier();
    let aimX = W / 2;

    function parseSuikaState(rawStr) {
      if (!rawStr) return null;
      let raw;
      try {
        raw = JSON.parse(rawStr);
      } catch {
        return null;
      }
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
      const clampNum = (val, min, max, fb) => {
        const n = Number(val);
        return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
      };
      const isValidInt = (val, max) => Number.isInteger(val) && val >= 0 && val <= max;

      const parsedCurTier = isValidInt(raw.curTier, SPAWN_MAX_TIER) ? raw.curTier : randSpawnTier();
      const parsedNextTier = isValidInt(raw.nextTier, SPAWN_MAX_TIER) ? raw.nextTier : randSpawnTier();
      const parsedAimX = Number.isFinite(Number(raw.aimX)) ? clampAim(Number(raw.aimX), parsedCurTier) : W / 2;
      const parsedBalls = [];
      if (Array.isArray(raw.balls)) {
        for (const item of raw.balls) {
          if (parsedBalls.length >= 200) break;
          if (!item || typeof item !== "object" || !isValidInt(item.tier, SUIKA_TIERS.length - 1)) continue;
          const tObj = SUIKA_TIERS[item.tier];
          const minY = Math.min(44, tObj.r + 4);
          parsedBalls.push({
            tier: item.tier,
            x: clampNum(item.x, tObj.r + 4, W - tObj.r - 4, W / 2),
            y: clampNum(item.y, minY, H - tObj.r - 4, minY),
            vx: clampNum(item.vx, -2000, 2000, 0),
            vy: clampNum(item.vy, -2000, 2000, 0),
            rot: clampNum(item.rot, -1e6, 1e6, 0),
            vrot: clampNum(item.vrot, -50, 50, 0),
            age: clampNum(item.age, 0, 999, 1),
            r: tObj.r,
            scale: 1
          });
        }
      }

      return {
        score: Math.max(0, Math.round(Number(raw.score) || 0)),
        gameOver: !!raw.gameOver,
        dangerTimer: clampNum(raw.dangerTimer, 0, 2.0, 0),
        curTier: parsedCurTier,
        nextTier: parsedNextTier,
        aimX: parsedAimX,
        balls: parsedBalls
      };
    }

    function saveSuikaState() {
      const payload = {
        v: 1,
        score,
        curTier,
        nextTier,
        aimX: Math.round(aimX * 100) / 100,
        dangerTimer: Math.round(dangerTimer * 1000) / 1000,
        gameOver,
        balls: balls.map(b => ({
          tier: b.tier,
          x: Math.round(b.x * 100) / 100,
          y: Math.round(b.y * 100) / 100,
          vx: Math.round(b.vx * 100) / 100,
          vy: Math.round(b.vy * 100) / 100,
          rot: Math.round(b.rot * 1000) / 1000,
          vrot: Math.round(b.vrot * 1000) / 1000,
          age: Math.round(Math.min(999, Math.max(0, b.age)) * 100) / 100
        }))
      };
      safeSet(STORAGE_SUIKA_STATE, JSON.stringify(payload));
      lastSavedAt = performance.now();
      dirty = false;
    }

    function applySuikaState(st) {
      score = st.score;
      gameOver = st.gameOver;
      dangerTimer = st.dangerTimer;
      curTier = st.curTier;
      nextTier = st.nextTier;
      aimX = st.aimX;
      balls = st.balls.map(b => ({ ...b, id: nextId++ }));
      particles = [];
      popups = [];
      maxBannerTimer = 0;
      dirty = false;
      lastSavedAt = performance.now();
      if (score > bestScore) {
        bestScore = score;
        safeSet(STORAGE_SUIKA_BEST, String(bestScore));
      }
    }

    const saved = parseSuikaState(safeGet(STORAGE_SUIKA_STATE, "null"));
    if (saved) applySuikaState(saved);

    const evoHtml = SUIKA_TIERS.map((trItem, idx) => `
      <span class="suika-evo-item" title="${esc(isEn() ? trItem.en : trItem.ru)} (${trItem.pts})">
        <img src="assets/neighbors/${esc(trItem.id)}.webp" alt="" loading="lazy">
      </span>${idx < SUIKA_TIERS.length - 1 ? `<span class="suika-evo-arr" aria-hidden="true">›</span>` : ""}
    `).join("");

    stage.innerHTML = `
      <div class="card suika-wrap">
        <div class="suika-layout">
          <div class="suika-board-col">
            <div class="suika-canvas-box">
              <canvas id="suikaCanvas" class="suika-canvas" width="${W}" height="${H}"></canvas>
              <div id="suikaOverlay" class="suika-overlay${gameOver ? "" : " hidden"}">
                <div class="suika-over-card">
                  <h3>${esc(gt("suikaOver"))}</h3>
                  <p>${esc(gt("suikaOverSub"))}</p>
                  <div class="suika-over-score num" id="suikaOverScore">${score}</div>
                  <button type="button" class="btn btn-primary" id="suikaOverRestartBtn">${esc(gt("suikaPlayAgain"))}</button>
                </div>
              </div>
            </div>
            <div class="suika-hint">${esc(gt("suikaHint"))}</div>
          </div>
          <aside class="suika-side">
            <div class="suika-stat-grid">
              <div class="suika-stat">
                <span>${esc(gt("score"))}</span>
                <b class="num" id="suikaScoreVal">${score}</b>
              </div>
              <div class="suika-stat">
                <span>${esc(gt("best"))}</span>
                <b class="num" id="suikaBestVal">${bestScore}</b>
              </div>
            </div>
            <div class="suika-next-box">
              <span>${esc(gt("next"))}</span>
              <div class="suika-next-preview" id="suikaNextPreview"></div>
            </div>
            <button type="button" class="btn" id="suikaRestartBtn" style="width:100%">${esc(gt("restart"))}</button>
            <div class="suika-evo-box">
              <div class="suika-evo-title">${esc(gt("suikaEvo"))}</div>
              <div class="suika-evo">${evoHtml}</div>
            </div>
          </aside>
        </div>
      </div>
    `;

    const canvas = stage.querySelector("#suikaCanvas");
    const ctx2d = canvas.getContext("2d");
    const scoreEl = stage.querySelector("#suikaScoreVal");
    const bestEl = stage.querySelector("#suikaBestVal");
    const nextPrevEl = stage.querySelector("#suikaNextPreview");
    const overEl = stage.querySelector("#suikaOverlay");
    const overScoreEl = stage.querySelector("#suikaOverScore");

    const imgCache = new Map();
    SUIKA_TIERS.forEach(tObj => {
      const im = new Image();
      im.src = `assets/neighbors/${tObj.id}.webp`;
      imgCache.set(tObj.id, im);
    });

    function setupDpr() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    setupDpr();

    function renderNextPreview() {
      const tObj = SUIKA_TIERS[nextTier];
      if (!nextPrevEl || !tObj) return;
      nextPrevEl.innerHTML = `
        <span class="suika-next-ring" style="border-color:${tObj.color}">
          <img src="assets/neighbors/${esc(tObj.id)}.webp" alt="${esc(isEn() ? tObj.en : tObj.ru)}">
        </span>
        <b>${esc(isEn() ? tObj.en : tObj.ru)}</b>
      `;
    }

    function addScore(pts) {
      score += pts;
      if (scoreEl) scoreEl.textContent = String(score);
      if (score > bestScore) {
        bestScore = score;
        safeSet(STORAGE_SUIKA_BEST, String(bestScore));
        if (bestEl) bestEl.textContent = String(bestScore);
      }
    }

    function spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 70 + Math.random() * 140;
        particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          r: 3 + Math.random() * 4,
          color,
          life: 0.45 + Math.random() * 0.25,
          maxLife: 0.7
        });
      }
    }

    function addPopup(x, y, text, color) {
      popups.push({ x, y, text, color: color || "#ffe8a3", life: 0.85, maxLife: 0.85 });
    }

    function syncSuikaUi() {
      if (scoreEl) scoreEl.textContent = String(score);
      if (bestEl) bestEl.textContent = String(bestScore);
      if (overScoreEl) overScoreEl.textContent = String(score);
      if (overEl) overEl.classList.toggle("hidden", !gameOver);
      renderNextPreview();
    }

    function resetGame() {
      balls = [];
      particles = [];
      popups = [];
      score = 0;
      dangerTimer = 0;
      gameOver = false;
      maxBannerTimer = 0;
      curTier = randSpawnTier();
      nextTier = randSpawnTier();
      aimX = W / 2;
      lastDropAt = 0;
      syncSuikaUi();
      saveSuikaState();
    }

    function getPointerLogicalX(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width) return W / 2;
      return ((e.clientX - rect.left) / rect.width) * W;
    }

    function dropBall() {
      if (gameOver) return;
      const now = performance.now();
      if (now - lastDropAt < DROP_COOLDOWN_MS) return;
      lastDropAt = now;
      const tObj = SUIKA_TIERS[curTier];
      const x = clampAim(aimX, curTier);
      balls.push({
        id: nextId++,
        tier: curTier,
        x,
        y: 44,
        vx: (Math.random() - 0.5) * 8,
        vy: 15,
        r: tObj.r,
        rot: 0,
        vrot: 0,
        age: 0,
        scale: 1
      });
      curTier = nextTier;
      nextTier = randSpawnTier();
      aimX = clampAim(aimX, curTier);
      renderNextPreview();
      saveSuikaState();
    }

    const onPointerMove = e => {
      aimX = clampAim(getPointerLogicalX(e), curTier);
    };
    const onPointerDown = e => {
      if (e.button !== undefined && e.button !== 0) return;
      aimX = clampAim(getPointerLogicalX(e), curTier);
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    };
    const onPointerUp = e => {
      if (e.button !== undefined && e.button !== 0) return;
      aimX = clampAim(getPointerLogicalX(e), curTier);
      dropBall();
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointerup", onPointerUp);

    stage.querySelector("#suikaRestartBtn").onclick = resetGame;
    stage.querySelector("#suikaOverRestartBtn").onclick = resetGame;

    function stepPhysics(dt) {
      const subDt = dt / SUBSTEPS;
      for (const b of balls) {
        b.age += dt;
        if (b.scale > 1) b.scale = Math.max(1, b.scale - dt * 3.2);
      }

      const mergedIds = new Set();
      const pendingSpawns = [];

      for (let s = 0; s < SUBSTEPS; s++) {
        for (const b of balls) {
          b.vy += GRAVITY * subDt;
          b.vx *= Math.pow(0.992, subDt * 60);
          b.vy *= Math.pow(0.996, subDt * 60);
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;
          b.rot += b.vrot * subDt;
          b.vrot *= Math.pow(0.96, subDt * 60);

          if (b.x - b.r < 4) {
            b.x = 4 + b.r;
            b.vx = Math.abs(b.vx) * 0.28;
          } else if (b.x + b.r > W - 4) {
            b.x = W - 4 - b.r;
            b.vx = -Math.abs(b.vx) * 0.28;
          }
          if (b.y + b.r > H - 4) {
            b.y = H - 4 - b.r;
            if (Math.abs(b.vy) > 45) b.vy = -b.vy * 0.22;
            else b.vy = 0;
            b.vx *= 0.90;
            b.vrot = b.vx / b.r;
          }
        }

        for (let i = 0; i < balls.length; i++) {
          const a = balls[i];
          if (mergedIds.has(a.id)) continue;
          for (let j = i + 1; j < balls.length; j++) {
            const b = balls[j];
            if (mergedIds.has(b.id)) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const distSq = dx * dx + dy * dy;
            const minDist = a.r + b.r;
            if (distSq >= minDist * minDist) continue;

            if (a.tier === b.tier) {
              mergedIds.add(a.id);
              mergedIds.add(b.id);
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              if (a.tier < SUIKA_TIERS.length - 1) {
                const nt = a.tier + 1;
                pendingSpawns.push({ tier: nt, x: mx, y: my, vx: (a.vx + b.vx) * 0.25, vy: Math.min(a.vy, b.vy) * 0.2 - 80 });
                addScore(SUIKA_TIERS[nt].pts);
                spawnBurst(mx, my, SUIKA_TIERS[nt].color, 12);
                addPopup(mx, my - 10, `+${SUIKA_TIERS[nt].pts}`, SUIKA_TIERS[nt].color);
              } else {
                addScore(4096);
                spawnBurst(mx, my, "#ffe8a3", 28);
                addPopup(mx, my - 12, "+4096", "#ffe8a3");
                maxBannerText = gt("suikaMaxMerge");
                maxBannerTimer = 2.6;
              }
              break;
            }

            const dist = Math.sqrt(distSq) || 0.001;
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = minDist - dist;
            const ma = a.r * a.r;
            const mb = b.r * b.r;
            const invSum = 1 / (ma + mb);
            a.x -= nx * overlap * (mb * invSum);
            a.y -= ny * overlap * (mb * invSum);
            b.x += nx * overlap * (ma * invSum);
            b.y += ny * overlap * (ma * invSum);

            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const e = 0.22;
              const imp = (-(1 + e) * vn) / (1 / ma + 1 / mb);
              a.vx -= (imp * nx) / ma;
              a.vy -= (imp * ny) / ma;
              b.vx += (imp * nx) / mb;
              b.vy += (imp * ny) / mb;

              const tx = -ny;
              const ty = nx;
              const vt = rvx * tx + rvy * ty;
              const fric = Math.max(-0.08 * imp, Math.min(0.08 * imp, -vt * 0.25));
              a.vx -= (fric * tx) / ma;
              a.vy -= (fric * ty) / ma;
              b.vx += (fric * tx) / mb;
              b.vy += (fric * ty) / mb;
              a.vrot -= (fric / ma) * 0.12;
              b.vrot += (fric / mb) * 0.12;
            }
          }
        }
      }

      const hadMerge = mergedIds.size > 0;
      const wasGameOver = gameOver;
      if (hadMerge) {
        balls = balls.filter(b => !mergedIds.has(b.id));
      }
      for (const sp of pendingSpawns) {
        const tObj = SUIKA_TIERS[sp.tier];
        balls.push({
          id: nextId++,
          tier: sp.tier,
          x: Math.max(tObj.r + 4, Math.min(W - tObj.r - 4, sp.x)),
          y: Math.max(tObj.r + 4, Math.min(H - tObj.r - 4, sp.y)),
          vx: sp.vx,
          vy: sp.vy,
          r: tObj.r,
          rot: 0,
          vrot: 0,
          age: 0.4,
          scale: 1.24
        });
      }

      // Danger check
      let breaching = false;
      for (const b of balls) {
        if (b.age > 0.85 && b.y - b.r < DANGER_Y) {
          breaching = true;
          break;
        }
      }
      if (breaching) {
        dangerTimer += dt;
        if (dangerTimer >= 2.0) {
          gameOver = true;
          if (overScoreEl) overScoreEl.textContent = String(score);
          if (overEl) overEl.classList.remove("hidden");
          if (bestScore > 0) submitLeaderboardScore(true);
        }
      } else {
        dangerTimer = Math.max(0, dangerTimer - dt * 2.2);
      }

      if (hadMerge || (!wasGameOver && gameOver)) {
        saveSuikaState();
      } else if (balls.length > 0) {
        const anyMoving = balls.some(b => Math.abs(b.vx) > 2 || Math.abs(b.vy) > 2 || Math.abs(b.vrot) > 0.05);
        if (anyMoving || dangerTimer > 0) {
          dirty = true;
          if (performance.now() - lastSavedAt >= 800) saveSuikaState();
        } else if (dirty) {
          saveSuikaState();
        }
      }

      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        p.life -= dt;
      }
      particles = particles.filter(p => p.life > 0);
      for (const pp of popups) {
        pp.y -= 36 * dt;
        pp.life -= dt;
      }
      popups = popups.filter(pp => pp.life > 0);
      if (maxBannerTimer > 0) maxBannerTimer = Math.max(0, maxBannerTimer - dt);
    }

    function drawNeighborCircle(x, y, r, tier, rot, alpha) {
      const tObj = SUIKA_TIERS[tier];
      const img = imgCache.get(tObj.id);
      ctx2d.save();
      ctx2d.globalAlpha = alpha == null ? 1 : alpha;
      ctx2d.translate(x, y);
      if (rot) ctx2d.rotate(rot);

      ctx2d.beginPath();
      ctx2d.arc(0, 0, r, 0, Math.PI * 2);
      ctx2d.fillStyle = "rgba(255,250,240,0.92)";
      ctx2d.fill();
      ctx2d.lineWidth = 3;
      ctx2d.strokeStyle = tObj.color;
      ctx2d.stroke();

      if (img && img.complete && img.naturalWidth > 0) {
        ctx2d.save();
        ctx2d.beginPath();
        ctx2d.arc(0, 0, r - 2.5, 0, Math.PI * 2);
        ctx2d.clip();
        const s = (r - 1.5) * 2;
        ctx2d.drawImage(img, -s / 2, -s / 2, s, s);
        ctx2d.restore();
      } else {
        ctx2d.fillStyle = tObj.color;
        ctx2d.beginPath();
        ctx2d.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.fillStyle = "#1c1c20";
        ctx2d.font = `700 ${Math.max(11, Math.round(r * 0.72))}px sans-serif`;
        ctx2d.textAlign = "center";
        ctx2d.textBaseline = "middle";
        ctx2d.fillText((tObj.ru || "?")[0], 0, 1);
      }
      ctx2d.restore();
    }

    function draw() {
      const isLight = document.documentElement.dataset.theme === "light" || document.documentElement.dataset.tone === "light";
      ctx2d.clearRect(0, 0, W, H);

      // Soft jar background
      const grad = ctx2d.createLinearGradient(0, 0, 0, H);
      if (isLight) {
        grad.addColorStop(0, "rgba(255,252,244,0.85)");
        grad.addColorStop(1, "rgba(241,234,218,0.92)");
      } else {
        grad.addColorStop(0, "rgba(26,30,44,0.72)");
        grad.addColorStop(1, "rgba(18,21,32,0.88)");
      }
      ctx2d.fillStyle = grad;
      ctx2d.fillRect(0, 0, W, H);

      // Danger line
      const dangerRatio = Math.min(1, dangerTimer / 2.0);
      ctx2d.save();
      ctx2d.setLineDash([7, 6]);
      ctx2d.lineWidth = dangerRatio > 0 ? 2.5 : 1.5;
      ctx2d.strokeStyle = dangerRatio > 0
        ? `rgba(244,63,94,${0.55 + Math.sin(performance.now() * 0.015) * 0.35})`
        : (isLight ? "rgba(90,82,66,0.28)" : "rgba(255,255,255,0.18)");
      ctx2d.beginPath();
      ctx2d.moveTo(6, DANGER_Y);
      ctx2d.lineTo(W - 6, DANGER_Y);
      ctx2d.stroke();
      ctx2d.restore();

      if (dangerRatio > 0.08 && !gameOver) {
        ctx2d.fillStyle = "rgba(244,63,94,0.92)";
        ctx2d.font = "600 11px sans-serif";
        ctx2d.textAlign = "center";
        ctx2d.fillText(`${gt("suikaDanger")} (${Math.max(0.1, 2.0 - dangerTimer).toFixed(1)}s)`, W / 2, DANGER_Y - 8);
      }

      // Drop guide & preview
      if (!gameOver && performance.now() - lastDropAt >= DROP_COOLDOWN_MS * 0.65) {
        const px = clampAim(aimX, curTier);
        ctx2d.save();
        ctx2d.setLineDash([4, 5]);
        ctx2d.lineWidth = 1.5;
        ctx2d.strokeStyle = isLight ? "rgba(90,82,66,0.24)" : "rgba(255,255,255,0.18)";
        ctx2d.beginPath();
        ctx2d.moveTo(px, 44);
        ctx2d.lineTo(px, H - 8);
        ctx2d.stroke();
        ctx2d.restore();
        drawNeighborCircle(px, 44, SUIKA_TIERS[curTier].r, curTier, 0, 0.92);
      }

      // Balls
      for (const b of balls) {
        drawNeighborCircle(b.x, b.y, b.r * b.scale, b.tier, b.rot, 1);
      }

      // Particles
      for (const p of particles) {
        ctx2d.save();
        ctx2d.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx2d.fillStyle = p.color;
        ctx2d.beginPath();
        ctx2d.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx2d.fill();
        ctx2d.restore();
      }

      // Popups
      for (const pp of popups) {
        ctx2d.save();
        ctx2d.globalAlpha = Math.max(0, pp.life / pp.maxLife);
        ctx2d.font = "700 15px sans-serif";
        ctx2d.textAlign = "center";
        ctx2d.lineWidth = 3;
        ctx2d.strokeStyle = "rgba(16,18,28,0.85)";
        ctx2d.strokeText(pp.text, pp.x, pp.y);
        ctx2d.fillStyle = pp.color;
        ctx2d.fillText(pp.text, pp.x, pp.y);
        ctx2d.restore();
      }

      if (maxBannerTimer > 0 && maxBannerText) {
        ctx2d.save();
        ctx2d.fillStyle = "rgba(234,179,84,0.95)";
        ctx2d.font = "800 18px sans-serif";
        ctx2d.textAlign = "center";
        ctx2d.fillText(maxBannerText, W / 2, 130);
        ctx2d.restore();
      }
    }

    function loop(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      if (!gameOver && !document.hidden) stepPhysics(dt);
      draw();
      rafId = requestAnimationFrame(loop);
    }

    const onSaveIfDirty = () => { if (dirty) saveSuikaState(); };
    const onVisibilityChange = () => { if (document.hidden && dirty) saveSuikaState(); };
    const onStorage = e => {
      if (e.key === STORAGE_SUIKA_STATE && e.newValue) {
        const parsed = parseSuikaState(e.newValue);
        if (parsed) {
          applySuikaState(parsed);
          syncSuikaUi();
        }
      } else if (e.key === STORAGE_SUIKA_BEST && e.newValue) {
        bestScore = Math.max(bestScore, Math.max(0, Number(e.newValue) || 0));
        if (bestEl) bestEl.textContent = String(bestScore);
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onSaveIfDirty);
    window.addEventListener("pagehide", onSaveIfDirty);
    window.addEventListener("beforeunload", onSaveIfDirty);
    window.addEventListener("storage", onStorage);

    renderNextPreview();
    rafId = requestAnimationFrame(loop);

    return () => {
      if (dirty) saveSuikaState();
      cancelAnimationFrame(rafId);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onSaveIfDirty);
      window.removeEventListener("pagehide", onSaveIfDirty);
      window.removeEventListener("beforeunload", onSaveIfDirty);
      window.removeEventListener("storage", onStorage);
    };
  }

  /* =========================================================================
     GAME 3: EXPANDED MINI FLOWER GARDEN (2×2 -> 4×4 Cozy Tycoon)
  ========================================================================= */
  function defaultGardenState() {
    return {
      coins: 45,
      unlockedPlots: [5, 6, 9, 10], // 2×2 center of 4×4
      unlockedSpecies: [0],
      discovered: {},
      helpers: { medowlyn: 0, izochi: 0, yunguo: 0, safiri: 0 },
      houseLv: 0,
      decor: {},
      plots: Array.from({ length: 16 }, () => null),
      selectedSpecies: 0,
      selectedColor: "",
      tool: "plant",
      sideTab: "helpers",
      questSp: 0,
      questStep: 0,
      questHave: 0,
      questReadyUnlock: false,
      bonusOrder: null,
      fertUses: 0,
      timerStarted: false,
      elapsedSec: 0,
      allDone: false,
      completedTimeSec: 0
    };
  }

  function loadGardenState(maxSpecies) {
    const base = defaultGardenState();
    try {
      const raw = JSON.parse(safeGet(STORAGE_GARDEN, "null"));
      if (!raw || typeof raw !== "object") return base;
      base.coins = Math.max(0, Math.round(Number(raw.coins) || 45));
      if (Array.isArray(raw.unlockedPlots) && raw.unlockedPlots.length >= 4) {
        base.unlockedPlots = [...new Set(raw.unlockedPlots.filter(i => i >= 0 && i < 16))];
      }
      if (Array.isArray(raw.unlockedSpecies) && raw.unlockedSpecies.length >= 1) {
        base.unlockedSpecies = [...new Set(raw.unlockedSpecies.filter(i => i >= 0 && i < maxSpecies))];
      }
      base.discovered = (raw.discovered && typeof raw.discovered === "object") ? raw.discovered : {};
      if (raw.helpers && typeof raw.helpers === "object") {
        for (const h of GARDEN_HELPERS) {
          base.helpers[h.id] = Math.max(0, Math.min(3, Math.round(Number(raw.helpers[h.id]) || 0)));
        }
      }
      base.houseLv = Math.max(0, Math.min(GARDEN_HOUSES.length - 1, Math.round(Number(raw.houseLv) || 0)));
      base.decor = (raw.decor && typeof raw.decor === "object") ? raw.decor : {};
      base.selectedSpecies = base.unlockedSpecies.includes(Number(raw.selectedSpecies)) ? Number(raw.selectedSpecies) : base.unlockedSpecies[0];
      base.selectedColor = typeof raw.selectedColor === "string" ? raw.selectedColor : "";
      base.tool = ["plant", "water", "fert", "harvest", "remove"].includes(raw.tool) ? raw.tool : "plant";
      base.sideTab = ["helpers", "house"].includes(raw.sideTab) ? raw.sideTab : "helpers";
      base.fertUses = Math.max(0, Math.round(Number(raw.fertUses) || 0));
      base.timerStarted = !!raw.timerStarted;
      base.elapsedSec = Math.max(0, Number(raw.elapsedSec) || 0);
      base.allDone = !!raw.allDone;
      base.completedTimeSec = Math.max(0, Math.round(Number(raw.completedTimeSec) || 0));
      if (typeof raw.questSp === "number" && Number.isFinite(raw.questSp)) {
        base.questSp = Math.max(0, Math.min(maxSpecies, Math.round(raw.questSp)));
        base.questStep = Math.max(0, Math.round(Number(raw.questStep) || 0));
        base.questHave = Math.max(0, Math.round(Number(raw.questHave) || 0));
        base.questReadyUnlock = !!raw.questReadyUnlock && base.questSp + 1 < maxSpecies;
        if (raw.bonusOrder && typeof raw.bonusOrder === "object" && typeof raw.bonusOrder.color === "string") {
          base.bonusOrder = raw.bonusOrder;
        }
      } else {
        base.questSp = Math.max(...base.unlockedSpecies, 0);
        base.questStep = 0;
        base.questHave = 0;
        base.questReadyUnlock = false;
      }
      if (Array.isArray(raw.plots) && raw.plots.length === 16) {
        base.plots = raw.plots.map(p => (p && typeof p === "object" && typeof p.color === "string") ? p : null);
      }
      return base;
    } catch { return base; }
  }

  function mountGarden(stage) {
    const fData = (activeCtx && activeCtx.flowerData) || [];
    const fMeta = (activeCtx && activeCtx.FLOWER_META) || [];
    const getSteps = activeCtx?.getRecipeSteps || (() => ({ steps: [] }));
    const getIconUrl = activeCtx?.flowerIconUrl || (() => "");
    const swatches = activeCtx?.COLOR_SWATCH || {};

    const totalHybrids = fData.reduce((n, f) => n + f[3].length, 0);
    const gs = loadGardenState(fData.length);
    let toastMsg = "";
    let toastTimer = 0;
    let tickId = 0;
    let autoWaterAccum = 0;
    let mutAccum = 0;
    let treeAccum = 0;

    const saveG = () => safeSet(STORAGE_GARDEN, JSON.stringify(gs));
    const colorLabel = c => (activeCtx?.tr ? activeCtx.tr(c) : c);
    const spLabel = si => fData[si] ? (isEn() ? fData[si][1] : fData[si][0]) : "";

    function getSpeciesColors(si) {
      const f = fData[si];
      if (!f) return { bases: [], hybrids: [], steps: [] };
      const recipes = f[3];
      const { steps } = getSteps(recipes);
      const produced = new Set(recipes.map(r => r[2]));
      const baseSet = new Set();
      for (const [p1, p2] of recipes) {
        if (!produced.has(p1)) baseSet.add(p1);
        if (!produced.has(p2)) baseSet.add(p2);
      }
      const hybMap = new Map();
      recipes.forEach((r, j) => {
        if (gs.discovered[`${si}-${j}`]) {
          const prev = hybMap.get(r[2]);
          const tNum = Math.min(steps[j] || 1, 3);
          if (!prev || tNum > prev) hybMap.set(r[2], tNum);
        }
      });
      return {
        bases: [...baseSet],
        hybrids: [...hybMap.entries()].map(([color, tier]) => ({ color, tier })),
        steps
      };
    }

    function getTierOfColor(si, color) {
      const f = fData[si];
      if (!f) return 0;
      const { steps } = getSteps(f[3]);
      let best = 0;
      f[3].forEach((r, j) => {
        if (r[2] === color) best = Math.max(best, Math.min(steps[j] || 1, 3));
      });
      return best;
    }

    function ensureSelectedColor() {
      if (!gs.unlockedSpecies.includes(gs.selectedSpecies)) gs.selectedSpecies = gs.unlockedSpecies[0] || 0;
      const info = getSpeciesColors(gs.selectedSpecies);
      const all = [...info.bases, ...info.hybrids.map(h => h.color)];
      if (!all.includes(gs.selectedColor)) gs.selectedColor = all[0] || "";
    }
    ensureSelectedColor();

    function getCoinMultiplier() {
      const safLv = gs.helpers.safiri || 0;
      const safBonus = [0, 0.35, 0.75, 1.25][safLv] || 0;
      const hBonus = GARDEN_HOUSES[gs.houseLv]?.coinBonus || 0;
      return 1 + safBonus + hBonus;
    }
    function getGrowthMultiplier() {
      const izLv = gs.helpers.izochi || 0;
      const izBonus = [0, 0.40, 0.80, 1.30][izLv] || 0;
      const dBonus = gs.decor.fountain ? 0.25 : 0;
      return 1 + izBonus + dBonus;
    }
    function getMutationBonus() {
      const yLv = gs.helpers.yunguo || 0;
      const yBonus = [0, 0.15, 0.30, 0.50][yLv] || 0;
      const hBonus = GARDEN_HOUSES[gs.houseLv]?.mutBonus || 0;
      const dBonus = gs.decor.hive ? 0.15 : 0;
      return yBonus + hBonus + dBonus;
    }
    function nextPlotCost() {
      const bought = Math.max(0, gs.unlockedPlots.length - 4);
      return PLOT_UNLOCK_COSTS[Math.min(bought, PLOT_UNLOCK_COSTS.length - 1)];
    }
    function nextFertCost() {
      const raw = 15 * Math.pow(1.25, gs.fertUses || 0);
      return raw < 100 ? Math.round(raw) : Math.round(raw / 5) * 5;
    }

    function getSpeciesQuests(si) {
      const f = fData[si];
      if (!f) return [];
      const recipes = f[3];
      const { steps } = getSteps(recipes);
      const produced = new Set(recipes.map(r => r[2]));
      const baseSet = new Set();
      for (const [p1, p2] of recipes) {
        if (!produced.has(p1)) baseSet.add(p1);
        if (!produced.has(p2)) baseSet.add(p2);
      }
      const baseQuests = [...baseSet].map(color => ({ color, tier: 0, need: 2 }));
      const hybMap = new Map();
      recipes.forEach((r, j) => {
        const tier = Math.max(1, Math.min(steps[j] || 1, 3));
        if (!hybMap.has(r[2]) || tier < hybMap.get(r[2])) hybMap.set(r[2], tier);
      });
      const hybQuests = [...hybMap.entries()]
        .map(([color, tier]) => ({ color, tier, need: 1 }))
        .sort((a, b) => a.tier - b.tier);
      return [...baseQuests, ...hybQuests];
    }

    function getQuestReward(si, tier) {
      const baseRew = [15, 60, 240, 900][Math.min(tier || 0, 3)] * (SPECIES_MULTS[si] || 1);
      const chimeMult = gs.decor.chime ? 1.45 : 1;
      return Math.max(10, Math.round(baseRew * chimeMult * getCoinMultiplier()));
    }

    function rollBonusOrder() {
      const si = gs.unlockedSpecies[Math.floor(Math.random() * gs.unlockedSpecies.length)] || 0;
      const list = getSpeciesQuests(si);
      const q = list[Math.floor(Math.random() * list.length)];
      if (!q) return null;
      const nb = ORDER_NEIGHBORS[Math.floor(Math.random() * ORDER_NEIGHBORS.length)];
      return {
        nbId: nb.id, nbRu: nb.ru, nbEn: nb.en,
        si, color: q.color, tier: q.tier, need: q.need, have: 0,
        reward: getQuestReward(si, q.tier)
      };
    }

    function getActiveQuest() {
      if (gs.questReadyUnlock && gs.questSp + 1 < fData.length) {
        return { readyUnlock: true, curSp: gs.questSp, nextSp: gs.questSp + 1 };
      }
      if (gs.questSp < fData.length) {
        const list = getSpeciesQuests(gs.questSp);
        if (!list.length) return null;
        if (gs.questStep >= list.length) {
          if (gs.questSp + 1 < fData.length) {
            gs.questReadyUnlock = true;
            return { readyUnlock: true, curSp: gs.questSp, nextSp: gs.questSp + 1 };
          }
          gs.questSp = fData.length;
        } else {
          const q = list[gs.questStep];
          const nb = ORDER_NEIGHBORS[(gs.questSp * 7 + gs.questStep) % ORDER_NEIGHBORS.length];
          return {
            readyUnlock: false,
            isBonus: false,
            si: gs.questSp,
            step: gs.questStep,
            total: list.length,
            color: q.color,
            tier: q.tier,
            need: q.need,
            have: gs.questHave || 0,
            reward: getQuestReward(gs.questSp, q.tier),
            nbId: nb.id, nbRu: nb.ru, nbEn: nb.en
          };
        }
      }
      if (!gs.bonusOrder) gs.bonusOrder = rollBonusOrder();
      return gs.bonusOrder ? { readyUnlock: false, isBonus: true, ...gs.bonusOrder } : null;
    }

    function unlockNextSpecies() {
      if (!gs.questReadyUnlock) return;
      const nextIdx = gs.questSp + 1;
      if (nextIdx >= fData.length) return;
      if (!gs.unlockedSpecies.includes(nextIdx)) gs.unlockedSpecies.push(nextIdx);
      gs.selectedSpecies = nextIdx;
      gs.selectedColor = "";
      ensureSelectedColor();
      gs.questSp = nextIdx;
      gs.questStep = 0;
      gs.questHave = 0;
      gs.questReadyUnlock = false;
      showToast(gt("gardenUnlockToast", { name: spLabel(nextIdx) }));
      saveG();
      render();
    }

    function showToast(msg) {
      toastMsg = msg;
      toastTimer = 3.2;
      const el = stage.querySelector("#gardenToast");
      if (el) {
        el.textContent = msg;
        el.classList.remove("hidden");
      }
    }

    function flowerImgHtml(si, color) {
      const slug = fMeta[si]?.[0] || "";
      const url = getIconUrl(slug, color);
      const bg = swatches[`${slug}:${color}`] || swatches[color] || "#8ec5b0";
      return `<span class="garden-fl-ico">
        <span class="swatch-lg" style="background:${bg}" aria-hidden="true"></span>
        ${url ? `<img src="${esc(url)}" alt="" loading="lazy" onload="this.style.opacity='1';if(this.previousElementSibling)this.previousElementSibling.remove()" onerror="this.remove()">` : ""}
      </span>`;
    }

    function getNeighbors8(idx) {
      const r = Math.floor(idx / 4);
      const c = idx % 4;
      const out = [];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 4 && nc >= 0 && nc < 4) out.push(nr * 4 + nc);
        }
      }
      return out;
    }

    function render() {
      ensureSelectedColor();
      const si = gs.selectedSpecies;
      const f = fData[si] || ["", "", "", []];
      const info = getSpeciesColors(si);
      const discCount = Object.keys(gs.discovered).length;
      const tierNames = [gt("gardenTier0"), gt("gardenTier1"), gt("gardenTier2"), gt("gardenTier3")];
      const curHouse = GARDEN_HOUSES[gs.houseLv] || GARDEN_HOUSES[0];
      const nextHouse = GARDEN_HOUSES[gs.houseLv + 1] || null;
      const plotPrice = nextPlotCost();

      // House & Decor visual scene strip
      const decorIcons = GARDEN_DECOR.filter(d => !!gs.decor[d.id]).map(d => `<span class="garden-scene-dec" title="${esc(isEn() ? d.en : d.ru)}">${gic(d.icon)}</span>`).join("");
      const bonusTags = [];
      const totalCoinPct = Math.round((getCoinMultiplier() - 1) * 100);
      const totalMutPct = Math.round(getMutationBonus() * 100);
      if (totalCoinPct > 0) bonusTags.push(`<span class="tag">${esc(gt("gardenBonusCoins", { p: totalCoinPct }))}</span>`);
      if (totalMutPct > 0) bonusTags.push(`<span class="tag">${esc(gt("gardenBonusMut", { p: totalMutPct }))}</span>`);
      if (gs.decor.lucatree) bonusTags.push(`<span class="tag tag-accent">${esc(gt("gardenPassiveLine", { c: 15 }))}</span>`);

      // Quest card (sequential per species, no skip; coins strictly for upgrades)
      const aq = getActiveQuest();
      let orderHtml = "";
      if (aq && aq.readyUnlock) {
        orderHtml = `
          <div class="garden-order-card is-ready">
            <span class="garden-ready-ico" aria-hidden="true">${gic("check")}</span>
            <div class="garden-order-info">
              <span class="garden-order-lbl"><b>${esc(gt("gardenQuestReadyTitle", { sp: spLabel(aq.curSp) }))}</b></span>
              <div class="garden-order-req">
                ${flowerImgHtml(aq.nextSp, getSpeciesColors(aq.nextSp).bases[0] || "")}
                <span>${esc(gt("gardenQuestReadySub", { next: spLabel(aq.nextSp) }))}</span>
              </div>
            </div>
            <div class="garden-order-end">
              <button type="button" class="btn btn-sm btn-primary" data-unlock-next-sp="1">${esc(gt("gardenUnlockNextBtn", { name: spLabel(aq.nextSp) }))}</button>
            </div>
          </div>
        `;
      } else if (aq) {
        const qPct = aq.isBonus ? 100 : Math.round((aq.step / Math.max(1, aq.total)) * 100);
        const qLbl = aq.isBonus
          ? `${gt("gardenQuestBonusLbl")} · ${isEn() ? aq.nbEn : aq.nbRu}`
          : `${gt("gardenQuestLbl", { step: aq.step + 1, total: aq.total, sp: spLabel(aq.si) })} · ${isEn() ? aq.nbEn : aq.nbRu}`;
        orderHtml = `
          <div class="garden-order-card">
            <img src="assets/neighbors/${esc(aq.nbId)}.webp" alt="">
            <div class="garden-order-info">
              <span class="garden-order-lbl">${esc(qLbl)}</span>
              <div class="garden-order-req">
                ${flowerImgHtml(aq.si, aq.color)}
                <span>${esc(colorLabel(aq.color))} ${esc(spLabel(aq.si))}</span>
                <b class="num">${aq.have}/${aq.need}</b>
              </div>
              ${aq.isBonus ? "" : `<span class="garden-quest-prog"><i style="width:${qPct}%"></i></span>`}
            </div>
            <div class="garden-order-end">
              <span class="garden-order-rew num">+${fmtCoins(aq.reward)} ${gic("coin")}</span>
            </div>
          </div>
        `;
      }

      const seedPillsHtml = [
        ...info.bases.map(c => ({ c, tier: 0, cost: 0 })),
        ...info.hybrids.map(h => ({ c: h.color, tier: h.tier, cost: seedCost(si, h.tier) }))
      ].map(item => `
        <button type="button" class="garden-seed-btn${gs.selectedColor === item.c ? " active" : ""}${item.tier > 0 ? ` t-${item.tier}` : ""}" data-seed-color="${esc(item.c)}">
          ${flowerImgHtml(si, item.c)}
          <span>${esc(colorLabel(item.c))}</span>
          <small>${item.cost > 0 ? esc(gt("gardenCost", { c: fmtCoins(item.cost) })) : esc(gt("gardenFree"))}</small>
        </button>
      `).join("");

      const plotsHtml = Array.from({ length: 16 }, (_, idx) => {
        if (!gs.unlockedPlots.includes(idx)) {
          const canBuy = gs.coins >= plotPrice;
          return `
            <button type="button" class="garden-plot is-locked${canBuy ? " can-buy" : ""}" data-unlock-plot="${idx}" title="${esc(gt("gardenUnlockPlot"))}">
              <span class="garden-lock-ico" aria-hidden="true">${gic("lock")}</span>
              <span class="garden-lock-cost num">${fmtCoins(plotPrice)} ${gic("coin")}</span>
            </button>
          `;
        }
        const p = gs.plots[idx];
        if (!p) {
          return `
            <button type="button" class="garden-plot is-empty" data-plot="${idx}">
              <span class="garden-empty-plus" aria-hidden="true">+</span>
              <span class="garden-empty-lbl">${esc(gt("gardenEmpty"))}</span>
            </button>
          `;
        }
        const pct = Math.min(100, Math.round(p.progress || 0));
        const wPct = Math.min(100, Math.round(p.water || 0));
        const mature = pct >= 100;
        const tier = p.tier || 0;
        const fertOn = (p.fertTimer || 0) > 0;
        const stKey = fertOn ? "fert" : (wPct > 0 ? "water" : "dry");
        return `
          <button type="button" class="garden-plot${mature ? " is-mature" : ""}${wPct > 0 ? " is-watered" : " is-dry"}${fertOn ? " is-fert" : ""}${tier > 0 ? ` tier-${tier}` : ""}" data-plot="${idx}" title="${esc(spLabel(p.si))} · ${esc(colorLabel(p.color))}">
            ${tier > 0 ? `<span class="garden-tier-pill t-${tier}">${esc(tierNames[tier])}</span>` : ""}
            <span class="garden-drop st-${stKey}" data-st="${stKey}" aria-hidden="true">${gic(stKey)}</span>
            ${flowerImgHtml(p.si, p.color)}
            <span class="garden-plot-name">${esc(colorLabel(p.color))}</span>
            <span class="garden-plot-bar"><i style="width:${pct}%"></i></span>
            <span class="garden-plot-wbar"><i style="width:${wPct}%"></i></span>
            <span class="garden-plot-state">${mature ? esc(gt("gardenMature")) : (wPct > 0 ? `${pct}%` : `${pct}% · ${esc(gt("gardenNoWater"))}`)}</span>
          </button>
        `;
      }).join("");

      // Sidebar Content
      let sideHtml = "";
      if (gs.sideTab === "helpers") {
        sideHtml = `<div class="garden-helpers">${GARDEN_HELPERS.map(h => {
          const lv = gs.helpers[h.id] || 0;
          const maxed = lv >= 3;
          const cost = maxed ? 0 : h.costs[lv];
          const canBuy = !maxed && gs.coins >= cost;
          const vStr = h.vals[Math.max(0, lv - 1)];
          const nextV = h.vals[Math.min(2, lv)];
          const desc = isEn() ? h.descEn : h.descRu;
          return `
            <div class="garden-helper-row${lv > 0 ? " is-hired" : ""}">
              <img src="${esc(h.img)}" alt="">
              <div class="garden-helper-info">
                <b>${esc(isEn() ? h.en : h.ru)} <small class="num">${esc(gt("gardenLv", { lv }))}</small></b>
                <small>${esc(desc.replace("{v}", maxed ? vStr : nextV))}</small>
              </div>
              ${maxed
                ? `<span class="tag tag-accent">${esc(gt("gardenMax"))}</span>`
                : `<button type="button" class="btn btn-sm${canBuy ? " btn-primary" : ""}" data-hire="${esc(h.id)}" ${canBuy ? "" : "disabled"}>${fmtCoins(cost)} ${gic("coin")}</button>`}
            </div>
          `;
        }).join("")}</div>`;
      } else {
        const canUpHouse = !!nextHouse && gs.coins >= nextHouse.cost;
        sideHtml = `
          <div class="garden-house-box">
            <div class="garden-house-cur">
              <span class="garden-house-big">${gic(curHouse.icon)}</span>
              <div>
                <b>${esc(isEn() ? curHouse.en : curHouse.ru)}</b>
                <small class="num">Lv ${curHouse.lv + 1}/${GARDEN_HOUSES.length}</small>
              </div>
            </div>
            ${nextHouse
              ? `<button type="button" class="btn btn-sm${canUpHouse ? " btn-primary" : ""}" id="gardenUpHouseBtn" style="width:100%" ${canUpHouse ? "" : "disabled"}>${gic(nextHouse.icon)} ${esc(isEn() ? nextHouse.en : nextHouse.ru)} · ${fmtCoins(nextHouse.cost)} ${gic("coin")}</button>`
              : `<span class="tag tag-accent" style="align-self:center">${esc(gt("gardenHouseMax"))}</span>`}
          </div>
          <div class="garden-side-title" style="margin-top:12px">${esc(gt("gardenDecorLbl"))}</div>
          <div class="garden-helpers">${GARDEN_DECOR.map(d => {
            const owned = !!gs.decor[d.id];
            const canBuy = !owned && gs.coins >= d.cost;
            return `
              <div class="garden-helper-row${owned ? " is-hired" : ""}">
                <span class="garden-dec-ico">${gic(d.icon)}</span>
                <div class="garden-helper-info">
                  <b>${esc(isEn() ? d.en : d.ru)}</b>
                  <small>${esc(isEn() ? d.descEn : d.descRu)}</small>
                </div>
                ${owned
                  ? `<span class="tag tag-accent">${esc(gt("gardenOwned"))}</span>`
                  : `<button type="button" class="btn btn-sm${canBuy ? " btn-primary" : ""}" data-buy-dec="${esc(d.id)}" ${canBuy ? "" : "disabled"}>${fmtCoins(d.cost)} ${gic("coin")}</button>`}
              </div>
            `;
          }).join("")}</div>
        `;
      }

      const recipesHtml = f[3].map((r, j) => {
        const done = !!gs.discovered[`${si}-${j}`];
        const tNum = Math.min(info.steps[j] || 1, 3);
        return `
          <div class="garden-rec-chip${done ? " is-done" : ""} t-${tNum}">
            ${flowerImgHtml(si, r[0])}
            <span>×</span>
            ${flowerImgHtml(si, r[1])}
            <span>→</span>
            ${flowerImgHtml(si, r[2])}
            <b>${esc(colorLabel(r[2]))}${done ? " ✓" : ""}</b>
          </div>
        `;
      }).join("");

      // Standalone Next Species unlock card (sits under Helpers/House panel)
      const nextSpIdx = fData.findIndex((_, i) => !gs.unlockedSpecies.includes(i));
      let nextSpCardHtml = "";
      if (nextSpIdx >= 0) {
        const nsp = fData[nextSpIdx];
        const nMult = SPECIES_MULTS[nextSpIdx] || 1;
        const curQList = getSpeciesQuests(gs.questSp < fData.length ? gs.questSp : Math.max(0, nextSpIdx - 1));
        const totalSteps = curQList.length || 1;
        const doneSteps = gs.questReadyUnlock ? totalSteps : Math.min(totalSteps, gs.questStep || 0);
        const pct = Math.round((doneSteps / totalSteps) * 100);
        const ready = !!gs.questReadyUnlock && (gs.questSp + 1 === nextSpIdx);
        nextSpCardHtml = `
          <div class="garden-next-sp-card${ready ? " is-ready" : ""}">
            <div class="garden-next-sp-lbl">${ready ? gic("plant") : gic("lock")} ${esc(gt("gardenNextSpecies"))}</div>
            <div class="garden-next-sp-body">
              <span class="garden-sp-thumb">${flowerImgHtml(nextSpIdx, getSpeciesColors(nextSpIdx).bases[0] || "")}</span>
              <div class="garden-helper-info">
                <b>${esc(isEn() ? nsp[1] : nsp[0])}</b>
                <small class="num">${fmtMult(nMult)} ${gic("coin")}</small>
              </div>
            </div>
            <div class="garden-next-sp-hint">${esc(gt("gardenNextLockedHint", { sp: spLabel(gs.questSp < fData.length ? gs.questSp : Math.max(0, nextSpIdx - 1)), done: doneSteps, total: totalSteps }))}</div>
            <span class="garden-next-sp-prog"><i style="width:${pct}%"></i></span>
            <button type="button" class="btn btn-sm${ready ? " btn-primary" : ""}" data-unlock-next-sp="1" style="width:100%" ${ready ? "" : "disabled"}>${ready ? `${gic("plant")} ${esc(gt("gardenUnlockNextBtn", { name: isEn() ? nsp[1] : nsp[0] }))}` : `${gic("lock")} ${doneSteps}/${totalSteps}`}</button>
          </div>
        `;
      } else {
        nextSpCardHtml = `<div class="garden-next-sp-card is-complete">${esc(gt("gardenAllSpeciesOpen"))}</div>`;
      }

      const modeKeyMap = {
        plant: "gardenModePlant",
        water: "gardenModeWater",
        fert: "gardenModeFert",
        harvest: "gardenModeHarvest",
        remove: "gardenModeRemove"
      };
      const modeKey = modeKeyMap[gs.tool] || "gardenModePlant";
      const fertCostStr = fmtCoins(nextFertCost());
      const modeText = gs.tool === "fert" ? gt(modeKey, { c: fertCostStr }) : gt(modeKey);

      stage.innerHTML = `
        <div class="card garden-wrap">
          <div class="garden-scene-bar">
            <div class="garden-scene-left">
              <span class="garden-house-ico">${gic(curHouse.icon)}</span>
              <b>${esc(isEn() ? curHouse.en : curHouse.ru)}</b>
              <div class="garden-scene-decs">${decorIcons}</div>
            </div>
            <div class="garden-scene-bonuses">${bonusTags.join("")}<span class="garden-timer-chip" id="gardenTimerChip">${gic("clock")}<span class="num" id="gardenTimerVal">${gs.allDone ? `${esc(gt("gardenTimerDone"))} ${fmtDuration(gs.completedTimeSec || gs.elapsedSec)}` : fmtDuration(gs.elapsedSec)}</span></span></div>
          </div>

          ${orderHtml}

          <div id="gardenToast" class="garden-toast${toastMsg && toastTimer > 0 ? "" : " hidden"}">${esc(toastMsg)}</div>

          <div class="garden-layout">
            <div class="garden-main">
              <div class="garden-controls">
                <select id="gardenSpeciesSel" class="select" aria-label="${esc(gt("gardenSpecies"))}">
                  ${gs.unlockedSpecies.map(idx => `<option value="${idx}" ${idx === si ? "selected" : ""}>${esc(spLabel(idx))} (${fmtMult(SPECIES_MULTS[idx] || 1)})</option>`).join("")}
                </select>
                <div class="garden-seeds">${seedPillsHtml}</div>
              </div>
              <div class="garden-dock" role="group" aria-label="${esc(gt("gardenToolPlant"))}">
                <button type="button" class="gtool-btn gtool-plant${gs.tool === "plant" ? " active" : ""}" data-gtool="plant">${gic("plant")}<span>${esc(gt("gardenToolPlant"))}</span></button>
                <button type="button" class="gtool-btn gtool-water${gs.tool === "water" ? " active" : ""}" data-gtool="water">${gic("water")}<span>${esc(gt("gardenToolWater"))}</span></button>
                <button type="button" class="gtool-btn gtool-fert${gs.tool === "fert" ? " active" : ""}" data-gtool="fert">${gic("fert")}<span>${esc(gt("gardenToolFert", { c: fertCostStr }))}</span></button>
                <button type="button" class="gtool-btn gtool-harvest${gs.tool === "harvest" ? " active" : ""}" data-gtool="harvest">${gic("harvest")}<span>${esc(gt("gardenToolHarvest"))}</span></button>
                <button type="button" class="gtool-btn gtool-remove${gs.tool === "remove" ? " active" : ""}" data-gtool="remove">${gic("remove")}<span>${esc(gt("gardenToolRemove"))}</span></button>
              </div>
              <div class="garden-mode-bar m-${gs.tool}" id="gardenModeBar">${esc(modeText)}</div>
              <div class="garden-grid-wrap">
                <div class="garden-grid grid-4 tool-${gs.tool}" id="gardenGrid">${plotsHtml}</div>
                ${!gs.timerStarted ? `<div class="garden-start-overlay" id="gardenStartOverlay"><div class="garden-start-box"><p>${esc(gt("gardenWaitStart"))}</p><button type="button" class="btn btn-primary" data-garden-start="1">${gic("clock")}<span>${esc(gt("gardenTimerStart"))}</span></button></div></div>` : ""}
              </div>
              <div class="suika-hint" style="max-width:none">${esc(gt("gardenHint"))}</div>
            </div>

            <aside class="garden-side-col">
              <div class="garden-wallet-card">
                <div class="garden-wallet-coins">
                  <span class="garden-wallet-ico" aria-hidden="true">${gic("coin")}</span>
                  <b class="num" id="gardenCoinsVal">${fmtCoins(gs.coins)}</b>
                  <small>${esc(gt("gardenCoins"))}</small>
                </div>
                <div class="garden-wallet-sub">
                  <span class="garden-wstat">${gic("hybrid")} <b class="num" id="gardenFoundVal">${discCount}/${totalHybrids}</b> <small>${esc(gt("gardenFound"))}</small></span>
                  <span class="garden-wstat">${gic("grid")} <b class="num">${gs.unlockedPlots.length}/16</b> <small>${esc(gt("gardenPlots"))}</small></span>
                </div>
              </div>

              <div class="garden-side">
                <div class="garden-side-tabs">
                  <button type="button" class="home-pill${gs.sideTab === "helpers" ? " active" : ""}" data-gside="helpers">${gic("helpers")}<span>${esc(gt("gardenSideHelpers"))}</span></button>
                  <button type="button" class="home-pill${gs.sideTab === "house" ? " active" : ""}" data-gside="house">${gic("house")}<span>${esc(gt("gardenSideHouse"))}</span></button>
                </div>
                ${sideHtml}
              </div>

              ${nextSpCardHtml}

              ${!gs.timerStarted
                ? `<button type="button" class="btn btn-sm btn-primary" id="gardenStartBtn" data-garden-start="1" style="width:100%">${gic("clock")}<span>${esc(gt("gardenTimerStart"))}</span></button>`
                : `<button type="button" class="btn btn-sm btn-danger" id="gardenResetBtn" style="width:100%">${esc(gt("gardenReset"))}</button>`}
            </aside>
          </div>

          <div class="garden-recipes-box">
            <div class="garden-side-title">${esc(gt("gardenRecipes"))} · ${esc(spLabel(si))}</div>
            <div class="garden-recipes">${recipesHtml}</div>
          </div>
        </div>
      `;

      stage.querySelector("#gardenSpeciesSel").onchange = e => {
        gs.selectedSpecies = Number(e.target.value) || 0;
        gs.selectedColor = "";
        ensureSelectedColor();
        saveG();
        render();
      };
      stage.querySelectorAll("[data-seed-color]").forEach(btn => {
        btn.onclick = () => { gs.selectedColor = btn.dataset.seedColor; gs.tool = "plant"; saveG(); render(); };
      });
      stage.querySelectorAll("[data-gtool]").forEach(btn => {
        btn.onclick = () => { gs.tool = btn.dataset.gtool; saveG(); render(); };
      });
      stage.querySelectorAll("[data-gside]").forEach(btn => {
        btn.onclick = () => { gs.sideTab = btn.dataset.gside; saveG(); render(); };
      });
      stage.querySelectorAll("[data-unlock-plot]").forEach(btn => {
        btn.onclick = () => {
          if (!gs.timerStarted) { showToast(gt("gardenWaitStart")); return; }
          const idx = Number(btn.dataset.unlockPlot);
          const cost = nextPlotCost();
          if (gs.unlockedPlots.includes(idx)) return;
          if (gs.coins < cost) { showToast(gt("gardenNeedCoins")); return; }
          gs.coins -= cost;
          gs.unlockedPlots.push(idx);
          saveG();
          render();
        };
      });
      stage.querySelectorAll("[data-plot]").forEach(btn => {
        btn.onclick = () => onPlotClick(Number(btn.dataset.plot));
      });
      stage.querySelectorAll("[data-unlock-next-sp]").forEach(btn => {
        btn.onclick = unlockNextSpecies;
      });
      stage.querySelectorAll("[data-hire]").forEach(btn => {
        btn.onclick = () => {
          if (!gs.timerStarted) { showToast(gt("gardenWaitStart")); return; }
          const h = GARDEN_HELPERS.find(x => x.id === btn.dataset.hire);
          const lv = h ? (gs.helpers[h.id] || 0) : 99;
          if (!h || lv >= 3) return;
          const cost = h.costs[lv];
          if (gs.coins < cost) return;
          gs.coins -= cost;
          gs.helpers[h.id] = lv + 1;
          saveG();
          render();
        };
      });
      const upHouseBtn = stage.querySelector("#gardenUpHouseBtn");
      if (upHouseBtn) upHouseBtn.onclick = () => {
        if (!gs.timerStarted) { showToast(gt("gardenWaitStart")); return; }
        const nxt = GARDEN_HOUSES[gs.houseLv + 1];
        if (!nxt || gs.coins < nxt.cost) return;
        gs.coins -= nxt.cost;
        gs.houseLv += 1;
        showToast(gt("gardenUnlockToast", { name: isEn() ? nxt.en : nxt.ru }));
        saveG();
        render();
      };
      stage.querySelectorAll("[data-buy-dec]").forEach(btn => {
        btn.onclick = () => {
          if (!gs.timerStarted) { showToast(gt("gardenWaitStart")); return; }
          const d = GARDEN_DECOR.find(x => x.id === btn.dataset.buyDec);
          if (!d || gs.decor[d.id] || gs.coins < d.cost) return;
          gs.coins -= d.cost;
          gs.decor[d.id] = true;
          showToast(gt("gardenUnlockToast", { name: isEn() ? d.en : d.ru }));
          saveG();
          render();
        };
      });
      function startGardenRun() {
        const untouched = gs.unlockedSpecies.length === 1 && gs.questStep === 0 && gs.questHave === 0 && Object.keys(gs.discovered).length === 0 && gs.unlockedPlots.length === 4 && gs.plots.every(p => !p);
        if (untouched) {
          gs.timerStarted = true;
          gs.elapsedSec = 0;
          gs.allDone = false;
          gs.completedTimeSec = 0;
        } else {
          if (!confirm(gt("gardenStartResetConfirm"))) return;
          Object.assign(gs, defaultGardenState(), { timerStarted: true });
        }
        saveG();
        render();
      }
      stage.querySelectorAll("[data-garden-start]").forEach(btn => {
        btn.onclick = startGardenRun;
      });
      const resetBtn = stage.querySelector("#gardenResetBtn");
      if (resetBtn) resetBtn.onclick = () => {
        if (!confirm(gt("gardenResetConfirm"))) return;
        Object.assign(gs, defaultGardenState());
        saveG();
        render();
      };
    }

    function onPlotClick(idx) {
      if (!gs.timerStarted) { showToast(gt("gardenWaitStart")); return; }
      const p = gs.plots[idx];
      if (!p) {
        if (gs.tool !== "plant") return;
        ensureSelectedColor();
        const tier = getTierOfColor(gs.selectedSpecies, gs.selectedColor);
        const cost = seedCost(gs.selectedSpecies, tier);
        if (cost > 0 && gs.coins < cost) { showToast(gt("gardenNeedCoins")); return; }
        if (cost > 0) gs.coins -= cost;
        // Starts DRY (water: 0) so watering & Medowlyn actually matter!
        gs.plots[idx] = {
          si: gs.selectedSpecies,
          color: gs.selectedColor,
          tier,
          progress: 0,
          water: 0,
          fertTimer: 0
        };
        saveG();
        render();
        return;
      }

      const mature = (p.progress || 0) >= 100;
      if (gs.tool === "remove") {
        gs.plots[idx] = null;
        showToast(gt("gardenRemoved"));
        saveG();
        render();
        return;
      }

      if (gs.tool === "fert") {
        const fCost = nextFertCost();
        if (gs.coins < fCost) { showToast(gt("gardenNeedCoins")); return; }
        gs.coins -= fCost;
        gs.fertUses = (gs.fertUses || 0) + 1;
        p.fertTimer = 35;
        p.water = 100;
        if (!mature) p.progress = Math.min(100, (p.progress || 0) + 35);
        saveG();
        render();
        return;
      }

      if (gs.tool === "harvest") {
        if (!mature) return;
        const baseRew = [6, 35, 160, 650][Math.min(p.tier || 0, 3)];
        const spMult = SPECIES_MULTS[p.si] || 1;
        const gain = Math.round(baseRew * spMult * getCoinMultiplier());
        gs.coins += gain;
        let msg = gt("gardenHarvested", { coins: fmtCoins(gain) });
        const aq = getActiveQuest();
        if (aq && !aq.readyUnlock && aq.si === p.si && aq.color === p.color) {
          if (aq.isBonus && gs.bonusOrder) {
            gs.bonusOrder.have = (gs.bonusOrder.have || 0) + 1;
            if (gs.bonusOrder.have >= gs.bonusOrder.need) {
              gs.coins += gs.bonusOrder.reward;
              msg = gt("gardenQuestDone", { c: fmtCoins(gs.bonusOrder.reward) });
              gs.bonusOrder = rollBonusOrder();
            }
          } else {
            gs.questHave = (gs.questHave || 0) + 1;
            if (gs.questHave >= aq.need) {
              gs.coins += aq.reward;
              msg = gt("gardenQuestDone", { c: fmtCoins(aq.reward) });
              gs.questStep = (gs.questStep || 0) + 1;
              gs.questHave = 0;
              if (gs.questStep >= aq.total) {
                if (gs.questSp + 1 < fData.length) {
                  gs.questReadyUnlock = true;
                } else {
                  gs.questSp = fData.length;
                  if (gs.timerStarted && !gs.allDone) {
                    gs.allDone = true;
                    gs.completedTimeSec = Math.max(1, Math.round(gs.elapsedSec || 0));
                    submitLeaderboardScore(true);
                  }
                  gs.bonusOrder = rollBonusOrder();
                }
              }
            }
          }
        }
        gs.plots[idx] = null;
        showToast(msg);
        saveG();
        render();
        return;
      }

      // Water! (Both "water" mode and polite tap on a planted plot in "plant" mode)
      p.water = 100;
      if (!mature) p.progress = Math.min(100, (p.progress || 0) + 15);
      saveG();
      patchPlotsUi();
    }

    function patchPlotsUi() {
      const cEl = stage.querySelector("#gardenCoinsVal");
      const fEl = stage.querySelector("#gardenFoundVal");
      const tEl = stage.querySelector("#gardenTimerVal");
      if (cEl) cEl.textContent = fmtCoins(gs.coins);
      if (fEl) fEl.textContent = `${Object.keys(gs.discovered).length}/${totalHybrids}`;
      if (tEl) tEl.textContent = gs.allDone ? `${gt("gardenTimerDone")} ${fmtDuration(gs.completedTimeSec || gs.elapsedSec)}` : fmtDuration(gs.elapsedSec);
      for (const idx of gs.unlockedPlots) {
        const p = gs.plots[idx];
        const btn = stage.querySelector(`[data-plot="${idx}"]`);
        if (!p || !btn || btn.classList.contains("is-empty")) continue;
        const pct = Math.min(100, Math.round(p.progress || 0));
        const wPct = Math.min(100, Math.round(p.water || 0));
        const mature = pct >= 100;
        const fertOn = (p.fertTimer || 0) > 0;
        btn.classList.toggle("is-mature", mature);
        btn.classList.toggle("is-watered", wPct > 0);
        btn.classList.toggle("is-dry", wPct <= 0);
        btn.classList.toggle("is-fert", fertOn);
        const bar = btn.querySelector(".garden-plot-bar i");
        if (bar) bar.style.width = `${pct}%`;
        const wbar = btn.querySelector(".garden-plot-wbar i");
        if (wbar) wbar.style.width = `${wPct}%`;
        const drop = btn.querySelector(".garden-drop");
        const stKey = fertOn ? "fert" : (wPct > 0 ? "water" : "dry");
        if (drop && drop.dataset.st !== stKey) {
          drop.dataset.st = stKey;
          drop.className = `garden-drop st-${stKey}`;
          drop.innerHTML = gic(stKey);
        }
        const st = btn.querySelector(".garden-plot-state");
        if (st) st.textContent = mature ? gt("gardenMature") : (wPct > 0 ? `${pct}%` : `${pct}% · ${gt("gardenNoWater")}`);
      }
      // Keep locked plots, helpers, house & decor affordability crisp
      const pCost = nextPlotCost();
      stage.querySelectorAll("[data-unlock-plot]").forEach(btn => {
        btn.classList.toggle("can-buy", gs.coins >= pCost);
      });
      stage.querySelectorAll("[data-hire]").forEach(btn => {
        const h = GARDEN_HELPERS.find(x => x.id === btn.dataset.hire);
        const lv = h ? (gs.helpers[h.id] || 0) : 99;
        if (!h || lv >= 3) return;
        const canBuy = gs.coins >= h.costs[lv];
        btn.disabled = !canBuy;
        btn.classList.toggle("btn-primary", canBuy);
      });
      const upHouseBtn = stage.querySelector("#gardenUpHouseBtn");
      if (upHouseBtn) {
        const nxt = GARDEN_HOUSES[gs.houseLv + 1];
        if (nxt) {
          const canBuy = gs.coins >= nxt.cost;
          upHouseBtn.disabled = !canBuy;
          upHouseBtn.classList.toggle("btn-primary", canBuy);
        }
      }
      stage.querySelectorAll("[data-buy-dec]").forEach(btn => {
        const d = GARDEN_DECOR.find(x => x.id === btn.dataset.buyDec);
        if (!d || gs.decor[d.id]) return;
        const canBuy = gs.coins >= d.cost;
        btn.disabled = !canBuy;
        btn.classList.toggle("btn-primary", canBuy);
      });
    }

    function tick() {
      if (document.hidden || !gs.timerStarted) return;
      let changed = false;
      let structuralChange = false;
      const dt = 0.5;
      if (gs.timerStarted && !gs.allDone) {
        gs.elapsedSec = (gs.elapsedSec || 0) + dt;
        changed = true;
      }
      const growMult = getGrowthMultiplier();
      const waterDrain = gs.decor.lantern ? (100 / 24) : (100 / 16);

      // Medowlyn auto-water
      const medLv = gs.helpers.medowlyn || 0;
      if (medLv > 0) {
        const interval = [999, 6.0, 3.5, 2.0][medLv];
        autoWaterAccum += dt;
        if (autoWaterAccum >= interval) {
          autoWaterAccum = 0;
          const dryIdx = gs.unlockedPlots.find(i => gs.plots[i] && (gs.plots[i].water || 0) < 35);
          if (dryIdx !== undefined) {
            gs.plots[dryIdx].water = 100;
            changed = true;
          }
        }
      }

      // Passive Luca Tree
      if (gs.decor.lucatree) {
        treeAccum += dt;
        if (treeAccum >= 5.0) {
          treeAccum -= 5.0;
          gs.coins += 15;
          changed = true;
        }
      }

      for (const i of gs.unlockedPlots) {
        const p = gs.plots[i];
        if (!p) continue;
        if ((p.water || 0) > 0) {
          p.water = Math.max(0, p.water - waterDrain * dt);
          changed = true;
        }
        if ((p.fertTimer || 0) > 0) {
          p.fertTimer = Math.max(0, p.fertTimer - dt);
          changed = true;
        }
        if ((p.progress || 0) < 100) {
          // Dry flowers grow very slowly (~90s); watered flowers grow in ~22s (faster with Isaki/Fountain)
          const baseSec = (p.water || 0) > 0 ? 22.0 : 90.0;
          p.progress = Math.min(100, (p.progress || 0) + (100 / baseSec) * dt * growMult);
          changed = true;
        }
      }

      // Mutation check every 3.5s on EMPTY unlocked plots next to 2 WATERED mature same-species parents
      mutAccum += dt;
      if (mutAccum >= 3.5) {
        mutAccum = 0;
        const emptyIdxs = gs.unlockedPlots.filter(i => !gs.plots[i]);
        for (const ei of emptyIdxs) {
          const adj = getNeighbors8(ei)
            .filter(ni => gs.unlockedPlots.includes(ni))
            .map(ni => gs.plots[ni])
            .filter(p => p && (p.progress || 0) >= 100 && (p.water || 0) > 0);
          if (adj.length < 2) continue;
          const candidates = [];
          for (let a = 0; a < adj.length; a++) {
            for (let b = a + 1; b < adj.length; b++) {
              const pa = adj[a], pb = adj[b];
              if (pa.si !== pb.si) continue;
              const f = fData[pa.si];
              if (!f) continue;
              const { steps } = getSteps(f[3]);
              f[3].forEach((r, j) => {
                if ((r[0] === pa.color && r[1] === pb.color) || (r[0] === pb.color && r[1] === pa.color)) {
                  candidates.push({
                    si: pa.si, j, color: r[2],
                    tier: Math.min(steps[j] || 1, 3),
                    fert: (pa.fertTimer || 0) > 0 || (pb.fertTimer || 0) > 0
                  });
                }
              });
            }
          }
          if (!candidates.length) continue;
          const undisc = candidates.filter(c => !gs.discovered[`${c.si}-${c.j}`]);
          const pick = (undisc.length && Math.random() < 0.72)
            ? undisc[Math.floor(Math.random() * undisc.length)]
            : candidates[Math.floor(Math.random() * candidates.length)];
          const tierBase = [0.14, 0.14, 0.07, 0.035][pick.tier] || 0.07;
          const chance = Math.min(0.85, (tierBase + getMutationBonus() * 0.28) * (pick.fert ? 2.5 : 1));
          if (Math.random() < chance) {
            gs.plots[ei] = {
              si: pick.si,
              color: pick.color,
              tier: pick.tier,
              progress: 10,
              water: 65,
              fertTimer: 0
            };
            const dk = `${pick.si}-${pick.j}`;
            if (!gs.discovered[dk]) {
              gs.discovered[dk] = true;
              const bonus = Math.round(([20, 50, 220, 850][pick.tier] || 50) * (SPECIES_MULTS[pick.si] || 1));
              gs.coins += bonus;
              showToast(gt("gardenNewHybrid", { name: `${colorLabel(pick.color)} ${spLabel(pick.si)}`, coins: fmtCoins(bonus) }));
            }
            changed = true;
            structuralChange = true;
          }
        }
      }

      if (toastTimer > 0) {
        toastTimer = Math.max(0, toastTimer - dt);
        if (toastTimer === 0) {
          const el = stage.querySelector("#gardenToast");
          if (el) el.classList.add("hidden");
        }
      }

      if (changed) {
        saveG();
        if (structuralChange && document.activeElement?.id !== "gardenSpeciesSel") render();
        else patchPlotsUi();
      }
    }

    render();
    tickId = setInterval(tick, 500);

    return () => clearInterval(tickId);
  }

  /* =========================================================================
     LEADERBOARD (Suika Score + Mini-Garden Time)
  ========================================================================= */
  function mountLeaderboard(stage) {
    let disposed = false;
    const local0 = readLocalStats();
    const myId = local0.id;

    const fmtLocalGarden = st => st.garden_done ? `${gt("gardenTimerDone")} ${fmtDuration(st.garden_time_sec)}` : `${st.garden_species}/13`;

    stage.innerHTML = `
      <div class="card lb-bar">
        <div class="lb-bar-info">
          <div class="lb-sync-hint" id="lbSyncHint">${esc(gt("lbSyncHint", { score: local0.suika_best, garden: fmtLocalGarden(local0) }))}</div>
          <div class="lb-msg" id="lbMsg"></div>
        </div>
        <div class="lb-bar-row">
          <input id="lbNickInput" class="input lb-nick-inp" type="text" maxlength="24" value="${esc(local0.nick)}" placeholder="${esc(gt("lbYourNick"))}">
          <button type="button" class="btn btn-primary" id="lbSubmitBtn">${esc(gt("lbSubmit"))}</button>
          <button type="button" class="btn" id="lbRefreshBtn">${gic("refresh")}<span>${esc(gt("lbRefresh"))}</span></button>
        </div>
      </div>
      <div class="lb-grid">
        <section class="card lb-card">
          <div class="lb-head">${gic("merge")}<h3>${esc(gt("lbSuikaTitle"))}</h3></div>
          <div class="lb-list" id="lbSuikaList"><div class="lb-empty">${esc(gt("lbLoading"))}</div></div>
        </section>
        <section class="card lb-card">
          <div class="lb-head">${gic("clock")}<h3>${esc(gt("lbGardenTitle"))}</h3></div>
          <div class="lb-list" id="lbGardenList"><div class="lb-empty">${esc(gt("lbLoading"))}</div></div>
        </section>
      </div>
    `;

    function avatarHtml(row) {
      const avUrl = activeCtx?.resolveAvatarUrl?.(row.avatar || "", row.fav_neighbor || "") || "";
      if (avUrl) return `<img class="lb-av" src="${esc(avUrl)}" alt="" loading="lazy">`;
      const ch = ((row.nick || "?").trim()[0] || "?").toUpperCase();
      return `<span class="lb-av lb-av-fb">${esc(ch)}</span>`;
    }

    function renderRows(el, list, mode) {
      if (!el) return;
      if (!list.length) {
        el.innerHTML = `<div class="lb-empty">${esc(mode === "garden" ? gt("lbGardenEmpty") : gt("lbEmpty"))}</div>`;
        return;
      }
      el.innerHTML = list.map((row, idx) => {
        const rank = idx + 1;
        const isMe = row.id === myId;
        const rCls = rank <= 3 ? ` r-${rank}` : "";
        const metric = mode === "suika"
          ? `<b class="lb-val num">${Math.round(Number(row.suika_best) || 0)}</b>`
          : `<div class="lb-metric-col">
               <b class="lb-val num">${fmtDuration(row.garden_time_sec)}</b>
               <span class="lb-sub num">${row.garden_done ? esc(gt("lbFinished")) : esc(gt("lbProgress", { sp: row.garden_species || 1, hyb: row.garden_hybrids || 0 }))}</span>
             </div>`;
        const showYouTag = isMe && (row.nick || "") !== gt("lbYou");
        return `
          <div class="lb-row${isMe ? " is-me" : ""}">
            <span class="lb-rank num${rCls}">#${rank}</span>
            ${avatarHtml(row)}
            <span class="lb-name">${esc(row.nick || gt("lbYou"))}${showYouTag ? ` <span class="tag tag-accent">${esc(gt("lbYou"))}</span>` : ""}</span>
            ${metric}
          </div>
        `;
      }).join("");
    }

    async function loadAndRender() {
      const sEl = stage.querySelector("#lbSuikaList");
      const gEl = stage.querySelector("#lbGardenList");
      const msgEl = stage.querySelector("#lbMsg");
      const hintEl = stage.querySelector("#lbSyncHint");
      const curLocal = readLocalStats();
      if (hintEl) {
        hintEl.textContent = gt("lbSyncHint", { score: curLocal.suika_best, garden: fmtLocalGarden(curLocal) });
      }
      const res = await fetchLeaderboard();
      if (disposed) return;
      renderRows(sEl, res.suikaTop || [], "suika");
      renderRows(gEl, res.gardenTop || [], "garden");
      if (msgEl) {
        if (res.offline) {
          msgEl.textContent = gt("lbOffline");
          msgEl.className = "lb-msg is-muted";
        } else if (msgEl.className === "lb-msg is-muted") {
          msgEl.textContent = "";
        }
      }
    }

    const submitBtn = stage.querySelector("#lbSubmitBtn");
    const refreshBtn = stage.querySelector("#lbRefreshBtn");
    const nickInp = stage.querySelector("#lbNickInput");
    const msgEl = stage.querySelector("#lbMsg");

    if (submitBtn) submitBtn.onclick = async () => {
      const nick = (nickInp ? nickInp.value : "").trim().slice(0, 24);
      if (nick.length < 2) {
        if (msgEl) { msgEl.textContent = gt("lbNeedNick"); msgEl.className = "lb-msg is-err"; }
        return;
      }
      if (activeCtx?.setProfileNick) activeCtx.setProfileNick(nick);
      submitBtn.disabled = true;
      const res = await submitLeaderboardScore(false, nick);
      if (disposed) return;
      submitBtn.disabled = false;
      if (res.ok) {
        if (msgEl) { msgEl.textContent = gt("lbSavedOk"); msgEl.className = "lb-msg is-ok"; }
        await loadAndRender();
      } else if (res.reason === "play") {
        if (msgEl) { msgEl.textContent = gt("lbNeedPlay"); msgEl.className = "lb-msg is-err"; }
      } else if (res.missingTable) {
        if (msgEl) { msgEl.textContent = gt("lbOffline"); msgEl.className = "lb-msg is-muted"; }
      } else {
        if (msgEl) { msgEl.textContent = res.error || gt("lbOffline"); msgEl.className = "lb-msg is-err"; }
      }
    };

    if (refreshBtn) refreshBtn.onclick = () => loadAndRender();

    loadAndRender();
    return () => { disposed = true; };
  }

  window.PPT_GAMES = { mount, unmount, getSubTab };
})();
