// Anonymous visit counter (Abacus). Counts one visit per browser tab session.
const VISITS_API = "https://abacus.jasoncameron.dev";
const VISITS_NAMESPACE = "truepickptpl.github.io";
const VISITS_KEY = "petit-diary";
let visitCount = null;

function renderVisitCount() {
  const el = document.getElementById("footerVisits");
  if (!el) return;
  if (visitCount === null) {
    el.classList.add("hidden");
    el.textContent = "";
    return;
  }
  const locale = language === "ru" ? "ru-RU" : "en-US";
  el.textContent = t("Visits: {n}", { n: visitCount.toLocaleString(locale) });
  el.classList.remove("hidden");
}

async function initVisitCounter() {
  let counted = false;
  try { counted = sessionStorage.getItem("ppt_visit_counted") === "1"; } catch {}
  try {
    const res = await fetch(`${VISITS_API}/${counted ? "get" : "hit"}/${VISITS_NAMESPACE}/${VISITS_KEY}`, {
      method: "GET",
      cache: "no-store",
      referrerPolicy: "no-referrer"
    });
    if (!res.ok) return;
    const data = await res.json();
    const value = Number(data && data.value);
    if (!Number.isFinite(value)) return;
    visitCount = value;
    if (!counted) {
      try { sessionStorage.setItem("ppt_visit_counted", "1"); } catch {}
    }
    renderVisitCount();
  } catch {}
}
