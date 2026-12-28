/* ----------------------------------------------------------
   Outfit & Interior Planner + Board Comparison
   (clothing & furniture categories)
---------------------------------------------------------- */

let plannerOpenByCat = { clothing: false, furniture: false };
let plannerActiveBoardByCat = { clothing: "", furniture: "" };
let plannerCompareByCat = { clothing: false, furniture: false };
let plannerCompareAByCat = { clothing: "", furniture: "" };
let plannerCompareBByCat = { clothing: "", furniture: "" };
let plannerSearchByCat = { clothing: "", furniture: "" };

function getBoardsForKind(kind) {
  if (!Array.isArray(state.boards)) state.boards = [];
  return state.boards.filter(b => b.kind === kind);
}

function findPlannerItem(kind, key) {
  const sets = getOmnidexSets(kind);
  if (!sets) return null;
  for (const s of sets) {
    const it = s.items.find(x => x[0] === key);
    if (it) return { key: it[0], ru: it[1] || "", en: it[2] || it[1] || "", img: it[3] || "", setId: s.id };
  }
  return null;
}

function createPlannerBoard(kind, name) {
  const clean = String(name || "").trim().slice(0, 40);
  if (!clean) return null;
  if (!Array.isArray(state.boards)) state.boards = [];
  if (state.boards.length >= 30) return null;
  const id = "bd-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 5);
  const board = { id, kind, name: clean, items: [] };
  state.boards.push(board);
  plannerActiveBoardByCat[kind] = id;
  save();
  return board;
}

function toggleItemInBoard(boardId, key) {
  const b = (state.boards || []).find(x => x.id === boardId);
  if (!b) return false;
  const idx = b.items.indexOf(key);
  let added = false;
  if (idx >= 0) {
    b.items.splice(idx, 1);
  } else if (b.items.length < 40) {
    b.items.push(key);
    added = true;
  }
  save();
  return added;
}

function renderPlannerToggleBtnHtml(catId) {
  if (catId !== "clothing" && catId !== "furniture") return "";
  const count = getBoardsForKind(catId).length;
  const isOpen = !!plannerOpenByCat[catId];
  const label = catId === "clothing" ? t("Outfit planner") : t("Interior planner");
  return `
    <button type="button" class="btn planner-toggle-btn${isOpen ? " active" : ""}" id="plannerToggleBtn" aria-expanded="${isOpen ? "true" : "false"}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="8" height="7" rx="1.5"/><rect x="13" y="13" width="8" height="7" rx="1.5"/></svg>
      <span>${esc(label)}</span>
      ${count ? `<span class="tab-count num">${count}</span>` : ""}
    </button>
  `;
}

function renderPlannerBoardItemsHtml(catId, board, highlightSet, tagText) {
  const isEn = language === "en";
  if (!board.items.length) {
    return `<div class="hw-empty">${esc(t("No items in this board yet. Search above or add from any item card."))}</div>`;
  }
  return `
    <div class="pl-grid">
      ${board.items.map(k => {
        const it = findPlannerItem(catId, k);
        if (!it) return "";
        const owned = !!state.owned[`col-${k}`];
        const isShared = highlightSet ? highlightSet.has(k) : false;
        const name = isEn ? it.en : it.ru;
        return `
          <div class="pl-item${owned ? " is-owned" : ""}${highlightSet ? (isShared ? " is-shared" : " is-unique") : ""}">
            <button type="button" class="pl-item-main" data-pl-open="${esc(k)}">
              <img src="${esc(resolveImg(it.img))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">
              <span class="pl-item-info">
                <span class="pl-item-name">${esc(name)}</span>
                ${tagText ? `<span class="pl-item-tag">${esc(isShared ? t("Shared") : tagText)}</span>` : ""}
              </span>
            </button>
            <label class="pl-chk" title="${esc(t("Mark as collected"))}">
              <input type="checkbox" data-pl-owned="${esc(k)}" ${owned ? "checked" : ""}>
            </label>
            <button type="button" class="pl-rm" data-pl-rm-board="${esc(board.id)}" data-pl-rm-key="${esc(k)}" title="${esc(t("Remove"))}" aria-label="${esc(t("Remove"))}">×</button>
          </div>
        `;
      }).join("")}
    </div>
  `;
}

function renderPlannerSearchHitsHtml(catId, board) {
  const q = (plannerSearchByCat[catId] || "").trim().toLowerCase();
  if (!q) return "";
  const sets = getOmnidexSets(catId);
  if (!sets) return "";
  const isEn = language === "en";
  const all = getAllUniqueItems(sets);
  const inBoard = new Set(board.items);
  const hits = [];
  for (const it of all) {
    const ru = (it[1] || "").toLowerCase();
    const en = (it[2] || "").toLowerCase();
    if (ru.includes(q) || en.includes(q)) {
      hits.push(it);
      if (hits.length >= 10) break;
    }
  }
  if (!hits.length) return `<div class="pl-search-empty">${esc(t("No matching items"))}</div>`;
  return `
    <div class="pl-search-hits">
      ${hits.map(it => {
        const k = it[0];
        const added = inBoard.has(k);
        return `
          <button type="button" class="pl-hit-btn${added ? " is-added" : ""}" data-pl-add-key="${esc(k)}">
            <img src="${esc(resolveImg(it[3] || ""))}" alt="" loading="lazy" onerror="this.remove()">
            <span>${esc(isEn ? (it[2] || it[1]) : (it[1] || it[2]))}</span>
            <b>${added ? "✓" : "+"}</b>
          </button>
        `;
      }).join("")}
    </div>
  `;
}

function renderPlannerPanelHtml(catId) {
  if ((catId !== "clothing" && catId !== "furniture") || !plannerOpenByCat[catId]) return "";
  const boards = getBoardsForKind(catId);
  let activeId = plannerActiveBoardByCat[catId];
  if (!boards.some(b => b.id === activeId)) {
    activeId = boards[0]?.id || "";
    plannerActiveBoardByCat[catId] = activeId;
  }
  const activeBoard = boards.find(b => b.id === activeId) || null;
  const canCompare = boards.length >= 2;
  const isCompare = canCompare && !!plannerCompareByCat[catId];
  if (canCompare) {
    if (!boards.some(b => b.id === plannerCompareAByCat[catId])) plannerCompareAByCat[catId] = boards[0].id;
    if (!boards.some(b => b.id === plannerCompareBByCat[catId]) || plannerCompareBByCat[catId] === plannerCompareAByCat[catId]) {
      plannerCompareBByCat[catId] = (boards.find(b => b.id !== plannerCompareAByCat[catId]) || boards[1]).id;
    }
  }
  const placeholder = catId === "clothing" ? t("New outfit name…") : t("New interior name…");
  const title = catId === "clothing" ? t("Outfit planner") : t("Interior planner");

  let bodyHtml = "";
  if (!activeBoard) {
    bodyHtml = `<div class="hw-empty">${esc(t("Create your first board above to plan and compare collections."))}</div>`;
  } else if (isCompare) {
    const bA = boards.find(b => b.id === plannerCompareAByCat[catId]) || boards[0];
    const bB = boards.find(b => b.id === plannerCompareBByCat[catId]) || boards[1];
    const setA = new Set(bA.items);
    const setB = new Set(bB.items);
    const shared = new Set(bA.items.filter(x => setB.has(x)));
    const doneA = bA.items.filter(k => !!state.owned[`col-${k}`]).length;
    const doneB = bB.items.filter(k => !!state.owned[`col-${k}`]).length;
    const pctA = bA.items.length ? Math.round((doneA / bA.items.length) * 100) : 0;
    const pctB = bB.items.length ? Math.round((doneB / bB.items.length) * 100) : 0;
    bodyHtml = `
      <div class="pl-compare-bar">
        <select class="select" id="plCmpSelA" aria-label="Board A">
          ${boards.map(b => `<option value="${esc(b.id)}" ${b.id === bA.id ? "selected" : ""}>${esc(b.name)} (${b.items.length})</option>`).join("")}
        </select>
        <span class="pl-vs">VS</span>
        <select class="select" id="plCmpSelB" aria-label="Board B">
          ${boards.map(b => `<option value="${esc(b.id)}" ${b.id === bB.id ? "selected" : ""}>${esc(b.name)} (${b.items.length})</option>`).join("")}
        </select>
        <span class="hw-pill num">${esc(t("Shared"))}: ${shared.size}</span>
      </div>
      <div class="pl-compare-cols">
        <div class="pl-cmp-col">
          <div class="pl-cmp-head"><b>${esc(bA.name)}</b><span class="num">${doneA}/${bA.items.length} (${pctA}%)</span></div>
          ${renderPlannerBoardItemsHtml(catId, bA, shared, t("Only A"))}
        </div>
        <div class="pl-cmp-col">
          <div class="pl-cmp-head"><b>${esc(bB.name)}</b><span class="num">${doneB}/${bB.items.length} (${pctB}%)</span></div>
          ${renderPlannerBoardItemsHtml(catId, bB, shared, t("Only B"))}
        </div>
      </div>
    `;
  } else {
    const done = activeBoard.items.filter(k => !!state.owned[`col-${k}`]).length;
    const total = activeBoard.items.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    bodyHtml = `
      <div class="pl-board-head">
        <div class="pl-board-stats">
          <b>${esc(activeBoard.name)}</b>
          <span class="hw-pill num">${done} / ${total} (${pct}%)</span>
          <div class="hw-prog-bar pl-prog"><i style="transform:scaleX(${total ? done / total : 0})"></i></div>
        </div>
        <div class="pl-board-actions">
          <button type="button" class="btn btn-sm" id="plRenameBtn">${esc(t("Rename"))}</button>
          <button type="button" class="btn btn-sm" id="plDeleteBtn">${esc(t("Delete"))}</button>
        </div>
      </div>
      <div class="pl-add-item-box">
        <input type="search" class="input" id="plSearchInput" value="${esc(plannerSearchByCat[catId] || "")}" placeholder="${esc(t("Search item to add…"))}">
        <div id="plSearchHitsHost">${renderPlannerSearchHitsHtml(catId, activeBoard)}</div>
      </div>
      ${renderPlannerBoardItemsHtml(catId, activeBoard, null, "")}
    `;
  }

  return `
    <div class="card planner-panel" id="plannerPanel">
      <div class="pl-top">
        <div class="pl-title">${esc(title)}</div>
        <div class="pl-top-actions">
          ${canCompare ? `<button type="button" class="btn btn-sm${isCompare ? " btn-primary" : ""}" id="plCompareToggle">${esc(isCompare ? t("Exit compare") : t("Compare boards"))}</button>` : ""}
          <button type="button" class="btn btn-sm pl-collapse-btn" id="plCollapseBtn" title="${esc(t("Collapse"))}" aria-label="${esc(t("Collapse"))}">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>
            <span>${esc(t("Collapse"))}</span>
          </button>
        </div>
      </div>
      <div class="pl-boards-bar">
        ${boards.map(b => `<button type="button" class="pl-pill${!isCompare && b.id === activeId ? " active" : ""}" data-pl-board="${esc(b.id)}">${esc(b.name)} <span class="num">${b.items.length}</span></button>`).join("")}
        <form class="pl-create-form" id="plCreateForm">
          <input type="text" class="input" id="plNewNameInp" maxlength="40" placeholder="${esc(placeholder)}">
          <button type="submit" class="btn btn-sm btn-primary">+ ${esc(t("Create"))}</button>
        </form>
      </div>
      ${bodyHtml}
    </div>
  `;
}

function rerenderPlannerHost(catId) {
  const host = document.getElementById("plannerPanelHost");
  if (host) {
    host.innerHTML = renderPlannerPanelHtml(catId);
    bindPlannerEvents(catId);
  }
  const toggleBtn = document.getElementById("plannerToggleBtn");
  if (toggleBtn) {
    const tmp = document.createElement("div");
    tmp.innerHTML = renderPlannerToggleBtnHtml(catId).trim();
    const next = tmp.firstElementChild;
    if (next) {
      toggleBtn.replaceWith(next);
      next.onclick = () => {
        plannerOpenByCat[catId] = !plannerOpenByCat[catId];
        rerenderPlannerHost(catId);
      };
    }
  }
}

function bindPlannerEvents(catId) {
  if (catId !== "clothing" && catId !== "furniture") return;
  const toggleBtn = document.getElementById("plannerToggleBtn");
  if (toggleBtn) {
    toggleBtn.onclick = () => {
      plannerOpenByCat[catId] = !plannerOpenByCat[catId];
      rerenderPlannerHost(catId);
    };
  }
  const panel = document.getElementById("plannerPanel");
  if (!panel) return;

  const createForm = document.getElementById("plCreateForm");
  if (createForm) {
    createForm.onsubmit = e => {
      e.preventDefault();
      const inp = document.getElementById("plNewNameInp");
      const name = (inp?.value || "").trim();
      if (!name) return;
      createPlannerBoard(catId, name);
      plannerCompareByCat[catId] = false;
      rerenderPlannerHost(catId);
    };
  }
  panel.querySelectorAll("[data-pl-board]").forEach(btn => {
    btn.onclick = () => {
      plannerActiveBoardByCat[catId] = btn.dataset.plBoard;
      plannerCompareByCat[catId] = false;
      rerenderPlannerHost(catId);
    };
  });
  const cmpToggle = document.getElementById("plCompareToggle");
  if (cmpToggle) {
    cmpToggle.onclick = () => {
      plannerCompareByCat[catId] = !plannerCompareByCat[catId];
      rerenderPlannerHost(catId);
    };
  }
  const collapseBtn = document.getElementById("plCollapseBtn");
  if (collapseBtn) {
    collapseBtn.onclick = () => {
      plannerOpenByCat[catId] = false;
      rerenderPlannerHost(catId);
    };
  }
  const cmpA = document.getElementById("plCmpSelA");
  if (cmpA) {
    cmpA.onchange = e => {
      plannerCompareAByCat[catId] = e.target.value;
      rerenderPlannerHost(catId);
    };
  }
  const cmpB = document.getElementById("plCmpSelB");
  if (cmpB) {
    cmpB.onchange = e => {
      plannerCompareBByCat[catId] = e.target.value;
      rerenderPlannerHost(catId);
    };
  }
  const renameBtn = document.getElementById("plRenameBtn");
  if (renameBtn) {
    renameBtn.onclick = () => {
      const b = (state.boards || []).find(x => x.id === plannerActiveBoardByCat[catId]);
      if (!b) return;
      const next = prompt(t("Rename board"), b.name);
      if (next && next.trim()) {
        b.name = next.trim().slice(0, 40);
        save();
        rerenderPlannerHost(catId);
      }
    };
  }
  const delBtn = document.getElementById("plDeleteBtn");
  if (delBtn) {
    delBtn.onclick = () => {
      const id = plannerActiveBoardByCat[catId];
      const b = (state.boards || []).find(x => x.id === id);
      if (!b) return;
      if (!confirm(t("Delete board \"{name}\"?", { name: b.name }))) return;
      state.boards = state.boards.filter(x => x.id !== id);
      plannerActiveBoardByCat[catId] = "";
      save();
      rerenderPlannerHost(catId);
    };
  }
  const searchInp = document.getElementById("plSearchInput");
  if (searchInp) {
    searchInp.oninput = e => {
      plannerSearchByCat[catId] = e.target.value;
      const b = (state.boards || []).find(x => x.id === plannerActiveBoardByCat[catId]);
      const hitsHost = document.getElementById("plSearchHitsHost");
      if (b && hitsHost) {
        hitsHost.innerHTML = renderPlannerSearchHitsHtml(catId, b);
        bindPlannerSearchHits(catId, b.id);
      }
    };
    const b = (state.boards || []).find(x => x.id === plannerActiveBoardByCat[catId]);
    if (b) bindPlannerSearchHits(catId, b.id);
  }
  panel.querySelectorAll("[data-pl-open]").forEach(btn => {
    btn.onclick = () => openItemModal(catId, "", btn.dataset.plOpen);
  });
  panel.querySelectorAll("[data-pl-owned]").forEach(inp => {
    inp.onchange = () => {
      const k = inp.dataset.plOwned;
      if (inp.checked) state.owned[`col-${k}`] = true;
      else delete state.owned[`col-${k}`];
      if (typeof syncPlantOwnedToFlowers === "function") syncPlantOwnedToFlowers(k, inp.checked);
      save();
      rerenderPlannerHost(catId);
      const sets = getOmnidexSets(catId);
      if (sets) {
        document.querySelectorAll(`[data-col-item="${k}"]`).forEach(el => {
          el.classList.toggle("done", inp.checked);
          const ci = el.querySelector("input");
          if (ci) ci.checked = inp.checked;
        });
        updateOmnidexKpis(sets);
      }
    };
  });
  panel.querySelectorAll("[data-pl-rm-board]").forEach(btn => {
    btn.onclick = () => {
      toggleItemInBoard(btn.dataset.plRmBoard, btn.dataset.plRmKey);
      rerenderPlannerHost(catId);
    };
  });
}

function bindPlannerSearchHits(catId, boardId) {
  const hitsHost = document.getElementById("plSearchHitsHost");
  if (!hitsHost) return;
  hitsHost.querySelectorAll("[data-pl-add-key]").forEach(btn => {
    btn.onclick = () => {
      toggleItemInBoard(boardId, btn.dataset.plAddKey);
      rerenderPlannerHost(catId);
    };
  });
}

function renderItemModalBoardAction(catId, key) {
  if (catId !== "clothing" && catId !== "furniture") return "";
  const boards = getBoardsForKind(catId);
  const label = catId === "clothing" ? t("Add to outfit board") : t("Add to interior board");
  if (!boards.length) {
    return `
      <div class="modal-board-bar">
        <button type="button" class="btn btn-sm" id="modalQuickCreateBoard">+ ${esc(catId === "clothing" ? t("Save to new outfit board") : t("Save to new interior board"))}</button>
      </div>
    `;
  }
  return `
    <div class="modal-board-bar">
      <span class="modal-board-lbl">${esc(label)}:</span>
      <div class="modal-board-chips">
        ${boards.map(b => {
          const inIt = b.items.includes(key);
          return `<button type="button" class="modal-board-chip${inIt ? " is-on" : ""}" data-modal-board-id="${esc(b.id)}">${inIt ? "✓ " : "+ "}${esc(b.name)}</button>`;
        }).join("")}
      </div>
    </div>
  `;
}

function bindItemModalBoardAction(catId, key) {
  if (catId !== "clothing" && catId !== "furniture") return;
  const quickBtn = document.getElementById("modalQuickCreateBoard");
  if (quickBtn) {
    quickBtn.onclick = () => {
      const defName = catId === "clothing" ? t("My outfit") : t("My interior");
      const b = createPlannerBoard(catId, defName);
      if (b) {
        toggleItemInBoard(b.id, key);
        quickBtn.textContent = `✓ ${b.name}`;
        quickBtn.classList.add("btn-primary");
        if (active === catId) rerenderPlannerHost(catId);
      }
    };
  }
  document.querySelectorAll("[data-modal-board-id]").forEach(btn => {
    btn.onclick = () => {
      const bId = btn.dataset.modalBoardId;
      const added = toggleItemInBoard(bId, key);
      const b = (state.boards || []).find(x => x.id === bId);
      if (b) {
        btn.classList.toggle("is-on", added);
        btn.textContent = `${added ? "✓ " : "+ "}${b.name}`;
      }
      if (active === catId) rerenderPlannerHost(catId);
    };
  });
}
