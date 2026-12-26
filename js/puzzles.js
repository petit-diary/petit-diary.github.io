// Mr. Puzzles Easter Egg
const puzzlesModal = document.getElementById("puzzlesModal");
let puzzlesQuoteIdx = 0;
let puzzlesStarRating = 0;

function renderPuzzlesStars() {
  document.querySelectorAll("#puzzlesStars .puzzles-star").forEach(btn => {
    btn.classList.toggle("lit", Number(btn.dataset.star) <= puzzlesStarRating);
  });
  const msgEl = document.getElementById("puzzlesRateMsg");
  if (msgEl) {
    if (puzzlesStarRating === 5) msgEl.textContent = t("FIVE STARS! Ratings are off the charts!");
    else if (puzzlesStarRating > 0) msgEl.textContent = `${puzzlesStarRating}/5 · ${t("Rate the broadcast (go on, all 5!)")}`;
    else msgEl.textContent = t("Rate the broadcast (go on, all 5!)");
  }
}

function renderPuzzlesModal() {
  const quotes = PUZZLES_QUOTES[language === "en" ? "en" : "ru"];
  document.getElementById("puzzlesBadge").textContent = t("SIGNAL HIJACKED · CALLING ALL VILLAINS");
  document.getElementById("puzzlesTitle").textContent = t("Mr. Puzzles");
  document.getElementById("puzzlesQuote").textContent = quotes[puzzlesQuoteIdx % quotes.length];
  document.getElementById("puzzlesEquipBtn").textContent = (state.profile?.avatar === "preset:puzzles") ? t("Equipped ★") : t("Set as avatar");
  document.getElementById("puzzlesNextQuoteBtn").textContent = t("Next line");
  document.getElementById("puzzlesCloseFooterBtn").textContent = t("Turn off TV");
  renderPuzzlesStars();
}

function openPuzzlesModal() {
  const pImg = document.getElementById("puzzlesPortrait");
  if (pImg && !pImg.getAttribute("src") && pImg.dataset.src) pImg.src = pImg.dataset.src;
  puzzlesQuoteIdx = Math.floor(Math.random() * PUZZLES_QUOTES.ru.length);
  puzzlesStarRating = 0;
  renderPuzzlesModal();
  puzzlesModal.classList.remove("hidden");
}

document.getElementById("closePuzzlesBtn").onclick = () => puzzlesModal.classList.add("hidden");
document.getElementById("puzzlesCloseFooterBtn").onclick = () => puzzlesModal.classList.add("hidden");
puzzlesModal.addEventListener("click", e => { if (e.target === puzzlesModal) puzzlesModal.classList.add("hidden"); });

document.getElementById("puzzlesNextQuoteBtn").onclick = () => {
  puzzlesQuoteIdx = (puzzlesQuoteIdx + 1) % PUZZLES_QUOTES.ru.length;
  renderPuzzlesModal();
};
document.getElementById("puzzlesPortrait").onclick = () => {
  puzzlesQuoteIdx = (puzzlesQuoteIdx + 1) % PUZZLES_QUOTES.ru.length;
  renderPuzzlesModal();
};
document.getElementById("puzzlesEquipBtn").onclick = () => {
  state.profile = { ...state.profile, avatar: "preset:puzzles" };
  save();
  updateProfileUI();
  renderPuzzlesModal();
};
document.querySelectorAll("#puzzlesStars .puzzles-star").forEach(btn => {
  btn.onclick = () => {
    puzzlesStarRating = Number(btn.dataset.star);
    renderPuzzlesStars();
  };
});

document.getElementById("puzzlesSecretBtn").onclick = openPuzzlesModal;
