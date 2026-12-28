// Home screen version history ("What's New") section.

function renderHomeChangelogHtml() {
  const days = Array.isArray(window.CHANGELOG_DATA) ? window.CHANGELOG_DATA : [];
  if (!days.length) return "";

  const daysHtml = days.map(day => {
    const items = Array.isArray(day.items) ? day.items : [];
    if (!items.length) return "";
    const listHtml = items.map(it => `<li>${esc(pickText(it.ru, it.en))}</li>`).join("");
    return `
      <article class="changelog-day">
        <div class="changelog-day-head">
          <time class="changelog-date num">${esc(day.date)}</time>
          <span class="changelog-added">${esc(t("Added"))}</span>
        </div>
        <ol class="changelog-list">${listHtml}</ol>
      </article>
    `;
  }).join("");

  return `
    <section class="card home-hub-sec" id="homeChangelogSec">
      ${renderHomeSectionHead(t("What's New"), t("Feature updates by day"))}
      <div class="changelog-days">${daysHtml}</div>
    </section>
  `;
}

function renderChangelogView() {
  const host = document.getElementById("content");
  if (!host) return;
  host.innerHTML = renderHomeChangelogHtml();
}
