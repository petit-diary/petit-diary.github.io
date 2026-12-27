// Keepsakes & Archiboo requirements (source: petitcatalog.com)
(function () {
  const C = {
    snowspring: { ru: "Снежновесенний арчибу", en: "Snowspring Archiboo", img: "https://cdn.petitcatalog.com/img/item/200008.d0d8b4df.128.webp" },
    white: { ru: "Белый арчибу", en: "White Archiboo", img: "https://cdn.petitcatalog.com/img/item/200025.5a2a34af.128.webp" },
    mirabell: { ru: "Звёздный колокольчик", en: "Mirabell", img: "https://cdn.petitcatalog.com/img/item/200009.91301774.128.webp" },
    dough: { ru: "Монетки", en: "Dough", img: "https://cdn.petitcatalog.com/img/item/200002.dd83a559.128.webp" },
    luca: { ru: "Росток Луки", en: "Lucasprout", img: "https://cdn.petitcatalog.com/img/item/200010.45c2fd14.128.webp" },
    whistle: { ru: "Морской рожок", en: "Sea Whistle", img: "https://cdn.petitcatalog.com/img/item/200029.331c25d8.128.webp" }
  };

  const dough = n => ({ ru: `${n} × Монетки`, en: `${n} × Dough`, img: C.dough.img });
  const luca = n => ({ ru: `${n} × Росток Луки`, en: `${n} × Lucasprout`, img: C.luca.img });
  const whistle = () => ({ ru: "Морской рожок", en: "Sea Whistle", img: C.whistle.img });
  const mirabell = () => ({ ru: "Звёздный колокольчик", en: "Mirabell", img: C.mirabell.img });

  function makeSnowfallTiers(cfg) {
    return [
      { t: 1, cost: 6, free: luca(10), pass: cfg.t1 },
      { t: 2, cost: 6, again: 3, free: cfg.t2, pass: luca(10) },
      { t: 3, cost: 6, free: dough(1000), pass: whistle() },
      { t: 4, cost: 10, free: luca(10), pass: cfg.t4 },
      { t: 5, cost: 10, free: cfg.t5, pass: luca(10) },
      { t: 6, cost: 10, free: whistle(), pass: dough(2000) },
      { t: 7, cost: 10, free: luca(10), pass: cfg.t7 },
      { t: 8, cost: 10, free: cfg.t8, pass: luca(10) },
      { t: 9, cost: 10, free: dough(1000), pass: whistle() },
      { t: 10, cost: 11, free: luca(10), pass: cfg.t10 },
      { t: 11, cost: 12, free: cfg.t11, pass: luca(10) },
      { t: 12, cost: 13, passOnly: true, pass: mirabell() }
    ];
  }

  function makePermTiers(cfg, t1Cost) {
    return [
      { t: 1, cost: t1Cost || 8, free: dough(200) },
      { t: 2, cost: 32, again: 16, free: cfg.t2 },
      { t: 3, cost: 16, free: luca(10) },
      { t: 4, cost: 48, free: cfg.t4 },
      { t: 5, cost: 16, free: luca(10) },
      { t: 6, cost: 16, free: dough(400) },
      { t: 7, cost: 48, again: 24, free: cfg.t7 },
      { t: 8, cost: 16, free: dough(400) },
      { t: 9, cost: 16, free: luca(10) },
      { t: 10, cost: 16, free: luca(10) },
      { t: 11, cost: 112, free: cfg.t11 }
    ];
  }

  window.KEEPSAKES_DATA = {
    currencies: C,
    nicknames: {
      dorje: "Lang",
      hapeno: "Harps",
      heyu: "He",
      izochi: "Kokoro",
      manman: "Mannie",
      medowlyn: "Floofie",
      safiri: "Radar Ears",
      rebella: "Rebel-Pebble",
      tika: "Fluffball",
      yunguo: "Blushberry"
    },
    neighbors: {
      medowlyn: {
        archiboo: "snowspring",
        tiers: makeSnowfallTiers({
          t1: { ru: "Украшение для волос «Снежный пир»", en: "Winter Banquet Headband", img: "/img/outfits/o3662.webp?v=57dba1cbb6", cat: "clothing", key: "o3662" },
          t2: { ru: "Вальсовая колонна «Цветочная обитель»", en: "Florium Waltz Pillar", img: "/img/furniture/f5266.webp?v=1c5b6f5a45", cat: "furniture", key: "f5266" },
          t4: { ru: "Двухместная скамья «Цветочная обитель»", en: "Florium Secret Bench", img: "/img/furniture/f5268.webp?v=7f1b0eb5ff", cat: "furniture", key: "f5268" },
          t5: { ru: "Эмоция: Поправить волосы", en: "Reaction: Brush Hair", img: "https://cdn.petitcatalog.com/img/item/27519.ff6b6631.128.webp" },
          t7: { ru: "Праздничные сани «Цветочная обитель»", en: "Florium Gift Sleigh", img: "/img/furniture/f5267.webp?v=dd34a05ca5", cat: "furniture", key: "f5267" },
          t8: { ru: "Обувь «Снежный пир»", en: "Winter Banquet Shoes", img: "/img/outfits/o3664.webp?v=a2e634b952", cat: "clothing", key: "o3664" },
          t10: { ru: "Платье «Снежный пир»", en: "Winter Banquet Dress", img: "/img/outfits/o3663.webp?v=79e429c1bf", cat: "clothing", key: "o3663" },
          t11: { ru: "Титул: Drowsy Cloudlet", en: "Title: Drowsy Cloudlet", img: "https://cdn.petitcatalog.com/img/item/201009.1dfea1a9.128.webp" }
        })
      },
      rebella: {
        archiboo: "snowspring",
        tiers: makeSnowfallTiers({
          t1: { ru: "Люменитовая кирка", en: "Lumenite Mattock", img: "/img/outfits/o5047.webp?v=98db057b7b", cat: "clothing", key: "o5047" },
          t2: { ru: "Лестница «Лазурный флюорит»", en: "Azure Fluorite Steps", img: "/img/furniture/f5305.webp?v=b0da528532", cat: "furniture", key: "f5305" },
          t4: { ru: "Арка «Лазурный флюорит»", en: "Azure Fluorite Arch", img: "/img/furniture/f5306.webp?v=43d377b6da", cat: "furniture", key: "f5306" },
          t5: { ru: "Эмоция: Р-р-р!", en: "Reaction: Rawr", img: "https://cdn.petitcatalog.com/img/item/27541.f52e4332.128.webp" },
          t7: { ru: "Лазурный топор в камне", en: "Azure Mattock in the Stone", img: "/img/furniture/f5304.webp?v=e1b558b5f4", cat: "furniture", key: "f5304" },
          t8: { ru: "Люменитовая каска", en: "Lumenite Miner's Hat", img: "/img/outfits/o5045.webp?v=e8724a8efa", cat: "clothing", key: "o5045" },
          t10: { ru: "Люменитовые перчатки", en: "Lumenite Gloves", img: "/img/outfits/o5043.webp?v=b08c10c651", cat: "clothing", key: "o5043" },
          t11: { ru: "Титул: Iridescent Cliffs", en: "Title: Iridescent Cliffs", img: "https://cdn.petitcatalog.com/img/item/201013.9f04686a.128.webp" }
        })
      },
      heyu: {
        archiboo: "snowspring",
        tiers: makeSnowfallTiers({
          t1: { ru: "Веер из перьев облачного журавля", en: "Cloudborne Crane Feather Fan", img: "/img/outfits/o3407.webp?v=d73df9e61c", cat: "clothing", key: "o3407" },
          t2: { ru: "Мольберт «Журавль под луной»", en: "Moonlit Crane Scroll Stand", img: "/img/furniture/f4503.webp?v=5f4d40029a", cat: "furniture", key: "f4503" },
          t4: { ru: "Утёс «Журавль и слива»", en: "Plum-Perched Crane Rock", img: "/img/furniture/f3493.webp?v=999e927de7", cat: "furniture", key: "f3493" },
          t5: { ru: "Эмоция: Стойка журавля", en: "Reaction: Crane Stance", img: "https://cdn.petitcatalog.com/img/item/27553.cffad633.128.webp" },
          t7: { ru: "Беседка «Журавль и слива»", en: "Moonlit Crane & Plum Pavilion", img: "/img/furniture/f4505.webp?v=a20e42cfff", cat: "furniture", key: "f4505" },
          t8: { ru: "Шапочка для душа «Журавль в облаках»", en: "Cloudborne Crane Towel Turban", img: "/img/outfits/o3396.webp?v=a8a0a62dde", cat: "clothing", key: "o3396" },
          t10: { ru: "Банный халат «Журавль в облаках»", en: "Cloudborne Crane Bathrobe", img: "/img/outfits/o3401.webp?v=3db49231c4", cat: "clothing", key: "o3401" },
          t11: { ru: "Титул: Soaring Cranes", en: "Title: Soaring Cranes", img: "https://cdn.petitcatalog.com/img/item/201020.a5690bc3.128.webp" }
        })
      },
      dorje: {
        archiboo: "white",
        tiers: makePermTiers({
          t2: { ru: "Настенный светильник «Деревенская шляпа»", en: "Straw Hat Wall Light", img: "/img/furniture/f5311.webp?v=c2abf56321", cat: "furniture", key: "f5311" },
          t4: { ru: "Эмоция: Танец таши", en: "Reaction: Tashi Dance", img: "https://cdn.petitcatalog.com/img/item/27518.c423b27b.128.webp" },
          t7: { ru: "Диван «Полевые цветы»", en: "Meadow Bloom Sofa", img: "/img/furniture/f5310.webp?v=69a292a1f7", cat: "furniture", key: "f5310" },
          t11: { ru: "Титул: Crimsoncloud Cliffs", en: "Title: Crimsoncloud Cliffs", img: "https://cdn.petitcatalog.com/img/item/201002.252b350a.128.webp" }
        })
      },
      hapeno: {
        archiboo: "white",
        tiers: makePermTiers({
          t2: { ru: "Экран в реальном времени", en: "Live Display", img: "/img/furniture/f3984.webp?v=a4023dda5d", cat: "furniture", key: "f3984" },
          t4: { ru: "Эмоция: Проезжай", en: "Reaction: Go Ahead", img: "https://cdn.petitcatalog.com/img/item/27540.e9ffcd48.128.webp" },
          t7: { ru: "Городской мусорный бак", en: "Urban Trash Can", img: "/img/furniture/f3899.webp?v=82136ff5a1", cat: "furniture", key: "f3899" },
          t11: { ru: "Титул: Skywoven Plume", en: "Title: Skywoven Plume", img: "https://cdn.petitcatalog.com/img/item/201014.49f05c1c.128.webp" }
        })
      },
      izochi: {
        archiboo: "white",
        tiers: makePermTiers({
          t2: { ru: "Жалюзи «Дикий лес»", en: "Woodland Blinds", img: "/img/furniture/f4567.webp?v=ba9cbba33e", cat: "furniture", key: "f4567" },
          t4: { ru: "Эмоция: Превращение", en: "Reaction: Transform", img: "https://cdn.petitcatalog.com/img/item/27521.7188109f.128.webp" },
          t7: { ru: "Шкаф с ящиками «Дикий лес»", en: "Woodland Cubby Shelf", img: "/img/furniture/f4566.webp?v=699bfc2cb9", cat: "furniture", key: "f4566" },
          t11: { ru: "Титул: Pawprint Sigil", en: "Title: Pawprint Sigil", img: "https://cdn.petitcatalog.com/img/item/201004.f0ec0a14.128.webp" }
        })
      },
      manman: {
        archiboo: "white",
        tiers: makePermTiers({
          t2: { ru: "Курильница воителя", en: "Master's Incense Burner", img: "/img/furniture/f3553.webp?v=2ca10c8c88", cat: "furniture", key: "f3553" },
          t4: { ru: "Эмоция: Вин-Чун", en: "Reaction: Wing Chun", img: "https://cdn.petitcatalog.com/img/item/27554.21195de3.128.webp" },
          t7: { ru: "Оружейная стойка странствующего воина", en: "Master's Weapon Rack", img: "/img/furniture/f3546.webp?v=042f6f62bf", cat: "furniture", key: "f3546" },
          t11: { ru: "Титул: Wing Chun Flow", en: "Title: Wing Chun Flow", img: "https://cdn.petitcatalog.com/img/item/201021.916dc1df.128.webp" }
        })
      },
      safiri: {
        archiboo: "white",
        tiers: makePermTiers({
          t2: { ru: "Бутылочка с песком заката", en: "Sunset Sandscape Bottle", img: "/img/furniture/f3918.webp?v=91778abbc6", cat: "furniture", key: "f3918" },
          t4: { ru: "Эмоция: Подбодрить", en: "Reaction: Cheer On", img: "https://cdn.petitcatalog.com/img/item/27523.497222a6.128.webp" },
          t7: { ru: "Набор кубиков", en: "Building Block Set", img: "/img/furniture/f5419.webp?v=bbdb5e6d06", cat: "furniture", key: "f5419" },
          t11: { ru: "Титул: Echoing Star Sigil", en: "Title: Echoing Star Sigil", img: "https://cdn.petitcatalog.com/img/item/201011.8050f490.128.webp" }
        })
      },
      tika: {
        archiboo: "white",
        tiers: makePermTiers({
          t2: { ru: "Горшочек с рассадой «Детство»", en: "Whimsical Sprout Planter", img: "/img/furniture/f5318.webp?v=d93ddbdf23", cat: "furniture", key: "f5318" },
          t4: { ru: "Эмоция: Каприз", en: "Reaction: Tantrum", img: "https://cdn.petitcatalog.com/img/item/27555.87eb7aaa.128.webp" },
          t7: { ru: "Детская книга сказок", en: "Whimsical Storybook", img: "/img/furniture/f5317.webp?v=1ddc6d88fa", cat: "furniture", key: "f5317" },
          t11: { ru: "Титул: Mossy Reef", en: "Title: Mossy Reef", img: "https://cdn.petitcatalog.com/img/item/201022.8d786a11.128.webp" }
        })
      },
      yunguo: {
        archiboo: "white",
        tiers: makePermTiers({
          t2: { ru: "Полог для кровати «Нефритовый бамбук»", en: "Jade Bamboo Canopy", img: "/img/furniture/f5496.webp?v=ffb9c4fca9", cat: "furniture", key: "f5496" },
          t4: { ru: "Эмоция: Бадуаньцзинь", en: "Reaction: Baduanjin", img: "https://cdn.petitcatalog.com/img/item/27520.2bfbf670.128.webp" },
          t7: { ru: "Ширма «Золотой бамбук»", en: "Golden Bamboo Screen", img: "/img/furniture/f5443.webp?v=0e420f4985", cat: "furniture", key: "f5443" },
          t11: { ru: "Титул: Bamboo Brooks", en: "Title: Bamboo Brooks", img: "https://cdn.petitcatalog.com/img/item/201001.f0176e13.128.webp" }
        }, 1)
      }
    },
    wonderSnowfall: [
      { id: "waters", ch: 1, cost: 1, ru: "Snowspring Waters", en: "Snowspring Waters", img: C.mirabell.img },
      { id: "wand", ch: 2, cost: 1, ru: "Трость «Морозный вальс»", en: "Frostwaltz Wand", img: "/img/outfits/o5088.webp?v=d8c7542de5", cat: "clothing", key: "o5088" },
      { id: "spring", ch: 3, cost: 1, ru: "Бассейн «Снежная слива»", en: "Snowlit Plum Hot Spring", img: "/img/furniture/f4855.webp?v=6a725a04b4", cat: "furniture", key: "f4855" }
    ]
  };
})();
