"use strict";
/* =====================================================================
   SITE.JS — pages, menu and the "day" that moves as you explore.
   Works on its own: if the 3D room cannot load, everything here still runs.
   ===================================================================== */

// CONFIG: every rule and number of the site lives here.
window.CONFIG = {
  // TEMPORALITY — the stages of the day.
  // minVisits = how many corners must be explored before this stage starts.
  STAGES: [
    { name: "Morning",     minVisits: 0, accent: "#b84d78", sky: "#cfe8f7", sea: "#9ccfe8", sun: "#ffe1ec", ambient: "#fff1f6", sunPower: 2.2, sunPos: [-6, 6, -12],  lampOn: false },
    { name: "Noon",        minVisits: 1, accent: "#8a6a00", sky: "#a9d8f5", sea: "#5fb4dc", sun: "#fff7d6", ambient: "#ffffff", sunPower: 2.8, sunPos: [0, 11, -9],   lampOn: false },
    { name: "Golden hour", minVisits: 2, accent: "#b3541a", sky: "#ffd7a1", sea: "#e9a26b", sun: "#ffb347", ambient: "#ffe6c7", sunPower: 2.4, sunPos: [4, 2.8, -12], lampOn: false },
    { name: "Sunset",      minVisits: 3, accent: "#6b4bb0", sky: "#b88ad6", sea: "#7a5bb5", sun: "#ff7a59", ambient: "#e6c9f2", sunPower: 1.6, sunPos: [5, 1.4, -12], lampOn: true  }
  ],
  LIGHT_CHANGE_SECONDS: 2.5,   // how long the light takes to move to a new stage
  CAMERA_GLIDE_SECONDS: 1.4,   // how long the camera takes to reach a corner
  VEIL_MS: 450,                // length of the soft pink-purple page transition
  LOOK_RANGE_X: 2.6,           // how far the visitor can look left / right
  LOOK_RANGE_Y: 0.9,           // how far the visitor can look up / down
  REMEMBER_VISIT: true         // keep the explored corners when the visitor comes back
};

(function () {
  const CONFIG = window.CONFIG;
  const CORNERS = ["about", "projects", "gallery", "contact"];
  const STORAGE_KEY = "aybuke-studio-visited";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // STATE
  let visited = [];
  if (CONFIG.REMEMBER_VISIT) {
    try { visited = (JSON.parse(localStorage.getItem(STORAGE_KEY)) || []).filter(id => CORNERS.includes(id)); } catch (e) { visited = []; }
  }
  let current = "home";
  let viaRoom = false;

  const root = document.documentElement;
  const pages = Array.from(document.querySelectorAll(".page"));
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
  const status = document.getElementById("day-status");
  const veil = document.getElementById("veil");

  // RULE: the stage of the day depends on how many corners were explored.
  function stageIndex() {
    let index = 0;
    CONFIG.STAGES.forEach((stage, i) => { if (visited.length >= stage.minVisits) index = i; });
    return index;
  }

  function save() {
    if (!CONFIG.REMEMBER_VISIT) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(visited)); } catch (e) { /* storage unavailable */ }
  }

  // OUTPUT: show the stage everywhere (room, pages, menu, status line).
  function applyStage() {
    const index = stageIndex();
    const stage = CONFIG.STAGES[index];
    root.dataset.stage = String(index);
    root.style.setProperty("--accent", stage.accent);
    if (status) status.textContent = `${stage.name} in the studio · ${visited.length} of ${CORNERS.length} corners explored`;
    navLinks.forEach(link => {
      const seen = visited.includes(link.dataset.nav);
      link.classList.toggle("seen", seen);
      let mark = link.querySelector(".seen-mark");
      if (seen && !mark) {
        mark = document.createElement("span");
        mark.className = "seen-mark";
        mark.innerHTML = ' ✓<span class="sr-only"> (explored)</span>';
        link.append(mark);
      } else if (!seen && mark) {
        mark.remove();
      }
    });
    document.querySelectorAll("[data-room]").forEach(link => link.classList.toggle("seen", visited.includes(link.dataset.room)));
    document.dispatchEvent(new CustomEvent("studio:stage", { detail: { index, visited: visited.slice() } }));
  }

  function swapTo(id) {
    current = id;
    pages.forEach(page => page.classList.toggle("active", page.id === id));
    navLinks.forEach(link => {
      if (link.dataset.nav === id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
    if (id !== "home") {
      const heading = document.querySelector(`#${id} h2`);
      if (heading) heading.focus({ preventScroll: true });
    }
    document.dispatchEvent(new CustomEvent("studio:view", { detail: { id } }));
  }

  function withVeil(action, delay) {
    if (reduceMotion) { action(); return; }
    window.setTimeout(() => {
      veil.classList.add("on");
      window.setTimeout(() => { action(); veil.classList.remove("on"); }, CONFIG.VEIL_MS);
    }, delay);
  }

  // RULE: opening a section, from the room or from the menu, counts as exploring it.
  function open(id, fromRoom) {
    if (id !== "home" && !CORNERS.includes(id)) id = "home";
    if (id === current) return;
    if (id !== "home" && !visited.includes(id)) { visited.push(id); save(); }
    const roomReady = root.classList.contains("room-on");
    if (id !== "home" && fromRoom && roomReady && !reduceMotion && current === "home") {
      // From the room: the camera glides to the object first, then the page opens.
      document.dispatchEvent(new CustomEvent("studio:focus", { detail: { id } }));
      withVeil(() => { swapTo(id); applyStage(); }, CONFIG.CAMERA_GLIDE_SECONDS * 1000 - CONFIG.VEIL_MS);
    } else {
      // From the menu: same soft transition, no camera movement.
      withVeil(() => { swapTo(id); applyStage(); }, 0);
    }
  }

  // INPUT: links change the address (#about); the address decides the page.
  function fromHash() {
    const id = (location.hash || "#home").slice(1);
    open(id, viaRoom);
    viaRoom = false;
  }
  document.querySelectorAll("[data-room]").forEach(link => link.addEventListener("click", () => { viaRoom = true; }));
  window.addEventListener("hashchange", fromHash);

  document.getElementById("reset-day").addEventListener("click", () => {
    visited = [];
    save();
    applyStage();
  });

  // The room calls this when an object is clicked.
  window.STUDIO = {
    open(id) { viaRoom = true; if (location.hash === "#" + id) fromHash(); else location.hash = id; },
    visited: () => visited.slice()
  };

  // Start: switch from "all sections stacked" (no-JS layout) to one page at a time.
  document.body.classList.add("paged");
  const first = (location.hash || "#home").slice(1);
  const startId = CORNERS.includes(first) ? first : "home";
  if (startId !== "home" && !visited.includes(startId)) { visited.push(startId); save(); }
  swapTo(startId);
  applyStage();
})();
