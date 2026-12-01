"use strict";
// DESIGN: Tasarımcıya ait tüm değiştirilebilir görsel ve davranışsal ayarlar.
const DESIGN = {
  gridSize: 5,                          // Haritanın satır ve sütun sayısı (5x5).
  restrictedCells: [3, 8, 12, 17, 21], // Soldan sağa, yukarıdan aşağıya 0'dan başlayan sabit hücreler.
  initialCondition: "restricted",       // Açılış koşulu: "free" veya "restricted".
  initialSelection: null,               // Başlangıçta yapı seçili değil.
  buildingTypes: {
    house: { icon: "⌂", label: "House" },
    park: { icon: "♣", label: "Park" },
    road: { icon: "═", label: "Road" }
  },
  colors: {
    background: "#f7f8f4",
    available: "#edf6eb",
    restricted: "#edf0ee",
    occupied: "#dcece2",
    accent: "#82b08e"
  },
  cellSizePx: 66,                      // Geniş ekranda hücrenin üst boyut sınırı.
  transitionMs: 130,                   // Hover ve durum geçişleri; oyun zamanlayıcısı değil.
  rejectOccupied: true,                // Dolu kareye ikinci yapı eklenmez.
  allowMultipleUndo: true,             // Her Undo bir başarılı yerleştirmeyi geri alır.
  resetKeepsCondition: true,           // Reset aktif koşulu değiştirmez.
  cancelByReselect: true               // Seçili yapı yeniden tıklanarak iptal edilir.
};
// STATE: Arayüzden bağımsız, değişebilen şehir verileri.
const state = {
  condition: DESIGN.initialCondition,
  selection: DESIGN.initialSelection,
  cells: Array(DESIGN.gridSize * DESIGN.gridSize).fill(null),
  history: []
};
const elements = {
  grid: document.getElementById("city-grid"),
  description: document.getElementById("condition-description"),
  feedback: document.getElementById("feedback-text"),
  feedbackSymbol: document.getElementById("feedback-symbol"),
  feedbackBox: document.querySelector(".feedback"),
  undo: document.getElementById("undo"),
  reset: document.getElementById("reset"),
  buildings: Array.from(document.querySelectorAll("[data-building]")),
  conditions: Array.from(document.querySelectorAll('input[name="condition"]'))
};
// INPUT: Fare, dokunma ve klavye aynı standart HTML düğmelerini kullanır.
function bindInput() {
  elements.buildings.forEach(button => {
    button.addEventListener("click", () => {
      const type = button.dataset.building;
      state.selection = DESIGN.cancelByReselect && state.selection === type ? null : type;
      renderSelection();
      announce(state.selection ? `${DESIGN.buildingTypes[type].label} selected. Choose an empty cell.` : "Building selection cancelled.");
    });
  });
  elements.conditions.forEach(radio => radio.addEventListener("change", () => {
    if (!radio.checked || state.condition === radio.value) return;
    state.condition = radio.value;
    clearCity();
    render();
    announce("New condition selected. The city has been cleared.");
  }));
  elements.undo.addEventListener("click", undoPlacement);
  elements.reset.addEventListener("click", () => {
    clearCity();
    render();
    announce("City reset. You can start again.");
  });
}
// RULE: Görsel koddan ayrı tutulmuş yerleştirme ve geri alma kuralları.
function isRestricted(index) {
  return state.condition === "restricted" && DESIGN.restrictedCells.includes(index);
}
function attemptPlacement(index) {
  if (!state.selection) return { ok: false, message: "Select a building first." };
  if (isRestricted(index)) return { ok: false, message: "This cell is restricted. Choose another cell." };
  if (DESIGN.rejectOccupied && state.cells[index] !== null) return { ok: false, message: "This cell is already occupied." };
  state.history.push([...state.cells]);
  state.cells[index] = state.selection;
  return { ok: true, message: `${DESIGN.buildingTypes[state.selection].label} placed successfully.` };
}
function undoPlacement() {
  if (!state.history.length) return;
  state.cells = state.history.pop();
  render();
  announce("Last placement undone.");
}
function clearCity() {
  state.cells = Array(DESIGN.gridSize * DESIGN.gridSize).fill(null);
  state.history = [];
  // Kullanıcının yapı seçimi korunur; yalnızca şehir ve işlem geçmişi sıfırlanır.
}
// OUTPUT: Sistemin durumunu görsel ve metinsel olarak sunar.
function announce(message, kind = "info") {
  elements.feedback.textContent = message;
  elements.feedbackBox.dataset.kind = kind;
  elements.feedbackSymbol.textContent = kind === "success" ? "✓" : kind === "error" ? "!" : "ⓘ";
}
function renderSelection() {
  elements.buildings.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.building === state.selection)));
}
function renderGrid() {
  elements.grid.replaceChildren();
  state.cells.forEach((type, index) => {
    const row = Math.floor(index / DESIGN.gridSize) + 1;
    const column = (index % DESIGN.gridSize) + 1;
    const blocked = isRestricted(index);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `cell${blocked ? " blocked" : ""}${type ? " occupied" : ""}`;
    const status = blocked ? "restricted" : type ? DESIGN.buildingTypes[type].label : "empty";
    button.setAttribute("aria-label", `Row ${row}, column ${column}: ${status}`);
    const symbol = document.createElement("span");
    symbol.className = "cell-icon";
    symbol.setAttribute("aria-hidden", "true");
    symbol.textContent = blocked ? "×" : type ? DESIGN.buildingTypes[type].icon : "";
    const name = document.createElement("span");
    name.className = "cell-name";
    name.setAttribute("aria-hidden", "true");
    name.textContent = blocked ? "BLOCKED" : type ? DESIGN.buildingTypes[type].label.toUpperCase() : "";
    button.append(symbol, name);
    button.addEventListener("click", () => {
      const result = attemptPlacement(index);
      if (result.ok) {
        // Odak yeni oluşturulan aynı hücreye geri taşınır.
        renderGrid();
        elements.grid.children[index].focus();
        elements.undo.disabled = state.history.length === 0;
      }
      announce(result.message, result.ok ? "success" : "error");
    });
    elements.grid.append(button);
  });
}
function render() {
  document.documentElement.style.setProperty("--design-background", DESIGN.colors.background);
  document.documentElement.style.setProperty("--design-available", DESIGN.colors.available);
  document.documentElement.style.setProperty("--design-restricted", DESIGN.colors.restricted);
  document.documentElement.style.setProperty("--design-occupied", DESIGN.colors.occupied);
  document.documentElement.style.setProperty("--design-accent", DESIGN.colors.accent);
  document.documentElement.style.setProperty("--design-cell-size", `${DESIGN.cellSizePx}px`);
  document.documentElement.style.setProperty("--design-transition", `${DESIGN.transitionMs}ms`);
  elements.grid.style.setProperty("--cell-size", "var(--design-cell-size)");
  elements.description.textContent = state.condition === "free" ? "All 25 cells are available." : "Five fixed cells are restricted. Twenty cells are available.";
  elements.conditions.forEach(radio => { radio.checked = radio.value === state.condition; });
  elements.undo.disabled = state.history.length === 0;
  renderSelection();
  renderGrid();
}
// İlk ekranı çiz ve kullanıcı girişlerini bağla.
bindInput();
render();
