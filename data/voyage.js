/* ==========================================================
   Petit Planet Tracker — Starsea Voyage (Астровояж)
   3 galactic zones, 36 islets, interactive star map,
   spawn odds, companion tips, & live tracker integration.
========================================================== */
(function () {
  "use strict";

  const ZONES = [
    {
      id: "h83",
      code: "H83",
      ru: "Хэся · H83",
      en: "Hexia H83",
      fullRu: "Галактика Хэся · Сектор H83",
      fullEn: "Hexia Galaxy · Zone H83",
      galaxyRu: "Хэся",
      galaxyEn: "Hexia",
      ratio: "1425 / 1365",
      station: [41.31, 59.45],
      accent: "#60a5fa",
      chestSetRu: "Сбор урожая",
      chestSetEn: "Grainharvester's",
      eventNeighbors: [],
      firstNeighbors: [
        { id: "manman", noteRu: "Островок импровизаций", noteEn: "Improv Reel Islet" },
        { id: "dorje", noteRu: "Островок сумеречного взморья", noteEn: "Duskshore Islet" },
        { id: "izochi", noteRu: "Островок стрекота · в вояже при старте в Тафисе", noteEn: "Insect Chorus Islet · Starsea if Taffeh start" }
      ]
    },
    {
      id: "t31",
      code: "T31",
      ru: "Тафис · T31",
      en: "Taffeh T31",
      fullRu: "Галактика Тафис · Сектор T31",
      fullEn: "Taffeh Galaxy · Zone T31",
      galaxyRu: "Тафис",
      galaxyEn: "Taffeh",
      ratio: "1440 / 1382",
      station: [42.2, 40.25],
      accent: "#f59e0b",
      chestSetRu: "Подсолнух",
      chestSetEn: "Sunflower",
      eventNeighbors: [],
      firstNeighbors: [
        { id: "hapeno", noteRu: "Островок перекрёстка путей", noteEn: "Patrol Crossing Islet" },
        { id: "tika", noteRu: "Островок спелых плодов", noteEn: "Fruit-Laden Islet" },
        { id: "safiri", noteRu: "Островок лесного приюта · в вояже при старте в Хэся", noteEn: "Treelodge Islet · Starsea if Hexia start" }
      ]
    },
    {
      id: "h84",
      code: "H84",
      ru: "Снежный сезон · H84",
      en: "Snowfall H84",
      fullRu: "Снежный сезон · Хэся H84",
      fullEn: "Season of Snowfall · Hexia H84",
      galaxyRu: "Хэся (Снежный сезон)",
      galaxyEn: "Hexia (Snowfall)",
      ratio: "1440 / 1165",
      station: [51.19, 58.16],
      accent: "#93c5fd",
      chestSetRu: "",
      chestSetEn: "",
      eventNeighbors: ["medowlyn", "rebella", "heyu"],
      firstNeighbors: [
        { id: "medowlyn", noteRu: "Островок облачных снов · сезонный (связь ур. 2)", noteEn: "Cloudslumber Islet · seasonal (Bond Lv. 2)" },
        { id: "rebella", noteRu: "Островок рудных лабиринтов · сезонный (связь ур. 2)", noteEn: "Mineral Maze Islet · seasonal (Bond Lv. 2)" },
        { id: "heyu", noteRu: "Островок старого дома · сезонный (связь ур. 2)", noteEn: "Home of Yesteryear Islet · seasonal (Bond Lv. 2)" }
      ]
    }
  ];

  const TYPES = {
    ore: {
      ru: "Руда",
      en: "Ore",
      color: "#d4a373",
      skillKey: "Mining",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 20 8.5 18 19 6 19 4 8.5"/><path d="M12 3v8l6 8M12 11 6 19"/></svg>'
    },
    crop: {
      ru: "Урожай",
      en: "Crop",
      color: "#86efac",
      skillKey: "Harvesting",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V9"/><path d="M12 13C7.5 13 5 10.2 5 6.5 8.8 6.5 11.6 8.6 12 13Z"/><path d="M12 11c0-4.2 2.8-6.5 7-6.5 0 3.8-2.6 6.5-7 6.5Z"/></svg>'
    },
    specialty: {
      ru: "Ресурсы",
      en: "Specialty",
      color: "#4ade80",
      skillKey: "Woodcutting",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-6"/><path d="M12 3 6.5 11h11L12 3Z"/><path d="M12 9 5.5 16.5h13L12 9Z"/></svg>'
    },
    salt: {
      ru: "Морская рыба",
      en: "Saltwater Fish",
      color: "#38bdf8",
      skillKey: "Fishing",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12s3.5-5 9.5-5c3.5 0 6.5 3 6.5 5s-3 5-6.5 5C7.5 17 4 12 4 12Z"/><path d="M4 12 2 9v6l2-3Z"/><circle cx="16" cy="11" r=".9" fill="currentColor" stroke="none"/></svg>'
    },
    fresh: {
      ru: "Речная рыба",
      en: "Freshwater Fish",
      color: "#2dd4bf",
      skillKey: "Fishing",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16c2.5-2 5-2 7.5 0s5 2 7.5 0 2-1.5 3-1"/><path d="M6 10s2.5-3.5 6.5-3.5c2.5 0 4.5 2 4.5 3.5s-2 3.5-4.5 3.5C8.5 13.5 6 10 6 10Z"/></svg>'
    },
    both_fish: {
      ru: "Река и море",
      en: "River & Saltwater",
      color: "#60a5fa",
      skillKey: "Fishing",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9s2.5-3 6.5-3c2.5 0 4.5 1.8 4.5 3s-2 3-4.5 3C6.5 12 4 9 4 9Z"/><path d="M20 15.5s-2.5-2.8-6-2.8c-2.2 0-4 1.6-4 2.8s1.8 2.8 4 2.8c3.5 0 6-2.8 6-2.8Z"/></svg>'
    },
    insect: {
      ru: "Насекомые",
      en: "Insect",
      color: "#facc15",
      skillKey: "Bug-Catching",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="2.2"/><ellipse cx="12" cy="14.5" rx="4" ry="5"/><path d="M8 12 4 10M16 12l4-2M8 16l-4 2M16 16l4 2"/></svg>'
    },
    shore: {
      ru: "Побережье",
      en: "Shore-Dweller",
      color: "#fb923c",
      skillKey: "Beachcombing",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="14" rx="5.5" ry="4"/><path d="M7.5 11.5 5 8.5l2-1.5M16.5 11.5 19 8.5l-2-1.5M6.5 15l-2.5 2M17.5 15l2.5 2"/></svg>'
    },
    beach: {
      ru: "Пляжный сбор",
      en: "Beachcombing",
      color: "#f472b6",
      skillKey: "Beachcombing",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4c5 0 8 3.6 8 8.2 0 2.5-1.5 4.8-3.8 5.8H7.8C5.5 17 4 14.7 4 12.2 4 7.6 7 4 12 4Z"/><path d="M12 4v14M8.5 6.5 10.5 18M15.5 6.5 13.5 18"/></svg>'
    },
    gameplay: {
      ru: "Головоломки",
      en: "Gameplay",
      color: "#c084fc",
      skillKey: "",
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 3 14.9 8.8 21.3 9.7 16.6 14.2 17.7 20.6 12 17.6 6.3 20.6 7.4 14.2 2.7 9.7 9.1 8.8"/></svg>'
    }
  };

  // [enName, dayUsual%, nightUsual%, nightRare%, timeFlag(""|"day"|"night")]
  const POOLS = {
    h83_bugs: [
      ["Azure Metallic Hedge Blue", 2.8, 2.8, 4, ""],
      ["Bombardier Beetle", 2.8, 2.8, 4, ""],
      ["Common Bluebottle", 2.8, 2.8, 4, ""],
      ["Common Flangetail", 2.8, 2.8, 4, ""],
      ["Common Mapwing", 2.8, 2.8, 4, ""],
      ["Common Red Stag Beetle", 2.8, 2.8, 4, ""],
      ["Crimson Marsh Glider", 2.8, 2.8, 4, ""],
      ["Green Flat-Horned Leaf Beetle", 2.8, 2.8, 4, ""],
      ["Green Tortoise Beetle", 2.8, 2.8, 4, ""],
      ["Kabuto Beetle", 2.8, 2.8, 4, ""],
      ["Empress Butterfly", 1, 1, 15, ""],
      ["Forest Caterpillar Hunter", 1, 1, 15, ""]
    ],
    h83_fresh_day: [
      ["Bluegill", 4.7, 0, 0, "day"],
      ["Sockeye Salmon", 0.5, 0, 0, "day"],
      ["Calico Koi", 4.7, 4, 5.7, ""],
      ["Red-Striped Perch", 4.7, 4, 5.7, ""],
      ["Rice Fish", 4.7, 4, 5.7, ""],
      ["Golden Wonder Killifish", 4.6, 4, 5.7, ""],
      ["Phoenix Barb", 4.6, 4, 5.7, ""],
      ["Dwarf Snakehead", 0.5, 0.5, 7.5, ""],
      ["Giant Snakehead", 0.5, 0.5, 7.5, ""]
    ],
    h83_fresh_night: [
      ["Calico Koi", 4.7, 4, 5.7, ""],
      ["Red-Striped Perch", 4.7, 4, 5.7, ""],
      ["Rice Fish", 4.7, 4, 5.7, ""],
      ["Golden Wonder Killifish", 4.6, 4, 5.7, ""],
      ["Phoenix Barb", 4.6, 4, 5.7, ""],
      ["Dwarf Snakehead", 0.5, 0.5, 7.5, ""],
      ["Giant Snakehead", 0.5, 0.5, 7.5, ""],
      ["Shadow Bass", 0, 4, 5.7, "night"],
      ["Spined Loach", 0, 4, 5.7, "night"],
      ["River Tonguesole", 0, 0.5, 7.5, "night"]
    ],
    h83_salt_base: [
      ["Barred Spinefoot", 4, 3.5, 5, ""],
      ["Blue Trim Parrotfish", 4, 3.5, 5, ""],
      ["Clownfish", 4, 3.5, 5, ""],
      ["Large Yellow Croaker", 4, 3.5, 5, ""],
      ["Red-Breasted Wrasse", 4, 3.5, 5, ""],
      ["Regal Tang", 4, 3.5, 5, ""],
      ["Royal Angelfish", 4, 3.5, 5, ""],
      ["Leopard Whipray", 0.7, 0.5, 7.5, ""],
      ["Longtail Butterfly Ray", 0.7, 0.5, 7.5, ""],
      ["Fairy Basslet", 0.6, 0.5, 7.5, ""]
    ],
    h83_salt_night_extra: [
      ["Blue Blanquillo", 0, 3.5, 5, "night"],
      ["Giant Bluefin Tuna", 0, 0.5, 7.5, "night"]
    ],
    h83_shore_common: [
      ["Banded Coral Shrimp", 3.5, 4, 5.7, ""],
      ["Candy-Striped Shrimp", 3.5, 4, 5.7, ""],
      ["Heart Cockle", 3.5, 4, 5.7, ""],
      ["Six-Rayed Star", 3.5, 4, 5.7, ""],
      ["Striped Hermit Crab", 3.5, 4, 5.7, ""],
      ["True Lobster", 3.5, 4, 5.8, ""],
      ["Rainbow Mantis Shrimp", 1, 1, 15, ""]
    ],
    h83_shore_night_extra: [
      ["Tuxedo Sea Urchin", 0, 4, 5.7, "night"],
      ["Pronghorn Spiny Lobster", 0, 1, 15, "night"]
    ],
    h83_shore_day_extra: [
      ["Flat Rock Crab", 3.5, 0, 0, "day"],
      ["Morning Sun Star", 3.5, 0, 0, "day"],
      ["Fire Urchin", 1, 0, 0, "day"]
    ],
    t31_bugs: [
      ["Kabuto Beetle", 3.2, 2.8, 4, ""],
      ["Azure Metallic Hedge Blue", 3.1, 2.8, 4, ""],
      ["Bombardier Beetle", 3.1, 2.8, 4, ""],
      ["Common Bluebottle", 3.1, 2.8, 4, ""],
      ["Giant Flower Beetle", 3.1, 2.8, 4, ""],
      ["Goliath Beetle", 3.1, 2.8, 4, ""],
      ["Green Tortoise Beetle", 3.1, 2.8, 4, ""],
      ["Metallic Wood-Boring Beetle", 3.1, 2.8, 4, ""],
      ["Red False Acraea", 3.1, 2.8, 4, ""],
      ["Forest Caterpillar Hunter", 2, 1, 15, ""]
    ],
    t31_bugs_night_extra: [
      ["Ghostly Silkmoth", 0, 2.8, 4, "night"],
      ["Owl Butterfly", 0, 1, 15, "night"]
    ],
    t31_fresh_base: [
      ["Blackfin Pearlfish", 4.7, 4.6, 6.6, ""],
      ["Red-Striped Perch", 4.7, 4.7, 6.7, ""],
      ["Rice Fish", 4.7, 4.7, 6.7, ""],
      ["Speckled Peacock Bass", 4.6, 4.6, 6.6, ""],
      ["Blue Neon Cichlid", 0.5, 0.5, 7.5, ""],
      ["Orange-Blotched Pacu", 0.5, 0.5, 7.5, ""],
      ["Royal Tetra", 0.5, 0.5, 7.5, ""]
    ],
    t31_fresh_day_extra: [
      ["Bluegill", 4.7, 0, 0, "day"],
      ["Hummingbird Tetra", 4.6, 0, 0, "day"],
      ["Sockeye Salmon", 0.5, 0, 0, "day"]
    ],
    t31_fresh_night_extra: [
      ["Shadow Bass", 0, 4.7, 6.7, "night"],
      ["Spined Loach", 0, 4.7, 6.7, "night"],
      ["Ropefish", 0, 0.5, 7.5, "night"]
    ],
    t31_salt_base: [
      ["Barred Spinefoot", 4.7, 3.5, 5, ""],
      ["Clownfish", 4.7, 3.5, 5, ""],
      ["Large Yellow Croaker", 4.7, 3.5, 5, ""],
      ["Regal Tang", 4.7, 3.5, 5, ""],
      ["Blue Tang", 4.6, 3.5, 5, ""],
      ["Four-Line Wrasse", 4.6, 3.5, 5, ""],
      ["Longtail Butterfly Ray", 0.5, 0.7, 10, ""],
      ["Yellowfin Tuna", 0.5, 0.7, 10, ""],
      ["Whiptail Stingray", 0.5, 0.6, 10, ""]
    ],
    t31_salt_day_extra: [
      ["Rainbow Parrotfish", 0.5, 0, 0, "day"]
    ],
    t31_salt_night_extra: [
      ["Blue Blanquillo", 0, 3.5, 5, "night"],
      ["Unicorn Sole", 0, 3.5, 5, "night"]
    ],
    t31_shore_common: [
      ["Angel Red Shrimp", 3.5, 3.5, 5, ""],
      ["Banded Coral Shrimp", 3.5, 3.5, 5, ""],
      ["Flat-Clawed Hermit Crab", 3.5, 3.5, 5, ""],
      ["Heart Cockle", 3.5, 3.5, 5, ""],
      ["Hingebeak Shrimp", 3.5, 3.5, 5, ""],
      ["Purple Scallop", 3.5, 3.5, 5, ""],
      ["True Lobster", 3.5, 3.5, 5, ""],
      ["Zebra Mantis Shrimp", 1, 1, 15, ""]
    ],
    t31_shore_night_extra: [
      ["Tuxedo Sea Urchin", 0, 3.5, 5, "night"],
      ["Peacock Mantis Shrimp", 0, 1, 15, "night"]
    ],
    t31_shore_day_extra: [
      ["Flat Rock Crab", 3.5, 0, 0, "day"],
      ["Fire Urchin", 1, 0, 0, "day"]
    ],
    h84_bugs: [
      ["Giant Hornet", 7.8, 7.8, 3.3, ""],
      ["White Scarab Beetle", 7.8, 7.8, 3.3, ""],
      ["Giant Land Snail", 7.7, 7.7, 3.3, ""],
      ["Pale Grass Blue", 7.7, 7.7, 3.3, ""],
      ["Azure Metallic Hedge Blue", 2.6, 2.6, 3.7, ""],
      ["Common Bluebottle", 2.6, 2.6, 3.7, ""],
      ["Green Tortoise Beetle", 2.6, 2.6, 3.7, ""],
      ["Kabuto Beetle", 2.6, 2.6, 3.7, ""],
      ["Bombardier Beetle", 2.6, 2.6, 3.6, ""],
      ["Army Ant", 2.5, 2.5, 3.6, ""],
      ["Blue Dasher", 2.5, 2.5, 3.6, ""],
      ["Blushing Snail", 2.5, 2.5, 3.6, ""],
      ["Gold-Spotted Flower Chafer", 2.5, 2.5, 3.6, ""],
      ["Golden Emperor Moth", 2.5, 2.5, 3.6, ""],
      ["Spotless Ladybug", 2.5, 2.5, 3.6, ""],
      ["Forest Caterpillar Hunter", 0.7, 0.7, 10, ""],
      ["Great Purple Hairstreak", 0.7, 0.7, 10, ""],
      ["Blizzard Leopard Gecko", 0.6, 0.6, 10, ""]
    ],
    h84_fresh: [
      ["Noodlefish", 10, 10, 4.3, ""],
      ["Red Garra", 10, 10, 4.2, ""],
      ["Argus Snakehead", 3.1, 2.8, 4, ""],
      ["Burton's Mouthbrooder", 3.1, 2.8, 4, ""],
      ["Lyretail Killifish", 3.1, 2.8, 4, ""],
      ["Mint Tetra", 3.1, 2.8, 4, ""],
      ["Red-Striped Perch", 3.1, 2.8, 4, ""],
      ["Redfin Pickerel", 3.1, 2.8, 4, ""],
      ["Rice Fish", 3.1, 2.8, 4, ""],
      ["Shiro Utsuri Koi", 3.1, 2.8, 4, ""],
      ["Blackspotted Pike", 0.4, 0.5, 7.5, ""],
      ["Giant Freshwater Stingray", 0.4, 0.5, 7.5, ""],
      ["Silver Arowana", 0.4, 0.5, 7.5, ""],
      ["Whitespotted Pike", 0.4, 0.5, 7.5, ""],
      ["Bluegill", 3.2, 0, 0, "day"],
      ["Sockeye Salmon", 0.4, 0, 0, "day"]
    ],
    h84_fresh_night_extra: [
      ["Shadow Bass", 0, 2.8, 4, "night"],
      ["Spined Loach", 0, 2.8, 4, "night"]
    ],
    h84_salt: [
      ["Brown-Marbled Grouper", 10, 10, 4.2, ""],
      ["Pinktail Triggerfish", 10, 10, 4.3, ""],
      ["Clownfish", 2.8, 2.6, 3.7, ""],
      ["Large Yellow Croaker", 2.8, 2.6, 3.7, ""],
      ["Regal Tang", 2.8, 2.6, 3.7, ""],
      ["Barred Spinefoot", 2.8, 2.5, 3.6, ""],
      ["Bluespotted Ribbontail Ray", 2.8, 2.5, 3.6, ""],
      ["Half-And-Half Chromis", 2.8, 2.5, 3.6, ""],
      ["King Salmon", 2.8, 2.5, 3.6, ""],
      ["Leopard Flounder", 2.8, 2.5, 3.6, ""],
      ["Orangeside Triggerfish", 2.8, 2.5, 3.6, ""],
      ["Peacock Sole", 2.8, 2.5, 3.6, ""],
      ["Bluefin Tuna", 0.4, 0.4, 6, ""],
      ["Longtail Butterfly Ray", 0.4, 0.4, 6, ""],
      ["Peacock Flounder", 0.4, 0.4, 6, ""],
      ["Round Ribbontail Ray", 0.4, 0.4, 6, ""],
      ["Sheepshead Wrasse", 0.4, 0.4, 6, ""]
    ],
    h84_salt_night_extra: [
      ["Blue Blanquillo", 0, 2.6, 3.7, "night"]
    ],
    h84_shore_common: [
      ["Whiteleg Shrimp", 7.8, 7.8, 3.3, ""],
      ["Calling Fiddler Crab", 7.7, 7.7, 3.3, ""],
      ["Stained Collector Urchin", 7.7, 7.7, 3.3, ""],
      ["Banded Coral Shrimp", 2.6, 2.6, 3.7, ""],
      ["Heart Cockle", 2.6, 2.6, 3.7, ""],
      ["True Lobster", 2.6, 2.6, 3.7, ""],
      ["Crystal Crab", 2.6, 2.6, 3.6, ""],
      ["Calico Box Crab", 2.5, 2.5, 3.6, ""],
      ["Deep-Sea Clawed Lobster", 2.5, 2.5, 3.6, ""],
      ["Electric Blue Hermit Crab", 2.5, 2.5, 3.6, ""],
      ["Green Abalone", 2.5, 2.5, 3.6, ""],
      ["Red Swimming Crab", 2.5, 2.5, 3.6, ""],
      ["Regal Thorny Oyster", 2.5, 2.5, 3.6, ""],
      ["Giant Isopod", 0.7, 1, 15, ""],
      ["Round Bald Crab", 0.6, 1, 15, ""]
    ],
    h84_shore_day_extra: [
      ["Fire Urchin", 0.7, 0, 0, "day"],
      ["Flat Rock Crab", 2.6, 0, 0, "day"]
    ],
    h84_shore_night_extra: [
      ["Tuxedo Sea Urchin", 0, 2.6, 3.7, "night"]
    ]
  };

  // flowers: [speciesIdx, colorRu]
  const ISLETS = [
    // === Hexia Zone H83 (12) ===
    { id: "ashen-ore", zone: "h83", ru: "Пепельно-рудный островок", en: "Ashen Ore Islet", type: "ore", stars: 1, unlock8: false, quality: "standard", pos: [54.4, 55.82],
      mats: ["Stone", "Quartz", "Iron Ore", "Goldflux Ore"],
      flowers: [[6, "Белый"], [6, "Жёлтый"], [6, "Бирюзовый"]],
      pools: ["h83_bugs"] },
    { id: "garlic-garden", zone: "h83", ru: "Чесночный огород", en: "Garlic Garden Islet", type: "crop", stars: 1, unlock8: false, quality: "standard", pos: [29.96, 74.09],
      mats: ["Garlic", "Strange Garlic", "Plump Garlic"],
      flowers: [[6, "Белый"], [6, "Жёлтый"], [6, "Бирюзовый"]],
      pools: ["h83_fresh_day"] },
    { id: "night-bamboo", zone: "h83", ru: "Ночной бамбук", en: "Night Bamboo Islet", type: "specialty", stars: 1, unlock8: false, quality: "standard", pos: [47.26, 74.62],
      mats: ["Bamboo", "Azalea Bush"],
      flowers: [],
      pools: ["h83_fresh_night", "h83_bugs"] },
    { id: "autumnbreeze", zone: "h83", ru: "Осенний ветер", en: "Autumnbreeze Islet", type: "specialty", stars: 1, unlock8: false, quality: "standard", pos: [67.68, 45.08],
      mats: ["Ginkgo", "Gardenia Bush"],
      flowers: [],
      pools: ["h83_bugs"] },
    { id: "nightcamp", zone: "h83", ru: "Ночной привал", en: "Nightcamp Islet", type: "salt", stars: 1, unlock8: false, quality: "standard", pos: [17.22, 57.49],
      mats: [],
      flowers: [[8, "Фиолетовый"], [8, "Розовый"], [8, "Бирюзовый"]],
      pools: ["h83_salt_base", "h83_salt_night_extra"] },
    { id: "lakeheart", zone: "h83", ru: "Сердце озера", en: "Lakeheart Islet", type: "fresh", stars: 1, unlock8: false, quality: "standard", pos: [54.53, 37.03],
      mats: [],
      flowers: [[7, "Бирюзовый"]],
      pools: ["h83_fresh_day"] },
    { id: "seaside", zone: "h83", ru: "Приморский островок", en: "Seaside Islet", type: "insect", stars: 1, unlock8: false, quality: "standard", pos: [24.23, 47.27],
      mats: [],
      flowers: [[7, "Жёлтый"], [7, "Оранжевый"], [7, "Бирюзовый"]],
      pools: ["h83_bugs"] },
    { id: "twin-beach", zone: "h83", ru: "Двойной пляж", en: "Twin Beach Islet", type: "shore", stars: 1, unlock8: false, quality: "standard", pos: [70.99, 62.35],
      mats: [],
      flowers: [[7, "Жёлтый"], [7, "Оранжевый"], [7, "Бирюзовый"]],
      pools: ["h83_shore_common", "h83_shore_night_extra"] },
    { id: "waterwheel", zone: "h83", ru: "Водяная мельница", en: "Waterwheel Islet", type: "both_fish", stars: 1, unlock8: true, quality: "standard", pos: [41.12, 42.75],
      mats: [],
      flowers: [[6, "Белый"], [6, "Жёлтый"], [6, "Бирюзовый"]],
      pools: ["h83_fresh_day", "h83_salt_base"] },
    { id: "cabin", zone: "h83", ru: "Островок хижины", en: "Cabin Islet", type: "insect", stars: 1, unlock8: true, quality: "standard", pos: [72.32, 22.26],
      mats: [],
      flowers: [[8, "Фиолетовый"], [8, "Розовый"], [8, "Бирюзовый"]],
      pools: ["h83_bugs"] },
    { id: "reef", zone: "h83", ru: "Рифовый островок", en: "Reef Islet", type: "beach", stars: 1, unlock8: true, quality: "standard", pos: [22.95, 34.42],
      mats: [],
      flowers: [[8, "Фиолетовый"], [8, "Розовый"], [8, "Бирюзовый"]],
      pools: ["h83_shore_common", "h83_shore_day_extra"] },
    { id: "garden", zone: "h83", ru: "Садовый островок", en: "Garden Islet", type: "gameplay", stars: 3, unlock8: true, quality: "usual", pos: [64.69, 79.78],
      mats: ["Gardenia Bush", "Azalea Bush"],
      flowers: [],
      pools: ["h83_bugs"] },

    // === Taffeh Zone T31 (12) ===
    { id: "orevale", zone: "t31", ru: "Рудная долина", en: "Orevale Islet", type: "ore", stars: 1, unlock8: false, quality: "standard", pos: [52.6, 42.06],
      mats: ["Quartz", "Iron Ore", "Goldflux Ore"],
      flowers: [[10, "Белый"], [10, "Жёлтый"], [10, "Фиолетовый"]],
      pools: ["t31_bugs"] },
    { id: "orchard", zone: "t31", ru: "Фруктовый сад", en: "Orchard Islet", type: "crop", stars: 1, unlock8: false, quality: "standard", pos: [32.62, 25.69],
      mats: ["Desert Rose Shrub", "Dragon Fruit", "Strange Dragon Fruit", "Plump Dragon Fruit"],
      flowers: [],
      pools: ["t31_fresh_base", "t31_fresh_day_extra", "t31_bugs"] },
    { id: "nightshore", zone: "t31", ru: "Ночной берег", en: "Nightshore Islet", type: "specialty", stars: 1, unlock8: false, quality: "standard", pos: [46.68, 24.15],
      mats: ["Dragon Blood Tree"],
      flowers: [[10, "Белый"], [10, "Жёлтый"], [10, "Фиолетовый"]],
      pools: ["t31_fresh_base", "t31_fresh_night_extra", "t31_bugs", "t31_bugs_night_extra"] },
    { id: "cactus", zone: "t31", ru: "Кактусовый островок", en: "Cactus Islet", type: "specialty", stars: 1, unlock8: false, quality: "standard", pos: [66.18, 49.5],
      mats: ["Cactus"],
      flowers: [[9, "Оранжевый"], [9, "Жёлтый"], [9, "Красный"]],
      pools: ["t31_fresh_base", "t31_fresh_day_extra", "t31_bugs"] },
    { id: "harborside", zone: "t31", ru: "Гавань", en: "Harborside Islet", type: "salt", stars: 1, unlock8: false, quality: "standard", pos: [20.9, 40.44],
      mats: [],
      flowers: [[11, "Синий"], [11, "Фиолетовый"], [11, "Белый"]],
      pools: ["t31_salt_base", "t31_salt_day_extra"] },
    { id: "cascade", zone: "t31", ru: "Каскадный островок", en: "Cascade Islet", type: "fresh", stars: 1, unlock8: false, quality: "standard", pos: [27.94, 52.56],
      mats: [],
      flowers: [[9, "Оранжевый"], [9, "Жёлтый"], [9, "Красный"]],
      pools: ["t31_fresh_base", "t31_fresh_day_extra"] },
    { id: "little-jar", zone: "t31", ru: "Кувшинный островок", en: "Little Jar Islet", type: "both_fish", stars: 1, unlock8: false, quality: "standard", pos: [18.82, 58.71],
      mats: [],
      flowers: [[10, "Белый"], [10, "Жёлтый"], [10, "Фиолетовый"]],
      pools: ["t31_fresh_base", "t31_fresh_night_extra", "t31_salt_base", "t31_salt_night_extra"] },
    { id: "fence", zone: "t31", ru: "Островок изгороди", en: "Fence Islet", type: "insect", stars: 1, unlock8: false, quality: "fence", pos: [46.48, 62.19],
      mats: ["Bird of Paradise Bush"],
      flowers: [],
      pools: ["t31_bugs"] },
    { id: "evenbuzz", zone: "t31", ru: "Вечерний стрекот", en: "Evenbuzz Islet", type: "insect", stars: 1, unlock8: true, quality: "standard", pos: [63.74, 23.46],
      mats: [],
      flowers: [[11, "Синий"], [11, "Фиолетовый"], [11, "Белый"]],
      pools: ["t31_bugs", "t31_bugs_night_extra"] },
    { id: "night-market", zone: "t31", ru: "Ночной базар", en: "Night Market Islet", type: "shore", stars: 1, unlock8: true, quality: "standard", pos: [67.54, 34.71],
      mats: [],
      flowers: [[9, "Оранжевый"], [9, "Жёлтый"], [9, "Красный"]],
      pools: ["t31_shore_common", "t31_shore_night_extra"] },
    { id: "blue-cave", zone: "t31", ru: "Голубая пещера", en: "Blue Cave Islet", type: "beach", stars: 1, unlock8: true, quality: "standard", pos: [40.7, 53.92],
      mats: [],
      flowers: [[11, "Синий"], [11, "Фиолетовый"], [11, "Белый"]],
      pools: ["t31_shore_common", "t31_shore_day_extra"] },
    { id: "claypot", zone: "t31", ru: "Глиняный горшок", en: "Claypot Islet", type: "gameplay", stars: 3, unlock8: true, quality: "usual", pos: [70.0, 70.31],
      mats: [],
      flowers: [[9, "Оранжевый"], [10, "Фиолетовый"], [11, "Синий"], [11, "Белый"]],
      pools: ["t31_fresh_base", "t31_fresh_day_extra"] },

    // === Snowfall Hexia Zone H84 (12) ===
    { id: "snowmine", zone: "h84", ru: "Снежная шахта", en: "Snowmine Islet", type: "ore", stars: 1, unlock8: false, quality: "standard", pos: [57.86, 32.4],
      mats: ["Quartz", "Iron Ore", "Goldflux Ore", "Heavenly Bamboo Shrub"],
      flowers: [[8, "Фиолетовый"], [8, "Розовый"], [8, "Бирюзовый"]],
      pools: ["h84_bugs"] },
    { id: "snowberry", zone: "h84", ru: "Снежноягодный островок", en: "Snowberry Islet", type: "crop", stars: 1, unlock8: false, quality: "standard", pos: [66.7, 59.21],
      mats: ["Blueberry", "Strange Blueberry", "Plump Blueberry", "Heavenly Bamboo Shrub"],
      flowers: [[12, "Белый"], [12, "Красный"], [12, "Оранжевый"]],
      pools: ["h84_fresh", "h84_bugs"] },
    { id: "snowspring", zone: "h84", ru: "Снежный родник", en: "Snowspring Islet", type: "specialty", stars: 1, unlock8: false, quality: "standard", pos: [54.2, 71.39],
      mats: ["Welcoming Pine"],
      flowers: [[6, "Белый"], [6, "Бирюзовый"], [6, "Жёлтый"]],
      pools: ["h84_fresh", "h84_bugs"] },
    { id: "pinespring", zone: "h84", ru: "Сосновый родник", en: "Pinespring Islet", type: "specialty", stars: 1, unlock8: false, quality: "standard", pos: [25.21, 65.59],
      mats: ["Welcoming Pine"],
      flowers: [[12, "Белый"], [12, "Красный"], [12, "Оранжевый"]],
      pools: ["h84_fresh", "h84_bugs"] },
    { id: "islet-of-paths", zone: "h84", ru: "Островок троп", en: "Islet of Paths", type: "salt", stars: 1, unlock8: false, quality: "standard", pos: [48.04, 85.69],
      mats: [],
      flowers: [[12, "Белый"], [12, "Красный"], [12, "Оранжевый"]],
      pools: ["h84_salt"] },
    { id: "little-pond", zone: "h84", ru: "Малый пруд", en: "Little Pond Islet", type: "fresh", stars: 1, unlock8: false, quality: "standard", pos: [38.46, 76.6],
      mats: [],
      flowers: [[7, "Жёлтый"], [7, "Оранжевый"], [7, "Бирюзовый"]],
      pools: ["h84_fresh"] },
    { id: "countryside", zone: "h84", ru: "Деревенский островок", en: "Countryside Islet", type: "insect", stars: 1, unlock8: false, quality: "standard", pos: [69.41, 73.91],
      mats: ["Heavenly Bamboo Shrub"],
      flowers: [[6, "Белый"], [6, "Бирюзовый"], [6, "Жёлтый"]],
      pools: ["h84_bugs"] },
    { id: "beach", zone: "h84", ru: "Пляжный островок", en: "Beach Islet", type: "shore", stars: 1, unlock8: false, quality: "standard", pos: [21.79, 55.01],
      mats: ["Heavenly Bamboo Shrub"],
      flowers: [[12, "Белый"], [12, "Красный"], [12, "Оранжевый"]],
      pools: ["h84_shore_common", "h84_shore_day_extra"] },
    { id: "snowtide", zone: "h84", ru: "Снежный прилив", en: "Snowtide Islet", type: "both_fish", stars: 1, unlock8: true, quality: "standard", pos: [47.52, 44.62],
      mats: ["Heavenly Bamboo Shrub"],
      flowers: [[12, "Белый"], [12, "Красный"], [12, "Оранжевый"]],
      pools: ["h84_fresh", "h84_fresh_night_extra", "h84_salt", "h84_salt_night_extra"] },
    { id: "snowfield", zone: "h84", ru: "Снежное поле", en: "Snowfield Islet", type: "insect", stars: 1, unlock8: true, quality: "standard", pos: [38.79, 59.3],
      mats: ["Heavenly Bamboo Shrub"],
      flowers: [[12, "Белый"], [12, "Красный"], [12, "Оранжевый"]],
      pools: ["h84_bugs"] },
    { id: "lobster", zone: "h84", ru: "Лобстерный островок", en: "Lobster Islet", type: "beach", stars: 1, unlock8: true, quality: "standard", pos: [81.27, 65.09],
      mats: [],
      flowers: [[8, "Фиолетовый"], [8, "Розовый"], [8, "Бирюзовый"]],
      pools: ["h84_shore_common", "h84_shore_night_extra"] },
    { id: "snowy-boardwalk", zone: "h84", ru: "Снежная набережная", en: "Snowy Boardwalk Islet", type: "gameplay", stars: 3, unlock8: true, quality: "usual", pos: [65.24, 46.48],
      mats: ["Heavenly Bamboo Shrub"],
      flowers: [[7, "Жёлтый"]],
      pools: ["h84_fresh", "h84_bugs"] }
  ];

  // Runtime state (persisted in memory while navigating tabs)
  let vyZone = "h83";
  let vySelectedId = "ashen-ore";
  let vyQuery = "";
  let vyType = "";
  let vyFiltersOpen = false;
  let vyQuick = ""; // "" | "missing" | "wish" | "unvisited" | "nostars" | "now"
  let vyTime = ""; // "" -> defaults to live clock
  let vyQuality = "usual"; // "usual" | "rare"
  let vyCreatureFilter = "all"; // "all" | "missing" | "now"

  let cachedIndex = null;

  function normName(s) {
    return String(s || "").toLowerCase().replace(/[\u2010-\u2015]/g, "-").trim();
  }

  function buildCatalogIndex(api) {
    if (cachedIndex) return cachedIndex;
    const od = api.getOmnidex ? api.getOmnidex() : window.OMNIDEX_DATA;
    const creaturesByEn = new Map();
    const specsByEn = new Map();
    if (od) {
      (od.creatures || []).forEach(set => {
        (set.items || []).forEach(it => {
          creaturesByEn.set(normName(it[2]), { key: it[0], ru: it[1], en: it[2], img: it[3], setId: set.id, catId: "creatures" });
        });
      });
      ["other", "plants"].forEach(catId => {
        (od[catId] || []).forEach(set => {
          (set.items || []).forEach(it => {
            const k = normName(it[2]);
            if (!specsByEn.has(k)) {
              specsByEn.set(k, { key: it[0], ru: it[1], en: it[2], img: it[3], setId: set.id, catId });
            }
          });
        });
      });
    }
    cachedIndex = { creaturesByEn, specsByEn };
    return cachedIndex;
  }

  function getIsletCreatures(islet, api) {
    const { creaturesByEn } = buildCatalogIndex(api);
    const out = [];
    const seen = new Set();
    (islet.pools || []).forEach(pid => {
      const pool = POOLS[pid] || [];
      pool.forEach(entry => {
        const [enName, dayUsual, nightUsual, nightRare, timeFlag] = entry;
        const norm = normName(enName);
        if (seen.has(norm)) return;
        seen.add(norm);
        const ref = creaturesByEn.get(norm);
        out.push({
          en: enName,
          ru: ref ? ref.ru : enName,
          key: ref ? ref.key : "",
          setId: ref ? ref.setId : "",
          img: ref ? ref.img : "",
          dayUsual,
          nightUsual,
          nightRare,
          timeFlag
        });
      });
    });
    return out;
  }

  function getIsletSpecs(islet, api) {
    const { specsByEn } = buildCatalogIndex(api);
    return (islet.mats || []).map(enName => {
      const ref = specsByEn.get(normName(enName));
      return {
        en: enName,
        ru: ref ? ref.ru : enName,
        key: ref ? ref.key : "",
        setId: ref ? ref.setId : "",
        catId: ref ? ref.catId : "",
        img: ref ? ref.img : ""
      };
    });
  }

  function getZoneUniqueCreatureKeys(zoneId, api) {
    const keys = new Set();
    ISLETS.filter(x => x.zone === zoneId).forEach(isl => {
      getIsletCreatures(isl, api).forEach(c => {
        if (c.key) keys.add(c.key);
      });
    });
    return [...keys];
  }

  function getIsletStats(islet, api) {
    const st = api.getState();
    const owned = st.owned || {};
    const wish = st.wish || {};
    const clk = api.getServerClock();
    const creatures = getIsletCreatures(islet, api);
    let total = 0, done = 0, wished = 0, availMissing = 0;
    creatures.forEach(c => {
      if (!c.key) return;
      total++;
      const isDone = !!owned[`col-${c.key}`];
      if (isDone) done++;
      else {
        const isNow = c.timeFlag === "" || (c.timeFlag === "day" && clk.isDay) || (c.timeFlag === "night" && !clk.isDay);
        if (isNow) availMissing++;
      }
      if (wish[`col-${c.key}`]) wished++;
    });
    return {
      visited: !!owned[`vy-visit-${islet.id}`],
      starsDone: !!owned[`vy-star-${islet.id}`],
      total,
      done,
      missing: total - done,
      wished,
      availMissing
    };
  }

  function getTotalProgress(api) {
    const st = api.getState();
    const owned = st.owned || {};
    let visited = 0, stars = 0, maxStars = 0;
    ISLETS.forEach(isl => {
      maxStars += isl.stars;
      if (owned[`vy-visit-${isl.id}`]) visited++;
      if (owned[`vy-star-${isl.id}`]) stars += isl.stars;
    });
    return { visited, totalIslets: ISLETS.length, stars, maxStars };
  }

  function getZoneVisitedCount(zoneId, api) {
    const st = api.getState();
    const owned = st.owned || {};
    return ISLETS.filter(x => x.zone === zoneId && !!owned[`vy-visit-${x.id}`]).length;
  }

  function getRecommendedNeighbors(islet, api) {
    const nd = api.getNeighbors ? api.getNeighbors() : window.NEIGHBORS_DATA;
    if (!nd || !Array.isArray(nd.neighbors)) return [];
    const tp = TYPES[islet.type];
    const targetSkill = tp ? tp.skillKey : "";
    const st = api.getState();
    const residents = st.residents || {};
    const scored = nd.neighbors.map(n => {
      const skills = (n.travel && Array.isArray(n.travel.skills)) ? n.travel.skills : [];
      let score = 0;
      let matched = null;
      if (targetSkill) {
        const exact = skills.find(s => (s.en || "").includes(targetSkill));
        if (exact) {
          score = exact.pro ? 10 : 5;
          matched = exact;
        }
      } else {
        // Gameplay islets: prefer versatile explorers with 2+ pro skills
        const proCount = skills.filter(s => s.pro).length;
        score = proCount * 3 + skills.length;
        matched = skills.find(s => s.pro) || skills[0] || null;
      }
      if (islet.zone === "h84" && ["medowlyn", "rebella", "heyu"].includes(n.id)) score += 2;
      if (residents[n.id]) score += 1;
      return { n, score, matched, isRes: !!residents[n.id] };
    }).filter(x => x.score > 0 && x.matched);
    scored.sort((a, b) => b.score - a.score || (b.isRes ? 1 : 0) - (a.isRes ? 1 : 0));
    return scored.slice(0, 4);
  }

  function formatOdds(c, timeMode, qualityMode, islet) {
    const isDay = timeMode === "day";
    if (c.timeFlag === "day" && !isDay) return { txt: "", offTime: true };
    if (c.timeFlag === "night" && isDay) return { txt: "", offTime: true };
    const baseVal = isDay ? c.dayUsual : c.nightUsual;
    if (qualityMode === "rare" && islet.quality !== "usual" && c.nightRare > 0) {
      const boosted = c.nightRare > baseVal;
      return { txt: boosted ? `↑ ${c.nightRare}%` : `${c.nightRare}%`, offTime: false, isRare: true };
    }
    return { txt: baseVal > 0 ? `${baseVal}%` : "—", offTime: false, isRare: false };
  }

  function matchesFilters(islet, api) {
    const isEn = api.getLang() === "en";
    if (vyType && islet.type !== vyType) return false;
    const stats = getIsletStats(islet, api);
    if (vyQuick === "missing" && stats.missing === 0) return false;
    if (vyQuick === "wish" && stats.wished === 0) return false;
    if (vyQuick === "unvisited" && stats.visited) return false;
    if (vyQuick === "nostars" && stats.starsDone) return false;
    if (vyQuick === "now" && stats.availMissing === 0) return false;

    const q = vyQuery.trim().toLowerCase();
    if (!q) return true;
    if (islet.ru.toLowerCase().includes(q) || islet.en.toLowerCase().includes(q)) return true;
    const tp = TYPES[islet.type];
    if (tp && (tp.ru.toLowerCase().includes(q) || tp.en.toLowerCase().includes(q))) return true;
    const specs = getIsletSpecs(islet, api);
    if (specs.some(s => s.ru.toLowerCase().includes(q) || s.en.toLowerCase().includes(q))) return true;
    const fd = api.flowerData;
    if ((islet.flowers || []).some(([si, col]) => {
      const f = fd[si];
      return f && (f[0].toLowerCase().includes(q) || f[1].toLowerCase().includes(q) || col.toLowerCase().includes(q));
    })) return true;
    const creatures = getIsletCreatures(islet, api);
    if (creatures.some(c => c.ru.toLowerCase().includes(q) || c.en.toLowerCase().includes(q))) return true;
    return false;
  }

  function hasActiveFilters() {
    return !!(vyType || vyQuick);
  }

  function tLocal(isEn, ru, en) {
    return isEn ? en : ru;
  }

  const CRE_MINI_SVG = '<svg viewBox="0 0 24 24" class="vy-pill-ico" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-5.5 9.5-5.5S20 12 20 12s-2.5 5.5-8.5 5.5S2 12 2 12Z"/><path d="M20 12l2.5-3v6L20 12Z"/><circle cx="7.5" cy="11" r="1" fill="currentColor" stroke="none"/></svg>';
  function renderCrePill(st, isEn) {
    if (!st.total) return "";
    if (st.missing > 0) {
      return `<span class="vy-pill-miss num" title="${tLocal(isEn, `Существа: собрано ${st.done} из ${st.total} (осталось ${st.missing})`, `Creatures: ${st.done}/${st.total} collected (${st.missing} left)`)}">${CRE_MINI_SVG}${st.done}/${st.total}</span>`;
    }
    return `<span class="vy-pill-all num" title="${tLocal(isEn, `Все существа собраны (${st.total}/${st.total})`, `All creatures collected (${st.total}/${st.total})`)}">${CRE_MINI_SVG}${st.done}/${st.total}</span>`;
  }

  function renderHtml(api) {
    const isEn = api.getLang() === "en";
    const esc = api.esc;
    const clk = api.getServerClock();
    if (!vyTime) vyTime = clk.isDay ? "day" : "night";

    const zone = ZONES.find(z => z.id === vyZone) || ZONES[0];
    let selected = ISLETS.find(x => x.id === vySelectedId);
    if (!selected || selected.zone !== zone.id) {
      selected = ISLETS.find(x => x.zone === zone.id) || ISLETS[0];
      vySelectedId = selected.id;
    }

    const total = getTotalProgress(api);
    const zoneCreatures = getZoneUniqueCreatureKeys(zone.id, api);
    const owned = api.getState().owned || {};
    const zoneCreDone = zoneCreatures.filter(k => !!owned[`col-${k}`]).length;
    const zoneVisited = getZoneVisitedCount(zone.id, api);
    const visitRatio = total.totalIslets ? total.visited / total.totalIslets : 0;
    const starRatio = total.maxStars ? total.stars / total.maxStars : 0;
    const zoneCreRatio = zoneCreatures.length ? zoneCreDone / zoneCreatures.length : 0;

    // Zone info chips (chest set)
    let zoneExtraHtml = "";
    if (zone.chestSetRu) {
      zoneExtraHtml = `<span class="vy-prep-chip">${tLocal(isEn, "Сет из сундуков:", "Chest set:")} <b>${esc(isEn ? zone.chestSetEn : zone.chestSetRu)}</b></span>`;
    }

    // Map pins for active zone
    const zoneIslets = ISLETS.filter(x => x.zone === zone.id);
    const mapPinsHtml = zoneIslets.map(isl => {
      const tp = TYPES[isl.type];
      const st = getIsletStats(isl, api);
      const isMatch = matchesFilters(isl, api);
      const isSel = isl.id === selected.id;
      const isLocked = isl.unlock8 && zoneVisited < 8;
      const cls = [
        "vy-pin",
        isSel ? "is-selected" : "",
        !isMatch ? "is-dim" : "",
        st.visited ? "is-visited" : "",
        isLocked ? "is-locked" : ""
      ].filter(Boolean).join(" ");
      const tip = `${isEn ? isl.en : isl.ru} · ${isEn ? tp.en : tp.ru}${st.missing > 0 ? ` · ${tLocal(isEn, `осталось существ: ${st.missing}`, `${st.missing} creatures left`)}` : ""}`;
      return `
        <button type="button" class="${cls}" data-vy-select="${esc(isl.id)}" style="left:${isl.pos[0]}%;top:${isl.pos[1]}%;--pin-color:${tp.color}" title="${esc(tip)}" aria-label="${esc(tip)}">
          <img class="vy-pin-img" src="assets/voyage/pin-${esc(isl.type)}.webp" alt="" draggable="false" onerror="this.remove()">
          ${st.starsDone ? `<span class="vy-pin-star" aria-hidden="true">★</span>` : (st.visited ? `<span class="vy-pin-done" aria-hidden="true">✓</span>` : "")}
          ${st.wished > 0 ? `<span class="vy-pin-wish" aria-hidden="true">♥</span>` : ""}
          ${st.missing > 0 ? `<span class="vy-pin-miss num">${st.missing}</span>` : ""}
          ${isLocked && !st.visited ? `<span class="vy-pin-lock" aria-hidden="true">8+</span>` : ""}
        </button>
      `;
    }).join("");

    // Route line from Station to selected islet
    const routeSvg = `<line class="vy-route-line" x1="${zone.station[0]}" y1="${zone.station[1]}" x2="${selected.pos[0]}" y2="${selected.pos[1]}"/>`;

    // List items (all zones if searching/filtering, else active zone)
    const searchingAll = !!(vyQuery.trim() || vyType || vyQuick);
    const listCandidates = searchingAll ? ISLETS.filter(x => matchesFilters(x, api)) : zoneIslets;
    const listHtml = listCandidates.length
      ? listCandidates.map(isl => {
        const tp = TYPES[isl.type];
        const st = getIsletStats(isl, api);
        const zInfo = ZONES.find(z => z.id === isl.zone);
        const isSel = isl.id === selected.id;
        return `
          <div class="vy-row${isSel ? " is-selected" : ""}${st.visited ? " is-visited" : ""}" role="button" tabindex="0" data-vy-select="${esc(isl.id)}" data-vy-zone-of="${esc(isl.zone)}">
            <span class="vy-row-thumb-wrap">
              <img class="vy-row-thumb" src="assets/voyage/islet-${esc(isl.id)}.webp" alt="" loading="lazy" onerror="this.remove()">
              <span class="vy-row-type-dot" aria-hidden="true"><img src="assets/voyage/pin-${esc(isl.type)}.webp" alt="" loading="lazy"></span>
            </span>
            <span class="vy-row-body">
              <span class="vy-row-title">${esc(isEn ? isl.en : isl.ru)}</span>
              <span class="vy-row-sub">
                ${searchingAll ? `<span class="vy-tag-zone">${esc(zInfo ? zInfo.code : isl.zone)}</span>` : ""}
                <span>${esc(isEn ? tp.en : tp.ru)}</span>
                ${isl.unlock8 ? `<span class="vy-tag-lock">${tLocal(isEn, "после 8", "8+")}</span>` : ""}
              </span>
            </span>
            <span class="vy-row-badges">
              ${st.wished > 0 ? `<span class="vy-pill-wish" title="${tLocal(isEn, "Есть избранное", "Wishlist creature")}">♥ ${st.wished}</span>` : ""}
              ${renderCrePill(st, isEn)}
              <button type="button" class="vy-row-act vy-act-visit${st.visited ? " is-on" : ""}" data-vy-row-visit="${esc(isl.id)}" title="${tLocal(isEn, st.visited ? "Снять посещение" : "Отметить посещение", st.visited ? "Unmark visited" : "Mark visited")}" aria-pressed="${st.visited ? "true" : "false"}">${st.visited ? "✓" : "○"}</button>
              <button type="button" class="vy-row-act vy-act-star${st.starsDone ? " is-on" : ""}" data-vy-row-star="${esc(isl.id)}" title="${tLocal(isEn, st.starsDone ? "Снять звёзды" : "Отметить звёзды", st.starsDone ? "Unmark stars" : "Mark stars")}" aria-pressed="${st.starsDone ? "true" : "false"}">★${isl.stars}</button>
            </span>
          </div>
        `;
      }).join("")
      : `<div class="vy-empty">${tLocal(isEn, "Ничего не найдено по фильтрам", "No islets match filters")}</div>`;

    // First-time neighbor encounters in active sector
    const nd = api.getNeighbors ? api.getNeighbors() : window.NEIGHBORS_DATA;
    const residents = api.getState().residents || {};
    const encHtml = (zone.firstNeighbors || []).map(entry => {
      const nb = nd && nd.neighbors ? nd.neighbors.find(x => x.id === entry.id) : null;
      if (!nb) return "";
      const isRes = !!residents[entry.id];
      return `
        <button type="button" class="vy-enc-card${isRes ? " is-res" : ""}" data-vy-nb="${esc(entry.id)}">
          <img src="${esc(nb.img)}" alt="" loading="lazy">
          <span class="vy-enc-info">
            <span class="vy-enc-name">${esc(isEn ? nb.en : nb.ru)}</span>
            <span class="vy-enc-sub">${esc(isEn ? entry.noteEn : entry.noteRu)}</span>
          </span>
          <span class="vy-enc-state${isRes ? " is-res" : ""}">${isRes ? `✓ ${tLocal(isEn, "На планете", "Resident")}` : tLocal(isEn, "Не заселён", "Not invited")}</span>
        </button>
      `;
    }).join("");

    // Inspector for selected islet
    const selHtml = renderInspectorHtml(selected, api);

    const activeFilterCount = (vyType ? 1 : 0) + (vyQuick ? 1 : 0);

    return `
      <div class="card vy-head-card">
        <div class="section-head vy-head-row">
          <div class="cat-header">
            <div class="cat-icon-box" style="--app-bg:#7c9cd8;--app-fg:#182746">
              ${api.renderCatIcon ? api.renderCatIcon("voyage") : `<svg viewBox="0 0 24 24" class="icon-chunky" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/></svg>`}
            </div>
            <div>
              <div class="flower-title-row">
                <h2>${tLocal(isEn, "Астровояж", "Starsea Voyage")}</h2>
                <button type="button" class="flower-faq-btn" id="voyageFaqBtn" title="${tLocal(isEn, "Частые вопросы", "Frequently Asked Questions")}" aria-label="${tLocal(isEn, "Частые вопросы", "Frequently Asked Questions")}">
                  <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.7 2.2c-.8.4-1.2 1-1.2 1.8v.5"/><circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none"/></svg>
                </button>
              </div>
              <p>${tLocal(isEn, "Интерактивная карта 36 островков Звёздного моря: существа, ресурсы, шансы и спутники", "Interactive map of all 36 Starsea islets: creatures, specialties, odds & companions")}</p>
            </div>
          </div>
          <div class="vy-kpis vy-kpis-compact">
            <div class="vy-kpi">
              <div class="vy-kpi-top"><span>${tLocal(isEn, "Посещено", "Visited")}</span><b class="num" id="vyStatVisit">${total.visited} / ${total.totalIslets}</b></div>
              <div class="cat-view-progress"><i id="vyBarVisit" style="transform:scaleX(${visitRatio})"></i></div>
            </div>
            <div class="vy-kpi">
              <div class="vy-kpi-top"><span>${tLocal(isEn, "Звёзды", "Stars")}</span><b class="num" id="vyStatStars">${total.stars} / ${total.maxStars} ★</b></div>
              <div class="cat-view-progress"><i id="vyBarStars" style="transform:scaleX(${starRatio});background:#e0b548"></i></div>
            </div>
          </div>
        </div>

        <div class="vy-prep-strip">
          <span class="vy-prep-chip">${clk.isDay ? tLocal(isEn, "Сейчас день", "Daytime now") : tLocal(isEn, "Сейчас ночь", "Nighttime now")}</span>
          <span class="vy-prep-chip">${tLocal(isEn, "Якоря:", "Anchors:")} <b>${tLocal(isEn, "3/день · макс. 10", "3/day · max 10")}</b></span>
        </div>
      </div>

      <div class="card vy-filter-card">
        <div class="toolbar">
          <div class="search-box">
            <svg viewBox="0 0 24 24" class="icon" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input id="vySearch" class="input" type="search" value="${esc(vyQuery)}" placeholder="${tLocal(isEn, "Поиск островка, существа, ресурса или цветка", "Search islets, creatures, resources or flowers")}">
          </div>
          <button type="button" class="btn filter-toggle-btn${vyFiltersOpen ? " active" : ""}" id="vyFiltersToggle" aria-expanded="${vyFiltersOpen ? "true" : "false"}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            <span>${vyFiltersOpen ? tLocal(isEn, "Скрыть фильтры", "Hide filters") : tLocal(isEn, "Фильтры", "Filters")}</span>
            <span class="filter-active-dot${activeFilterCount ? "" : " hidden"}" id="vyFiltersDot"></span>
          </button>
        </div>
        <div class="filters-drawer${vyFiltersOpen ? "" : " hidden"}" id="vyFiltersDrawer">
          <div class="vy-chip-row">
            ${[
              ["", tLocal(isEn, "Все", "All")],
              ["missing", tLocal(isEn, "С несобранными существами", "Missing creatures")],
              ["now", tLocal(isEn, "Доступно сейчас", "Catchable now")],
              ["wish", tLocal(isEn, "С избранным ♥", "With wishlist ♥")],
              ["unvisited", tLocal(isEn, "Непосещённые", "Not visited")],
              ["nostars", tLocal(isEn, "Без звёзд ★", "Missing stars ★")]
            ].map(([val, lbl]) => `<button type="button" class="vy-chip${vyQuick === val ? " active" : ""}" data-vy-quick="${val}">${esc(lbl)}</button>`).join("")}
          </div>
          <div class="vy-chip-row vy-type-chips">
            <button type="button" class="vy-chip${vyType === "" ? " active" : ""}" data-vy-type="">${tLocal(isEn, "Все типы", "All types")}</button>
            ${Object.entries(TYPES).map(([tid, tp]) => `<button type="button" class="vy-chip${vyType === tid ? " active" : ""}" data-vy-type="${tid}" style="--pin-color:${tp.color}"><img class="vy-chip-pin" src="assets/voyage/pin-${tid}.webp" alt="" loading="lazy">${esc(isEn ? tp.en : tp.ru)}</button>`).join("")}
          </div>
        </div>
      </div>

      <div class="card vy-workspace-card">
        <div class="vy-zone-tabs" role="tablist">
          ${ZONES.map(z => {
            const zv = getZoneVisitedCount(z.id, api);
            const activeTab = z.id === zone.id;
            return `<button type="button" class="vy-zone-tab${activeTab ? " active" : ""}" data-vy-zone="${z.id}" role="tab" aria-selected="${activeTab ? "true" : "false"}">
              <span>${esc(isEn ? z.en : z.ru)}</span>
              <span class="vy-zone-cnt num">${zv}/12</span>
            </button>`;
          }).join("")}
        </div>

        <div class="vy-grid">
          <div class="vy-map-wrap">
            <div class="vy-map-box" style="--zone-accent:${zone.accent}">
              <div class="vy-map-stage" style="aspect-ratio:${zone.ratio}">
                <img class="vy-map-art" src="assets/voyage/map-${zone.id}.webp" alt="" draggable="false">
                <svg class="vy-map-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  ${routeSvg}
                </svg>
                <div class="vy-station" style="left:${zone.station[0]}%;top:${zone.station[1]}%" title="${tLocal(isEn, "Звёздная станция", "Station")}">
                  <img class="vy-station-img" src="assets/voyage/station.webp" alt="" draggable="false">
                  <span class="vy-station-lbl">${tLocal(isEn, "Станция", "Station")}</span>
                </div>
                ${mapPinsHtml}
              </div>
              <div class="vy-map-legend">
                <span><i class="lg-done"></i>${tLocal(isEn, "Посещён", "Visited")}</span>
                <span><i class="lg-star"></i>${tLocal(isEn, "Звезда", "Star")}</span>
                <span><i class="lg-miss"></i>${tLocal(isEn, "Осталось существ", "Creatures left")}</span>
                <span><i class="lg-lock"></i>${tLocal(isEn, "После 8", "After 8")}</span>
              </div>
            </div>
            <div class="vy-unlock-bar">
              ${zoneVisited >= 8
                ? `<span class="vy-unlock-ok">✓ ${tLocal(isEn, `Все 12 островков сектора ${zone.code} открыты`, `All 12 islets in ${zone.code} unlocked`)}</span>`
                : `<span>${tLocal(isEn, `До открытия редких 4 островков: ${zoneVisited} / 8 посещено`, `Unlock 4 late islets: ${zoneVisited} / 8 visited`)}</span>`}
            </div>
            <div class="vy-map-cre-bar">
              <div class="vy-kpi-top"><span>${tLocal(isEn, `Существ в секторе (${zone.code})`, `Creatures in ${zone.code}`)}</span><b class="num" id="vyStatZoneCre">${zoneCreDone} / ${zoneCreatures.length}</b></div>
              <div class="cat-view-progress"><i id="vyBarZoneCre" style="transform:scaleX(${zoneCreRatio});background:#38bdf8"></i></div>
            </div>
          </div>

          <div class="vy-list-col">
            <div class="vy-list-head">
              <b>${searchingAll ? tLocal(isEn, `Найдено: ${listCandidates.length}`, `Matches: ${listCandidates.length}`) : esc(isEn ? zone.fullEn : zone.fullRu)}</b>
              ${!searchingAll ? (() => {
                const allVisited = zoneIslets.every(x => !!owned[`vy-visit-${x.id}`]);
                const allStars = zoneIslets.every(x => !!owned[`vy-star-${x.id}`]);
                return `<span class="vy-list-actions">
                  <button type="button" class="vy-bulk-btn${allVisited ? " is-on" : ""}" data-vy-zone-visit-all="${esc(zone.id)}">${allVisited ? tLocal(isEn, "Снять все", "Unmark all") : tLocal(isEn, "Отметить все", "Mark all")}</button>
                  <button type="button" class="vy-bulk-btn is-star${allStars ? " is-on" : ""}" data-vy-zone-star-all="${esc(zone.id)}">${allStars ? tLocal(isEn, "Снять ★", "Clear ★") : tLocal(isEn, "Все ★", "All ★")}</button>
                </span>`;
              })() : ""}
            </div>
            <div class="vy-list" id="vyList">${listHtml}</div>
          </div>
        </div>

        ${encHtml ? `
          <div class="vy-enc-sec">
            <div class="vy-enc-head">
              <b>${tLocal(isEn, `Кого можно встретить впервые (${zone.code})`, `First-time neighbor encounters (${zone.code})`)}</b>
              <span>${tLocal(isEn, "Встретьтесь 2 раза в Астровояже, чтобы пригласить на планету", "Meet twice in Starsea Voyages to invite to your planet")}</span>
            </div>
            <div class="vy-enc-grid">${encHtml}</div>
          </div>
        ` : ""}
      </div>

      <section class="card vy-inspector" id="vyInspector">${selHtml}</section>
    `;
  }

  function renderInspectorHtml(islet, api) {
    const isEn = api.getLang() === "en";
    const esc = api.esc;
    const tp = TYPES[islet.type];
    const zone = ZONES.find(z => z.id === islet.zone) || ZONES[0];
    const st = getIsletStats(islet, api);
    const clk = api.getServerClock();
    const isLiveTime = (vyTime === "day") === clk.isDay;

    // Quality odds strip
    let oddsHtml = "";
    if (islet.quality === "usual") {
      oddsHtml = `<span class="vy-odds-fixed">${tLocal(isEn, "Качество островка: всегда обычный (сюжетный / головоломка)", "Islet quality: always usual (gameplay islet)")}</span>`;
    } else if (islet.quality === "fence") {
      oddsHtml = `
        <span class="vy-odds-pill">${tLocal(isEn, "Обычный", "Usual")}: <b>69%</b></span>
        <span class="vy-odds-pill">${tLocal(isEn, "Богатый", "Abundant")}: <b>24%</b></span>
        <span class="vy-odds-pill is-rare">${tLocal(isEn, "Редкий", "Rare")}: <b>7%</b></span>
      `;
    } else {
      oddsHtml = `
        <span class="vy-odds-pill">${tLocal(isEn, "Обычный", "Usual")}: <b>55%</b></span>
        <span class="vy-odds-pill">${tLocal(isEn, "Богатый", "Abundant")}: <b>35%</b></span>
        <span class="vy-odds-pill is-rare">${tLocal(isEn, "Редкий", "Rare")}: <b>10%</b></span>
      `;
    }

    // Companions
    const comps = getRecommendedNeighbors(islet, api);
    const compsHtml = comps.length
      ? comps.map(({ n, matched, isRes }) => `
          <button type="button" class="vy-comp-card" data-vy-nb="${esc(n.id)}">
            <img src="${esc(n.img)}" alt="" loading="lazy">
            <span class="vy-comp-info">
              <span class="vy-comp-name">${esc(isEn ? n.en : n.ru)}${isRes ? ` <span class="vy-res-dot" title="${tLocal(isEn, "Живёт на планете", "Resident")}">●</span>` : ""}</span>
              <span class="vy-comp-skill${matched.pro ? " is-pro" : ""}">${matched.pro ? "★ " : ""}${esc(isEn ? matched.en : matched.ru)}</span>
            </span>
          </button>
        `).join("")
      : "";

    // Local specialties (mats + flowers)
    const owned = api.getState().owned || {};
    const wish = api.getState().wish || {};
    const specs = getIsletSpecs(islet, api);
    const matsHtml = specs.map(sp => {
      const clickable = !!(sp.key && sp.setId && sp.catId);
      const isDone = sp.key ? !!owned[`col-${sp.key}`] : false;
      const inner = `${sp.img ? `<img src="${esc(api.resolveImg(sp.img))}" alt="" loading="lazy" onerror="this.remove()">` : ""}<span>${esc(isEn ? sp.en : sp.ru)}</span>`;
      if (clickable) {
        return `<span class="vy-spec-chip is-checkable${isDone ? " is-done" : ""}">
          <button type="button" class="vy-spec-main" data-vy-open-cat="${esc(sp.catId)}" data-vy-open-set="${esc(sp.setId)}" data-vy-open-key="${esc(sp.key)}">${inner}</button>
          <button type="button" class="vy-spec-chk" data-vy-spec-key="${esc(sp.key)}" aria-pressed="${isDone ? "true" : "false"}" title="${tLocal(isEn, isDone ? "Снять отметку ресурса" : "Отметить ресурс", isDone ? "Unmark resource" : "Mark resource")}">✓</button>
        </span>`;
      }
      return `<span class="vy-spec-chip">${inner}</span>`;
    }).join("");

    const flowersHtml = (islet.flowers || []).map(([si, colRu]) => {
      const f = api.flowerData[si];
      const meta = api.FLOWER_META[si];
      if (!f || !meta) return "";
      const slug = meta[0];
      const url = api.flowerIconUrl(slug, colRu);
      const colLbl = api.trColor ? api.trColor(slug, colRu) : colRu;
      const spLbl = isEn ? f[1] : f[0];
      const flKey = api.getBaseFlowerKey ? api.getBaseFlowerKey(si, colRu) : "";
      const isDone = flKey ? !!owned[flKey] : false;
      return `<span class="vy-spec-chip is-flower is-checkable${isDone ? " is-done" : ""}">
        <button type="button" class="vy-spec-main" data-vy-flower="${si}" title="${tLocal(isEn, "Открыть в планировщике", "Open in planner")}">
          ${url ? `<img src="${esc(url)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
          <span>${esc(colLbl)} ${esc(spLbl)}</span>
        </button>
        ${flKey ? `<button type="button" class="vy-spec-chk" data-vy-fl-key="${esc(flKey)}" aria-pressed="${isDone ? "true" : "false"}" title="${tLocal(isEn, isDone ? "Снять отметку цветка" : "Отметить цветок", isDone ? "Unmark flower" : "Mark flower")}">✓</button>` : ""}
      </span>`;
    }).join("");

    // Creatures
    const allCre = getIsletCreatures(islet, api);
    const shownCre = allCre.filter(c => {
      const isDone = c.key ? !!owned[`col-${c.key}`] : false;
      if (vyCreatureFilter === "missing" && isDone) return false;
      if (vyCreatureFilter === "now") {
        const isNow = c.timeFlag === "" || (c.timeFlag === "day" && clk.isDay) || (c.timeFlag === "night" && !clk.isDay);
        if (!isNow) return false;
      }
      return true;
    });

    const creCardsHtml = shownCre.length
      ? shownCre.map(c => {
        const isDone = c.key ? !!owned[`col-${c.key}`] : false;
        const isWished = c.key ? !!wish[`col-${c.key}`] : false;
        const odds = formatOdds(c, vyTime, vyQuality, islet);
        const tags = [];
        if (c.timeFlag === "day") tags.push(`<span class="col-tag t-day">${tLocal(isEn, "Только день", "Day only")}</span>`);
        if (c.timeFlag === "night") tags.push(`<span class="col-tag t-night">${tLocal(isEn, "Только ночь", "Night only")}</span>`);
        if (odds.offTime) tags.push(`<span class="col-tag">${tLocal(isEn, "Не сейчас", "Off-time")}</span>`);
        else if (odds.txt) tags.push(`<span class="col-tag${odds.isRare ? " t-gacha" : " t-weather"} num">${esc(odds.txt)}</span>`);
        return `
          <div class="col-item${isDone ? " done" : ""}${odds.offTime ? " vy-offtime" : ""}" data-vy-cre="${esc(c.key)}" ${c.key ? `data-vy-open-cat="creatures" data-vy-open-set="${esc(c.setId)}" data-vy-open-key="${esc(c.key)}" role="button" tabindex="0"` : ""}>
            <span class="col-icon" aria-hidden="true">
              ${c.img ? `<img src="${esc(api.resolveImg(c.img))}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}
            </span>
            <span class="col-text">
              <span class="col-name">${esc(isEn ? c.en : c.ru)}</span>
              <span class="col-tags">${tags.join("")}</span>
            </span>
            ${c.key ? `
              <span class="col-right">
                <button type="button" class="wish-btn${isWished ? " active" : ""}" data-vy-wish="${esc(c.key)}" title="${tLocal(isEn, isWished ? "Убрать из избранного" : "В избранное", isWished ? "Remove wishlist" : "Add wishlist")}" aria-label="Wishlist">♥</button>
                <label class="check-hit">
                  <input type="checkbox" data-vy-col-key="${esc(c.key)}" ${isDone ? "checked" : ""}>
                </label>
              </span>
            ` : ""}
          </div>
        `;
      }).join("")
      : `<div class="vy-empty">${tLocal(isEn, "Нет существ по выбранному фильтру", "No creatures match this filter")}</div>`;

    return `
      <div class="vy-ins-head">
        <div class="vy-ins-title-row">
          <img class="vy-ins-thumb" src="assets/voyage/islet-${esc(islet.id)}.webp" alt="" loading="lazy" onerror="this.remove()">
          <div>
            <h3>${esc(isEn ? islet.en : islet.ru)}</h3>
            <div class="vy-ins-meta">
              <span>${esc(isEn ? islet.ru : islet.en)}</span>
              <span>·</span>
              <span>${esc(isEn ? zone.en : zone.ru)}</span>
              <span>·</span>
              <span style="color:${tp.color};font-weight:600">${esc(isEn ? tp.en : tp.ru)}</span>
              ${islet.unlock8 ? `<span class="vy-tag-lock">${tLocal(isEn, "После 8 островков", "After 8 islets")}</span>` : `<span class="vy-tag-start">${tLocal(isEn, "Со старта", "From start")}</span>`}
            </div>
          </div>
        </div>
        <div class="vy-ins-checks">
          <button type="button" class="btn vy-toggle-btn${st.visited ? " is-on" : ""}" data-vy-visit="${esc(islet.id)}">
            <span>${st.visited ? "✓" : "○"}</span>
            <span>${tLocal(isEn, "Посещён", "Visited")}</span>
          </button>
          <button type="button" class="btn vy-toggle-btn is-star${st.starsDone ? " is-on" : ""}" data-vy-star="${esc(islet.id)}">
            <span>${st.starsDone ? "★" : "☆"}</span>
            <span>${tLocal(isEn, `Звёзды: ${islet.stars}`, `Stars: ${islet.stars}`)}</span>
          </button>
        </div>
      </div>

      <div class="vy-odds-bar">
        <div class="vy-odds-group">${oddsHtml}</div>
        <div class="vy-switch-group">
          <div class="vy-seg" role="group" aria-label="Time">
            <button type="button" class="vy-seg-btn${vyTime === "day" ? " active" : ""}" data-vy-time="day">${tLocal(isEn, "День", "Day")}${clk.isDay && isLiveTime && vyTime === "day" ? ` <small>${tLocal(isEn, "сейчас", "now")}</small>` : ""}</button>
            <button type="button" class="vy-seg-btn${vyTime === "night" ? " active" : ""}" data-vy-time="night">${tLocal(isEn, "Ночь", "Night")}${!clk.isDay && isLiveTime && vyTime === "night" ? ` <small>${tLocal(isEn, "сейчас", "now")}</small>` : ""}</button>
          </div>
          ${islet.quality !== "usual" ? `
            <div class="vy-seg" role="group" aria-label="${tLocal(isEn, "Качество островка", "Islet quality")}" title="${tLocal(isEn, "Показать шансы существ для обычного или редкого островка", "Show creature odds for usual or rare islet")}">
              <button type="button" class="vy-seg-btn${vyQuality === "usual" ? " active" : ""}" data-vy-qual="usual">${tLocal(isEn, "Обычный", "Usual")}</button>
              <button type="button" class="vy-seg-btn${vyQuality === "rare" ? " active" : ""}" data-vy-qual="rare">${tLocal(isEn, "Редкий", "Rare")}</button>
            </div>
          ` : ""}
        </div>
      </div>

      ${islet.quality !== "usual" ? (() => {
        const hasRareDiff = allCre.some(c => c.nightRare > 0);
        const hasRareVisibleNow = shownCre.some(c => formatOdds(c, vyTime, "rare", islet).isRare);
        let noteTxt = "";
        let isRareTone = false;
        if (vyQuality === "rare") {
          isRareTone = true;
          if (hasRareDiff && hasRareVisibleNow) noteTxt = tLocal(isEn, "Редкий островок — показаны повышенные шансы редких существ (фиолетовые ↑ %).", "Rare islet — showing boosted rare creature odds (purple ↑ %).");
          else if (hasRareDiff && vyTime === "day") noteTxt = tLocal(isEn, "На этом островке бонус редкого качества работает для ночных существ — переключите время на «Ночь».", "Rare quality boosts nocturnal creatures here — switch time to Night.");
          else noteTxt = tLocal(isEn, "Редкий островок даёт больше ресурсов, но таблица шансов существ здесь такая же, как на обычном.", "Rare islet yields extra resources, while creature drop odds stay the same here.");
        } else {
          noteTxt = tLocal(isEn, "Переключатель «Обычный / Редкий» меняет шансы появления существ ниже (у редкого островка выше шанс редких видов).", "The Usual / Rare switch changes creature spawn odds below (rare islets boost rare species).");
        }
        return `<div class="vy-qual-note${isRareTone ? " is-rare" : ""}">${esc(noteTxt)}</div>`;
      })() : ""}

      ${compsHtml ? `
        <div class="vy-sec">
          <h4>${tLocal(isEn, "Кого взять с собой", "Recommended companions")}</h4>
          <div class="vy-comp-grid">${compsHtml}</div>
        </div>
      ` : ""}

      ${(matsHtml || flowersHtml) ? `
        <div class="vy-sec">
          <h4>${tLocal(isEn, "Ресурсы и цветы островка", "Local specialties & flowers")}</h4>
          <div class="vy-spec-row">${matsHtml}${flowersHtml}</div>
        </div>
      ` : ""}

      <div class="vy-sec">
        <div class="vy-cre-head">
          <h4>${tLocal(isEn, "Существа на островке", "Islet creatures")} · <span class="num" id="vyInsCreCnt">${st.done} / ${st.total}</span></h4>
          <div class="vy-seg" role="group" aria-label="Creature filter">
            <button type="button" class="vy-seg-btn${vyCreatureFilter === "all" ? " active" : ""}" data-vy-cfilt="all">${tLocal(isEn, "Все", "All")}</button>
            <button type="button" class="vy-seg-btn${vyCreatureFilter === "missing" ? " active" : ""}" data-vy-cfilt="missing">${tLocal(isEn, "Несобранные", "Missing")}</button>
            <button type="button" class="vy-seg-btn${vyCreatureFilter === "now" ? " active" : ""}" data-vy-cfilt="now">${tLocal(isEn, "Сейчас", "Now")}</button>
          </div>
        </div>
        <div class="col-grid vy-cre-grid">${creCardsHtml}</div>
      </div>
    `;
  }

  function refreshInPlaceCounters(root, api) {
    const total = getTotalProgress(api);
    const zone = ZONES.find(z => z.id === vyZone) || ZONES[0];
    const zoneCreatures = getZoneUniqueCreatureKeys(zone.id, api);
    const owned = api.getState().owned || {};
    const zoneCreDone = zoneCreatures.filter(k => !!owned[`col-${k}`]).length;

    const sv = root.querySelector("#vyStatVisit");
    const bv = root.querySelector("#vyBarVisit");
    if (sv) sv.textContent = `${total.visited} / ${total.totalIslets}`;
    if (bv) bv.style.transform = `scaleX(${total.totalIslets ? total.visited / total.totalIslets : 0})`;

    const ss = root.querySelector("#vyStatStars");
    const bs = root.querySelector("#vyBarStars");
    if (ss) ss.textContent = `${total.stars} / ${total.maxStars} ★`;
    if (bs) bs.style.transform = `scaleX(${total.maxStars ? total.stars / total.maxStars : 0})`;

    const sc = root.querySelector("#vyStatZoneCre");
    const bc = root.querySelector("#vyBarZoneCre");
    if (sc) sc.textContent = `${zoneCreDone} / ${zoneCreatures.length}`;
    if (bc) bc.style.transform = `scaleX(${zoneCreatures.length ? zoneCreDone / zoneCreatures.length : 0})`;

    // Update zone tab visited counts
    ZONES.forEach(z => {
      const btn = root.querySelector(`[data-vy-zone="${z.id}"] .vy-zone-cnt`);
      if (btn) btn.textContent = `${getZoneVisitedCount(z.id, api)}/12`;
    });

    // Update selected islet creature count
    const sel = ISLETS.find(x => x.id === vySelectedId);
    if (sel) {
      const st = getIsletStats(sel, api);
      const ic = root.querySelector("#vyInsCreCnt");
      if (ic) ic.textContent = `${st.done} / ${st.total}`;
    }

    // Update map pin badges for active zone
    ISLETS.filter(x => x.zone === zone.id).forEach(isl => {
      const pin = root.querySelector(`.vy-pin[data-vy-select="${isl.id}"]`);
      if (!pin) return;
      const st = getIsletStats(isl, api);
      pin.classList.toggle("is-visited", st.visited);
      let miss = pin.querySelector(".vy-pin-miss");
      if (st.missing > 0) {
        if (!miss) {
          miss = document.createElement("span");
          miss.className = "vy-pin-miss num";
          pin.appendChild(miss);
        }
        miss.textContent = String(st.missing);
      } else if (miss) {
        miss.remove();
      }
      let star = pin.querySelector(".vy-pin-star");
      let done = pin.querySelector(".vy-pin-done");
      if (st.starsDone) {
        if (done) done.remove();
        if (!star) {
          star = document.createElement("span");
          star.className = "vy-pin-star";
          star.setAttribute("aria-hidden", "true");
          star.textContent = "★";
          pin.appendChild(star);
        }
      } else {
        if (star) star.remove();
        if (st.visited && !done) {
          done = document.createElement("span");
          done.className = "vy-pin-done";
          done.setAttribute("aria-hidden", "true");
          done.textContent = "✓";
          pin.appendChild(done);
        } else if (!st.visited && done) {
          done.remove();
        }
      }
      let wish = pin.querySelector(".vy-pin-wish");
      if (st.wished > 0 && !wish) {
        wish = document.createElement("span");
        wish.className = "vy-pin-wish";
        wish.setAttribute("aria-hidden", "true");
        wish.textContent = "♥";
        pin.appendChild(wish);
      } else if (st.wished === 0 && wish) {
        wish.remove();
      }
    });

    // Update list row badges & inline toggles in-place (preserving button listeners)
    const isEn = api.getLang() === "en";
    root.querySelectorAll(".vy-row[data-vy-select]").forEach(row => {
      const isl = ISLETS.find(x => x.id === row.dataset.vySelect);
      if (!isl) return;
      const st = getIsletStats(isl, api);
      row.classList.toggle("is-visited", st.visited);
      const vb = row.querySelector("[data-vy-row-visit]");
      if (vb) {
        vb.classList.toggle("is-on", st.visited);
        vb.setAttribute("aria-pressed", st.visited ? "true" : "false");
        vb.title = tLocal(isEn, st.visited ? "Снять посещение" : "Отметить посещение", st.visited ? "Unmark visited" : "Mark visited");
        vb.textContent = st.visited ? "✓" : "○";
      }
      const sb = row.querySelector("[data-vy-row-star]");
      if (sb) {
        sb.classList.toggle("is-on", st.starsDone);
        sb.setAttribute("aria-pressed", st.starsDone ? "true" : "false");
        sb.title = tLocal(isEn, st.starsDone ? "Снять звёзды" : "Отметить звёзды", st.starsDone ? "Unmark stars" : "Mark stars");
      }
      const badges = row.querySelector(".vy-row-badges");
      if (badges) {
        const missEl = badges.querySelector(".vy-pill-miss, .vy-pill-all");
        if (st.total > 0 && missEl) {
          if (st.missing > 0) {
            missEl.className = "vy-pill-miss num";
            missEl.title = tLocal(isEn, `Существа: собрано ${st.done} из ${st.total} (осталось ${st.missing})`, `Creatures: ${st.done}/${st.total} collected (${st.missing} left)`);
          } else {
            missEl.className = "vy-pill-all num";
            missEl.title = tLocal(isEn, `Все существа собраны (${st.total}/${st.total})`, `All creatures collected (${st.total}/${st.total})`);
          }
          missEl.innerHTML = `${CRE_MINI_SVG}${st.done}/${st.total}`;
        }
        let wishEl = badges.querySelector(".vy-pill-wish");
        if (st.wished > 0) {
          if (!wishEl) {
            wishEl = document.createElement("span");
            wishEl.className = "vy-pill-wish";
            wishEl.title = tLocal(isEn, "Есть избранное", "Wishlist creature");
            badges.insertBefore(wishEl, badges.firstChild);
          }
          wishEl.textContent = `♥ ${st.wished}`;
        } else if (wishEl) {
          wishEl.remove();
        }
      }
    });

    // Update unlock bar & bulk zone buttons
    const zoneIslets = ISLETS.filter(x => x.zone === zone.id);
    const zoneVisited = getZoneVisitedCount(zone.id, api);
    const unlockBar = root.querySelector(".vy-unlock-bar");
    if (unlockBar) {
      unlockBar.innerHTML = zoneVisited >= 8
        ? `<span class="vy-unlock-ok">✓ ${tLocal(isEn, `Все 12 островков сектора ${zone.code} открыты`, `All 12 islets in ${zone.code} unlocked`)}</span>`
        : `<span>${tLocal(isEn, `До открытия редких 4 островков: ${zoneVisited} / 8 посещено`, `Unlock 4 late islets: ${zoneVisited} / 8 visited`)}</span>`;
    }
    const bulkV = root.querySelector(`[data-vy-zone-visit-all="${zone.id}"]`);
    if (bulkV) {
      const allV = zoneIslets.every(x => !!owned[`vy-visit-${x.id}`]);
      bulkV.classList.toggle("is-on", allV);
      bulkV.textContent = allV ? tLocal(isEn, "Снять все", "Unmark all") : tLocal(isEn, "Отметить все", "Mark all");
    }
    const bulkS = root.querySelector(`[data-vy-zone-star-all="${zone.id}"]`);
    if (bulkS) {
      const allS = zoneIslets.every(x => !!owned[`vy-star-${x.id}`]);
      bulkS.classList.toggle("is-on", allS);
      bulkS.textContent = allS ? tLocal(isEn, "Снять ★", "Clear ★") : tLocal(isEn, "Все ★", "All ★");
    }
    if (sel) {
      const selSt = getIsletStats(sel, api);
      const insV = root.querySelector(`#vyInspector [data-vy-visit="${sel.id}"]`);
      if (insV) {
        insV.classList.toggle("is-on", selSt.visited);
        const ico = insV.querySelector("span");
        if (ico) ico.textContent = selSt.visited ? "✓" : "○";
      }
      const insS = root.querySelector(`#vyInspector [data-vy-star="${sel.id}"]`);
      if (insS) {
        insS.classList.toggle("is-on", selSt.starsDone);
        const ico = insS.querySelector("span");
        if (ico) ico.textContent = selSt.starsDone ? "★" : "☆";
      }
    }
  }

  function bind(root, api) {
    const remount = () => {
      root.innerHTML = renderHtml(api);
      bind(root, api);
    };

    const faqBtn = root.querySelector("#voyageFaqBtn");
    if (faqBtn && typeof window.openSectionFaqModal === "function") {
      faqBtn.onclick = () => {
        const isEn = api.getLang() === "en";
        window.openSectionFaqModal(
          isEn ? "Starsea Voyage FAQ" : "Частые вопросы об Астровояже",
          [
            {
              qRu: "Как работает Астровояж?",
              qEn: "How does Starsea Voyage work?",
              aRu: "Астровояж открывает доступ к 36 небольшим островкам Звёздного моря, сгруппированным по зонам. На каждом островке есть свои ресурсы, базовые семена цветов, существа и звёздные цели.",
              aEn: "Starsea Voyage lets you visit 36 small islets grouped into zones. Each islet features unique specialties, base flower seeds, creatures, and star objectives."
            },
            {
              qRu: "Когда обновляются островки и ресурсы?",
              qEn: "When do islets and resources refresh?",
              aRu: "Доступные вылазки и спавны ресурсов обновляются после ежедневного сброса сервера (проверяйте таймер до сброса в верхней панели сайта). Часть редких существ зависит от времени суток и погоды.",
              aEn: "Trips and resource spawns refresh after the daily server reset (check the countdown timer in the top bar). Some rare creatures also depend on time of day and weather."
            },
            {
              qRu: "Где искать базовые семена цветов?",
              qEn: "Where can I find base flower seeds?",
              aRu: "В разделе «Цветы» под деревом скрещивания указаны конкретные островки Астровояжа, на которых встречаются нужные базовые цвета — нажмите на чип островка, чтобы сразу открыть его здесь.",
              aEn: "In the Flowers section, the chips beneath the breeding tree show which Starsea islets carry the needed base colors — click any chip to jump straight to that islet here."
            },
            {
              qRu: "Зачем отмечать посещения и звёзды?",
              qEn: "Why track visited islets and stars?",
              aRu: "Отметки помогают не потерять, какие островки уже исследованы полностью, а на каких остались неоткрытые ресурсы, существа или звёздные задания.",
              aEn: "Tracking helps you see at a glance which islets are fully completed and which still have missing specialties, creatures, or star goals."
            },
            {
              qRu: "Стоит ли брать спутников?",
              qEn: "Should I bring companions?",
              aRu: "Да, спутники помогают в вылазках и дают полезные бонусы к сбору ресурсов и исследованию — подходящие варианты показаны в карточке выбранного островка.",
              aEn: "Yes, companions provide helpful bonuses for gathering and exploring during voyages — recommended options are listed inside each islet's panel."
            }
          ]
        );
      };
    }

    const searchEl = root.querySelector("#vySearch");
    if (searchEl) {
      let timer = null;
      searchEl.oninput = e => {
        vyQuery = e.target.value;
        clearTimeout(timer);
        timer = setTimeout(() => {
          const pos = searchEl.selectionStart;
          remount();
          const nextEl = root.querySelector("#vySearch");
          if (nextEl) {
            nextEl.focus();
            try { nextEl.setSelectionRange(pos, pos); } catch {}
          }
        }, 120);
      };
    }

    const filtToggle = root.querySelector("#vyFiltersToggle");
    if (filtToggle) {
      filtToggle.onclick = () => {
        vyFiltersOpen = !vyFiltersOpen;
        const isEn = api.getLang() === "en";
        const drawer = root.querySelector("#vyFiltersDrawer");
        if (drawer) drawer.classList.toggle("hidden", !vyFiltersOpen);
        filtToggle.classList.toggle("active", vyFiltersOpen);
        filtToggle.setAttribute("aria-expanded", vyFiltersOpen ? "true" : "false");
        const sp = filtToggle.querySelector("span");
        if (sp) sp.textContent = vyFiltersOpen ? tLocal(isEn, "Скрыть фильтры", "Hide filters") : tLocal(isEn, "Фильтры", "Filters");
      };
    }

    root.querySelectorAll("[data-vy-quick]").forEach(btn => {
      btn.onclick = () => { vyQuick = btn.dataset.vyQuick; remount(); };
    });
    root.querySelectorAll("[data-vy-type]").forEach(btn => {
      btn.onclick = () => { vyType = btn.dataset.vyType; remount(); };
    });
    root.querySelectorAll("[data-vy-zone]").forEach(btn => {
      btn.onclick = () => {
        vyZone = btn.dataset.vyZone;
        const first = ISLETS.find(x => x.zone === vyZone);
        if (first) vySelectedId = first.id;
        remount();
      };
    });
    root.querySelectorAll("[data-vy-select]").forEach(btn => {
      btn.onclick = e => {
        if (e.target.closest("[data-vy-row-visit]") || e.target.closest("[data-vy-row-star]")) return;
        const id = btn.dataset.vySelect;
        const zOf = btn.dataset.vyZoneOf;
        if (zOf && zOf !== vyZone) vyZone = zOf;
        vySelectedId = id;
        remount();
      };
      if (btn.classList.contains("vy-row")) {
        btn.onkeydown = e => {
          if (e.key === "Enter" || e.key === " ") {
            if (e.target.closest("button")) return;
            e.preventDefault();
            btn.click();
          }
        };
      }
    });

    root.querySelectorAll("[data-vy-row-visit]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const id = btn.dataset.vyRowVisit;
        const st = api.getState();
        st.owned[`vy-visit-${id}`] = !st.owned[`vy-visit-${id}`];
        api.save();
        api.refreshStats();
        refreshInPlaceCounters(root, api);
      };
    });
    root.querySelectorAll("[data-vy-row-star]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const id = btn.dataset.vyRowStar;
        const st = api.getState();
        const next = !st.owned[`vy-star-${id}`];
        st.owned[`vy-star-${id}`] = next;
        if (next) st.owned[`vy-visit-${id}`] = true;
        api.save();
        api.refreshStats();
        refreshInPlaceCounters(root, api);
      };
    });
    root.querySelectorAll("[data-vy-zone-visit-all]").forEach(btn => {
      btn.onclick = () => {
        const zId = btn.dataset.vyZoneVisitAll;
        const list = ISLETS.filter(x => x.zone === zId);
        const st = api.getState();
        const allDone = list.every(x => !!st.owned[`vy-visit-${x.id}`]);
        const next = !allDone;
        list.forEach(x => { st.owned[`vy-visit-${x.id}`] = next; });
        api.save();
        api.refreshStats();
        refreshInPlaceCounters(root, api);
      };
    });
    root.querySelectorAll("[data-vy-zone-star-all]").forEach(btn => {
      btn.onclick = () => {
        const zId = btn.dataset.vyZoneStarAll;
        const list = ISLETS.filter(x => x.zone === zId);
        const st = api.getState();
        const allDone = list.every(x => !!st.owned[`vy-star-${x.id}`]);
        const next = !allDone;
        list.forEach(x => {
          st.owned[`vy-star-${x.id}`] = next;
          if (next) st.owned[`vy-visit-${x.id}`] = true;
        });
        api.save();
        api.refreshStats();
        refreshInPlaceCounters(root, api);
      };
    });

    // Visit / Stars toggles (in-place update, zero image blink!)
    const visitBtn = root.querySelector("[data-vy-visit]");
    if (visitBtn) {
      visitBtn.onclick = () => {
        const id = visitBtn.dataset.vyVisit;
        const st = api.getState();
        const k = `vy-visit-${id}`;
        const next = !st.owned[k];
        st.owned[k] = next;
        api.save();
        api.refreshStats();
        visitBtn.classList.toggle("is-on", next);
        const ico = visitBtn.querySelector("span");
        if (ico) ico.textContent = next ? "✓" : "○";
        refreshInPlaceCounters(root, api);
      };
    }
    const starBtn = root.querySelector("[data-vy-star]");
    if (starBtn) {
      starBtn.onclick = () => {
        const id = starBtn.dataset.vyStar;
        const st = api.getState();
        const k = `vy-star-${id}`;
        const vk = `vy-visit-${id}`;
        const next = !st.owned[k];
        st.owned[k] = next;
        if (next) st.owned[vk] = true; // collecting star implies visited
        api.save();
        api.refreshStats();
        starBtn.classList.toggle("is-on", next);
        const ico = starBtn.querySelector("span");
        if (ico) ico.textContent = next ? "★" : "☆";
        const vb = root.querySelector(`[data-vy-visit="${id}"]`);
        if (vb && next) {
          vb.classList.add("is-on");
          const vi = vb.querySelector("span");
          if (vi) vi.textContent = "✓";
        }
        refreshInPlaceCounters(root, api);
      };
    }

    // Time / Quality / Creature filter switchers (update inspector only!)
    const refreshInspector = () => {
      const sel = ISLETS.find(x => x.id === vySelectedId);
      const ins = root.querySelector("#vyInspector");
      if (sel && ins) {
        ins.innerHTML = renderInspectorHtml(sel, api);
        bindInspector(root, api);
      }
    };
    bindInspector(root, api, refreshInspector);
  }

  function bindInspector(root, api, refreshInspector) {
    if (!refreshInspector) {
      refreshInspector = () => {
        const sel = ISLETS.find(x => x.id === vySelectedId);
        const ins = root.querySelector("#vyInspector");
        if (sel && ins) {
          ins.innerHTML = renderInspectorHtml(sel, api);
          bindInspector(root, api, refreshInspector);
        }
      };
    }
    const ins = root.querySelector("#vyInspector");
    if (!ins) return;

    // Visit / Stars toggles (re-bind when inspector refreshed)
    const visitBtn = ins.querySelector("[data-vy-visit]");
    if (visitBtn) {
      visitBtn.onclick = () => {
        const id = visitBtn.dataset.vyVisit;
        const st = api.getState();
        const k = `vy-visit-${id}`;
        const next = !st.owned[k];
        st.owned[k] = next;
        api.save();
        api.refreshStats();
        visitBtn.classList.toggle("is-on", next);
        const ico = visitBtn.querySelector("span");
        if (ico) ico.textContent = next ? "✓" : "○";
        refreshInPlaceCounters(root, api);
      };
    }
    const starBtn = ins.querySelector("[data-vy-star]");
    if (starBtn) {
      starBtn.onclick = () => {
        const id = starBtn.dataset.vyStar;
        const st = api.getState();
        const k = `vy-star-${id}`;
        const vk = `vy-visit-${id}`;
        const next = !st.owned[k];
        st.owned[k] = next;
        if (next) st.owned[vk] = true;
        api.save();
        api.refreshStats();
        starBtn.classList.toggle("is-on", next);
        const ico = starBtn.querySelector("span");
        if (ico) ico.textContent = next ? "★" : "☆";
        const vb = ins.querySelector(`[data-vy-visit="${id}"]`);
        if (vb && next) {
          vb.classList.add("is-on");
          const vi = vb.querySelector("span");
          if (vi) vi.textContent = "✓";
        }
        refreshInPlaceCounters(root, api);
      };
    }

    ins.querySelectorAll("[data-vy-time]").forEach(btn => {
      btn.onclick = () => { vyTime = btn.dataset.vyTime; refreshInspector(); };
    });
    ins.querySelectorAll("[data-vy-qual]").forEach(btn => {
      btn.onclick = () => { vyQuality = btn.dataset.vyQual; refreshInspector(); };
    });
    ins.querySelectorAll("[data-vy-cfilt]").forEach(btn => {
      btn.onclick = () => { vyCreatureFilter = btn.dataset.vyCfilt; refreshInspector(); };
    });
    root.querySelectorAll("[data-vy-nb]").forEach(btn => {
      btn.onclick = () => api.openNeighbor(btn.dataset.vyNb);
    });
    ins.querySelectorAll("[data-vy-flower]").forEach(btn => {
      btn.onclick = () => api.openFlowerSpecies(Number(btn.dataset.vyFlower) || 0);
    });
    ins.querySelectorAll("[data-vy-spec-key]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const key = btn.dataset.vySpecKey;
        const st = api.getState();
        const next = !st.owned[`col-${key}`];
        st.owned[`col-${key}`] = next;
        api.save();
        api.refreshStats();
        btn.setAttribute("aria-pressed", next ? "true" : "false");
        btn.closest(".vy-spec-chip")?.classList.toggle("is-done", next);
      };
    });
    ins.querySelectorAll("[data-vy-fl-key]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const key = btn.dataset.vyFlKey;
        const st = api.getState();
        const next = !st.owned[key];
        if (api.setFlowerOwnedKey) api.setFlowerOwnedKey(key, next);
        else st.owned[key] = next;
        api.save();
        api.refreshStats();
        btn.setAttribute("aria-pressed", next ? "true" : "false");
        btn.closest(".vy-spec-chip")?.classList.toggle("is-done", next);
      };
    });

    // Wishlist button on creature cards
    ins.querySelectorAll("[data-vy-wish]").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const key = btn.dataset.vyWish;
        const st = api.getState();
        st.wish = st.wish || {};
        const next = !st.wish[`col-${key}`];
        st.wish[`col-${key}`] = next;
        api.save();
        btn.classList.toggle("active", next);
        refreshInPlaceCounters(root, api);
      };
    });

    // Creature checkbox (in-place sync, zero flicker!)
    ins.querySelectorAll("input[data-vy-col-key]").forEach(inp => {
      inp.onchange = () => {
        const key = inp.dataset.vyColKey;
        const st = api.getState();
        st.owned[`col-${key}`] = inp.checked;
        api.save();
        api.refreshStats();
        const card = inp.closest(".col-item");
        if (card) card.classList.toggle("done", inp.checked);
        refreshInPlaceCounters(root, api);
      };
    });

    // Open item modal when clicking creature card or material chip
    ins.querySelectorAll("[data-vy-open-key]").forEach(el => {
      el.onclick = e => {
        if (e.target.closest(".check-hit") || e.target.closest(".wish-btn") || e.target.matches("input[data-vy-col-key]")) return;
        api.openItemModal(el.dataset.vyOpenCat, el.dataset.vyOpenSet, el.dataset.vyOpenKey);
      };
    });
  }

  const FLOWER_EN_COLORS = {
    "Белый": "white", "Жёлтый": "yellow", "Бирюзовый": "teal", "Оранжевый": "orange",
    "Фиолетовый": "purple", "Розовый": "pink", "Красный": "red", "Синий": "blue"
  };
  const FLOWER_EN_SPECIES = {
    6: "bellflower", 7: "dwarf dahlia", 8: "stock", 9: "canna",
    10: "moss rose", 11: "agapanthus", 12: "winter adonis"
  };

  function findIsletsForItem(enName, catId) {
    const target = normName(enName);
    if (!target) return [];
    const results = [];
    const seen = new Set();
    const zoneOrder = { h83: 0, t31: 1, h84: 2 };

    ISLETS.forEach(isl => {
      const zone = ZONES.find(z => z.id === isl.zone);
      if (!catId || catId === "creatures") {
        for (const pid of (isl.pools || [])) {
          const hit = (POOLS[pid] || []).find(entry => normName(entry[0]) === target);
          if (hit && !seen.has(isl.id)) {
            seen.add(isl.id);
            results.push({ islet: isl, zone, kind: "creature", timeFlag: hit[4], dayUsual: hit[1], nightUsual: hit[2], nightRare: hit[3] });
            break;
          }
        }
      }
      if (!seen.has(isl.id) && (!catId || catId === "other" || catId === "plants")) {
        if ((isl.mats || []).some(m => normName(m) === target)) {
          seen.add(isl.id);
          results.push({ islet: isl, zone, kind: "mat", timeFlag: "" });
        }
      }
      if (!seen.has(isl.id) && (!catId || catId === "flowers" || catId === "plants")) {
        const hitFl = (isl.flowers || []).some(([si, colRu]) => {
          const spEn = FLOWER_EN_SPECIES[si] || "";
          const cEn = FLOWER_EN_COLORS[colRu] || "";
          return spEn && cEn && normName(`${cEn} ${spEn}`) === target;
        });
        if (hitFl) {
          seen.add(isl.id);
          results.push({ islet: isl, zone, kind: "flower", timeFlag: "" });
        }
      }
    });
    if (results.length === 0 && (!catId || catId === "flowers" || catId === "plants")) {
      const spHit = Object.entries(FLOWER_EN_SPECIES).find(([, sp]) => sp && target.endsWith(normName(sp)));
      if (spHit) {
        findIsletsForFlowerSpecies(Number(spHit[0])).forEach(m => {
          results.push({ islet: m.islet, zone: m.zone, kind: "flower", timeFlag: "" });
        });
      }
    }
    results.sort((a, b) => (zoneOrder[a.islet.zone] ?? 9) - (zoneOrder[b.islet.zone] ?? 9) || a.islet.ru.localeCompare(b.islet.ru, "ru"));
    return results;
  }

  function findIsletsForFlowerSpecies(speciesIdx) {
    const si = Number(speciesIdx);
    const zoneOrder = { h83: 0, t31: 1, h84: 2 };
    return ISLETS
      .filter(isl => (isl.flowers || []).some(([s]) => s === si))
      .map(isl => ({
        islet: isl,
        zone: ZONES.find(z => z.id === isl.zone),
        colors: (isl.flowers || []).filter(([s]) => s === si).map(([, c]) => c)
      }))
      .sort((a, b) => (zoneOrder[a.islet.zone] ?? 9) - (zoneOrder[b.islet.zone] ?? 9));
  }

  function findZonesForNeighbor(neighborId) {
    if (!neighborId) return [];
    const res = [];
    ZONES.forEach(zone => {
      (zone.firstNeighbors || []).forEach(fn => {
        if (fn.id === neighborId) {
          res.push({ zone, noteRu: fn.noteRu || "", noteEn: fn.noteEn || "" });
        }
      });
    });
    return res;
  }

  window.PPT_VOYAGE = {
    ZONES,
    TYPES,
    POOLS,
    ISLETS,
    findIsletsForItem,
    findIsletsForFlowerSpecies,
    findZonesForNeighbor,
    selectIslet(isletId) {
      const isl = ISLETS.find(x => x.id === isletId);
      if (!isl) return false;
      vyZone = isl.zone;
      vySelectedId = isl.id;
      return true;
    },
    selectZone(zoneId) {
      const z = ZONES.find(x => x.id === zoneId);
      if (!z) return false;
      vyZone = z.id;
      const first = ISLETS.find(x => x.zone === z.id);
      if (first) vySelectedId = first.id;
      return true;
    },
    mount(root, api) {
      if (!root || !api) return;
      root.innerHTML = renderHtml(api);
      bind(root, api);
    }
  };
})();
