import test from "node:test";
import assert from "node:assert/strict";
import {
  parseGachaWindow,
  parseScheduleFromText,
  deriveGachaToken,
  findBannerPost,
  buildBanners,
  buildNews,
  buildEvents
} from "./update-events.mjs";

test("parses gacha banner windows in both locales", () => {
  assert.deepEqual(
    parseGachaWindow("2026-12-04 06:00:00 UTC+8 ~ 2027-01-13 05:59:59<br>Описание"),
    { start: "2026-12-04T06:00:00+08:00", end: "2027-01-13T05:59:59+08:00" }
  );
  assert.deepEqual(
    parseGachaWindow("2026-12-04 06:00:00 UTC+8 ~ 2027-02-24 05:29:59 UTC+8<br>Description"),
    { start: "2026-12-04T06:00:00+08:00", end: "2027-02-24T05:29:59+08:00" }
  );
  assert.equal(parseGachaWindow("no dates here"), null);
});

test("parses event schedules from RU and EN post bodies", () => {
  assert.deepEqual(
    parseScheduleFromText("Приём работ: 04.12.2026 — 31.01.2027. Оценка: 01.02.2027 — 21.02.2027."),
    { start: "2026-12-04T00:00:00+08:00", end: "2027-01-31T23:59:59+08:00" }
  );
  assert.deepEqual(
    parseScheduleFromText("Submission Period: 2026/12/04 – 2027/01/31. Judging Period: 2027/02/01 – 2027/02/21."),
    { start: "2026-12-04T00:00:00+08:00", end: "2027-01-31T23:59:59+08:00" }
  );
});

test("derives redemption tokens from transforms or draw rewards", () => {
  assert.equal(deriveGachaToken({
    contents: [{ duplicate_transform_list: [{ to_item_name: "Полотно чудес" }], item_probability_list: [] }]
  }), "Полотно чудес");
  assert.equal(deriveGachaToken({
    contents: [{ duplicate_transform_list: [], item_probability_list: [{ item_name: "Yarn ×100" }, { item_name: "Yarn ×24" }] }]
  }), "Yarn");
});

test("fuzzy-matches a banner announcement with inflected Russian names and image data", () => {
  const posts = [
    { iInfoId: 1, sTitle: "Новые комплекты одежды: «Грёзы галактики»", sIntro: "", sExt: JSON.stringify({ image: [{ url: "https://img.test/ru.jpg" }] }) },
    { iInfoId: 2, sTitle: "Другая новость", sIntro: "", sExt: JSON.stringify({ image: [{ url: "https://img.test/other.jpg" }] }) }
  ];
  assert.equal(findBannerPost("Грёзы галактик", posts).iInfoId, 1);
});

test("builds a new banner without manual overrides", () => {
  const ru = [{
    activity_id: 999001,
    base_pool_type: 3,
    probability_type: 4,
    contents: [{
      activity_name: "Тестовая мебель",
      content: "2026-12-04 06:00:00 UTC+8 ~ 2027-01-05 05:59:59<br>Описание",
      item_probability_list: [{ item_name: "Кубик ×100" }],
      duplicate_transform_list: []
    }]
  }];
  const en = [{
    activity_id: 999001,
    base_pool_type: 3,
    probability_type: 4,
    contents: [{
      activity_name: "Test Furniture",
      content: "2026-12-04 06:00:00 UTC+8 ~ 2027-01-05 05:59:59<br>Description",
      item_probability_list: [{ item_name: "Block ×100" }],
      duplicate_transform_list: []
    }]
  }];
  const postsRu = [{ iInfoId: 55, sTitle: "Новая мебель «Тестовая мебель»", sIntro: "", sExt: JSON.stringify({ image: [{ url: "https://img.test/ru-banner.jpg" }] }) }];
  const postsEn = [{ iInfoId: 56, sTitle: "New Test Furniture set", sIntro: "", sExt: JSON.stringify({ image: [{ url: "https://img.test/en-banner.jpg" }] }) }];

  const [banner] = buildBanners(ru, en, postsRu, postsEn);
  assert.equal(banner.id, "p999001");
  assert.equal(banner.kind, "furniture");
  assert.equal(banner.mode, "produce");
  assert.equal(banner.tokRu, "Кубик");
  assert.equal(banner.tokEn, "Block");
  assert.equal(banner.imgRu, "https://img.test/ru-banner.jpg");
  assert.match(banner.urlRu, /detail=55$/);
  assert.equal(banner.end, "2027-01-05T05:59:59+08:00");
});

test("builds a bilingual news feed only from paired posts", () => {
  const ru = [
    { iInfoId: 2, sTitle: "Правила сообщества Petit Planet", dtStartTime: "2026-12-04 08:30:00" },
    { iInfoId: 1, sTitle: "О мерах в отношении нарушителей", dtStartTime: "2026-12-24 19:30:00" },
    { iInfoId: 3, sTitle: "Только RU", dtStartTime: "2026-12-25 10:00:00" }
  ];
  const en = [
    { iInfoId: 1, sTitle: "Account Penalty Notice", dtStartTime: "2026-12-24 19:30:00" },
    { iInfoId: 2, sTitle: "Petit Planet Community Guidelines", dtStartTime: "2026-12-04 08:30:00" }
  ];
  const news = buildNews(ru, en, 5);
  assert.deepEqual(news.map(n => n.ru), ["О мерах в отношении нарушителей", "Правила сообщества Petit Planet"]);
  assert.deepEqual(news.map(n => n.date), ["2026.12.24", "2026.12.04"]);
  assert.equal(news[0].tagRu, "Объявление");
  assert.equal(news[1].tagEn, "Community");
  assert.equal(news[0].urlRu, "https://planet.hoyoverse.com/ru-ru/news?detail=1");
});

test("drops expired and duplicate manual events and auto-adds new official events", () => {
  const now = Date.parse("2026-12-26T12:00:00+08:00");
  const manual = [
    { id: "expired", type: "limited", end: "2026-12-25T10:00:00+08:00" },
    { id: "manual-linked", type: "limited", end: "2027-01-31T23:59:00+08:00", sourceId: 777 },
    { id: "permanent", type: "permanent" }
  ];
  const ru = [
    { iInfoId: 777, sTitle: "Старое ручное событие", sContent: "<p>04.12.2026 — 31.01.2027</p>", dtStartTime: "2026-12-04 00:00:00", sExt: "{}" },
    { iInfoId: 888, sTitle: "Новый конкурс", sContent: "<p>Приём работ: 04.12.2026 — 31.01.2027. Оценка: 01.02.2027 — 21.02.2027.</p>", dtStartTime: "2026-12-04 12:00:00", sExt: JSON.stringify({ image: [{ url: "https://img.test/ru-event.jpg" }] }) },
    { iInfoId: 999, sTitle: "Прошедшее событие", sContent: "<p>01.10.2026 — 01.11.2026</p>", dtStartTime: "2026-10-01 00:00:00", sExt: "{}" }
  ];
  const en = [
    { iInfoId: 888, sTitle: "New Contest", sContent: "<p>Submission Period: 2026/12/04 – 2027/01/31.</p>", dtStartTime: "2026-12-04 12:00:00", sExt: JSON.stringify({ image: [{ url: "https://img.test/en-event.jpg" }] }) }
  ];
  const events = buildEvents(manual, ru, en, now);
  assert.deepEqual(events.map(e => e.id), ["manual-linked", "permanent", "official-888"]);
  assert.equal(events[0].sourceId, undefined);
  const auto = events[2];
  assert.equal(auto.type, "limited");
  assert.equal(auto.start, "2026-12-04T00:00:00+08:00");
  assert.equal(auto.end, "2027-01-31T23:59:59+08:00");
  assert.equal(auto.imgRu, "https://img.test/ru-event.jpg");
  assert.equal(auto.imgEn, "https://img.test/en-event.jpg");
  assert.equal(auto.ru, "Новый конкурс");
  assert.equal(auto.en, "New Contest");
});
