"use strict";
/* =====================================================================
   SITE.JS — menu, sections, sideways rails and the "day" that moves as
   you explore. The 3D room (assets/room.js) reads its rules from CONFIG.
   If the 3D room cannot load, everything in this file still works.
   ===================================================================== */

// CONFIG: every rule and number of the site lives here.
const CONFIG = {
  // TEMPORALITY — the stages of the day.
  // minVisits = how many corners must be explored before this stage starts.
  STAGES: [
    { name: "Morning",     minVisits: 0, accent: "#b84d78",
      skyTop: "#8fc4ee", skyHorizon: "#f7e1e8", seaDeep: "#3f8fc4", seaShallow: "#a9d8ee",
      sun: "#fff1e0", sunPower: 3.0, sunDir: [-0.55, 0.75, -0.6], ambient: "#fff6f2", ambientPower: 1.15, exposure: 1.05, lampOn: false },
    { name: "Afternoon",   minVisits: 1, accent: "#2c6c9c",
      skyTop: "#6fb3ea", skyHorizon: "#e2f1fa", seaDeep: "#2f84c0", seaShallow: "#8fcdea",
      sun: "#fffaf0", sunPower: 3.4, sunDir: [0.15, 0.85, -0.55], ambient: "#ffffff", ambientPower: 1.2, exposure: 1.05, lampOn: false },
    { name: "Golden hour", minVisits: 2, accent: "#b3541a",
      skyTop: "#8fa9e0", skyHorizon: "#ffc98a", seaDeep: "#4f7fb8", seaShallow: "#f2b678",
      sun: "#ffb057", sunPower: 3.2, sunDir: [0.3, 0.3, -0.9], ambient: "#ffe9cf", ambientPower: 1.0, exposure: 1.0, lampOn: false },
    { name: "Sunset",      minVisits: 3, accent: "#6b4bb0",
      skyTop: "#6f6bc4", skyHorizon: "#ff9a76", seaDeep: "#55509f", seaShallow: "#f0937a",
      sun: "#ff7d4d", sunPower: 2.6, sunDir: [0.26, 0.13, -1], ambient: "#f3cfe0", ambientPower: 0.85, exposure: 0.98, lampOn: true }
  ],
  LIGHT_CHANGE_SECONDS: 2.5,  // how long the light takes to move to a new stage

  // AGENCY — looking around and choosing an object.
  CAMERA_GLIDE_SECONDS: 1.6,  // how long the camera takes to reach the chosen object
  LOOK_RANGE_X: 2.4,          // how far the visitor can look left / right
  LOOK_RANGE_Y: 0.8,          // how far the visitor can look up / down
  VEIL_SECONDS: 0.45,         // length of the soft pink-purple transition

  // WALKING — moving through the room (W A S D / arrow keys, or the joystick on phones).
  WALK_SPEED: 2.0,            // metres per second
  WALK_TURN_SPEED: 1.9,       // how fast the left / right arrow keys turn
  WALK_EYE_HEIGHT: 1.62,      // the walker's eye height
  NOTE_DISTANCE: 2.6,         // how close you must walk to a hidden detail before its note appears

  COUNT_SCROLLING: false,     // true = reaching a section by scrolling also counts as exploring it
  REMEMBER_VISIT: false       // true = keep the explored corners when the visitor comes back
};
window.CONFIG = CONFIG;

(function () {
  const CORNERS = ["about", "projects", "gallery", "contact"];
  const STORAGE_KEY = "aybuke-studio-visited";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const root = document.documentElement;
  root.classList.add("js");
  const hero = document.getElementById("home");
  const veil = document.getElementById("veil");
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
  const spots = Array.from(document.querySelectorAll("[data-spot]"));
  const statusEls = Array.from(document.querySelectorAll("[data-day-status]"));

  // STATE
  let visited = [];
  if (CONFIG.REMEMBER_VISIT) {
    try { visited = (JSON.parse(localStorage.getItem(STORAGE_KEY)) || []).filter(id => CORNERS.includes(id)); } catch (e) { visited = []; }
  }
  let busy = false;

  function save() {
    if (!CONFIG.REMEMBER_VISIT) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(visited)); } catch (e) { /* storage unavailable */ }
  }

  // RULE: the stage of the day depends on how many corners were explored.
  function stageIndex() {
    let index = 0;
    CONFIG.STAGES.forEach((stage, i) => { if (visited.length >= stage.minVisits) index = i; });
    return index;
  }

  // OUTPUT: show the stage everywhere (room light, accent colour, header, menu, objects).
  function applyStage() {
    const index = stageIndex();
    const stage = CONFIG.STAGES[index];
    root.dataset.stage = String(index);
    root.style.setProperty("--accent", stage.accent);
    statusEls.forEach(el => { el.textContent = `${stage.name} · ${visited.length}/${CORNERS.length}`; });
    navLinks.forEach(link => {
      const seen = visited.includes(link.dataset.nav);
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
    spots.forEach(spot => spot.classList.toggle("seen", visited.includes(spot.dataset.spot)));
    document.dispatchEvent(new CustomEvent("studio:stage", { detail: { index } }));
  }

  // RULE: a corner counts once, however it was reached.
  function explore(id) {
    if (!CORNERS.includes(id) || visited.includes(id)) return;
    visited.push(id);
    save();
    applyStage();
  }

  function jumpTo(id) {
    const section = document.getElementById(id);
    section.scrollIntoView({ behavior: "instant", block: "start" });
    history.replaceState(null, "", "#" + id);
    const heading = section.querySelector("h2");
    if (heading) heading.focus({ preventScroll: true });
  }

  // INPUT 1 — objects in the room: the camera glides to the object, then the section opens.
  spots.forEach(spot => {
    spot.addEventListener("click", event => {
      event.preventDefault();
      if (busy) return;
      const id = spot.dataset.spot;
      explore(id);
      const room = window.ROOM;
      if (!room || reduceMotion) { jumpTo(id); return; }
      busy = true;
      const glide = CONFIG.CAMERA_GLIDE_SECONDS * 1000;
      const fade = CONFIG.VEIL_SECONDS * 1000;
      room.focus(id);
      window.setTimeout(() => veil.classList.add("on"), Math.max(0, glide - fade));
      window.setTimeout(() => {
        jumpTo(id);
        room.home(true);
        veil.classList.remove("on");
        busy = false;
      }, glide + 60);
    });
  });

  // INPUT 2 — the menu: goes straight to the section, no camera movement.
  navLinks.forEach(link => link.addEventListener("click", () => explore(link.dataset.nav)));

  // INPUT 3 — scrolling: reaching a section counts too, and the menu shows where you are.
  if ("IntersectionObserver" in window) {
    const here = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          if (link.dataset.nav === entry.target.id) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
        if (CONFIG.COUNT_SCROLLING && !busy) explore(entry.target.id);
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    [hero, ...CORNERS.map(id => document.getElementById(id))].forEach(section => here.observe(section));

    // elements rise softly into place when they come on screen
    const rise = new IntersectionObserver(entries => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add("in"); rise.unobserve(entry.target); } });
    }, { threshold: 0.15 });
    document.querySelectorAll("[data-reveal]").forEach(el => rise.observe(el));
  } else {
    document.querySelectorAll("[data-reveal]").forEach(el => el.classList.add("in"));
  }

  // The big statement lights up word by word as it is scrolled through.
  document.querySelectorAll("[data-words]").forEach(block => {
    const words = block.textContent.trim().split(/\s+/);
    block.setAttribute("aria-label", block.textContent.trim());
    block.innerHTML = words.map(word => `<span class="w" aria-hidden="true">${word}</span>`).join(" ");
    const spans = Array.from(block.querySelectorAll(".w"));
    function update() {
      const box = block.getBoundingClientRect();
      const view = window.innerHeight;
      const progress = reduceMotion ? 1 : Math.min(1, Math.max(0, (view * 0.85 - box.top) / (box.height + view * 0.3)));
      spans.forEach((span, i) => span.classList.toggle("on", i / spans.length < progress));
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  });

  // SIDEWAYS RAILS — projects and gallery: drag, arrow buttons, arrow keys or swipe.
  document.querySelectorAll("[data-rail]").forEach(rail => {
    const track = rail.querySelector(".rail-track");
    const items = Array.from(track.children);
    const count = rail.querySelector("[data-rail-count]");
    const prev = rail.querySelector("[data-rail-prev]");
    const next = rail.querySelector("[data-rail-next]");
    const two = n => String(n).padStart(2, "0");

    function current() {
      let best = 0, bestGap = Infinity;
      items.forEach((item, i) => {
        const gap = Math.abs(item.offsetLeft - items[0].offsetLeft - track.scrollLeft);
        if (gap < bestGap) { bestGap = gap; best = i; }
      });
      return best;
    }
    function go(index) {
      const i = Math.min(items.length - 1, Math.max(0, index));
      track.scrollTo({ left: items[i].offsetLeft - items[0].offsetLeft, behavior: reduceMotion ? "auto" : "smooth" });
    }
    function refresh() {
      const i = current();
      const atEnd = track.scrollLeft >= track.scrollWidth - track.clientWidth - 4;
      if (count) count.textContent = `${two(atEnd ? items.length : i + 1)} / ${two(items.length)}`;
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = atEnd;
    }
    if (prev) prev.addEventListener("click", () => go(current() - 1));
    if (next) next.addEventListener("click", () => go(current() + 1));
    track.addEventListener("scroll", refresh, { passive: true });
    window.addEventListener("resize", refresh);
    track.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") { event.preventDefault(); go(current() + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); go(current() - 1); }
    });

    // mouse drag (touch screens already swipe natively)
    let drag = null, moved = false;
    track.addEventListener("pointerdown", event => {
      if (event.pointerType !== "mouse" || event.button !== 0) return;
      drag = { x: event.clientX, left: track.scrollLeft };
      moved = false;
    });
    window.addEventListener("pointermove", event => {
      if (!drag) return;
      const dx = event.clientX - drag.x;
      if (Math.abs(dx) > 6) { moved = true; track.classList.add("dragging"); }
      if (moved) track.scrollLeft = drag.left - dx;
    });
    window.addEventListener("pointerup", () => {
      if (!drag) return;
      drag = null;
      track.classList.remove("dragging");
      if (moved) go(current());
    });
    track.addEventListener("click", event => { if (moved) { event.preventDefault(); moved = false; } }, true);
    track.addEventListener("dragstart", event => event.preventDefault());
    refresh();
  });

  // PROJECT CHOICE — clicking a project asks: open it, or see its code?
  const choice = document.getElementById("choice");
  if (choice && typeof choice.showModal === "function") {
    document.querySelectorAll("a[data-code]").forEach(link => {
      link.addEventListener("click", event => {
        if (event.defaultPrevented) return; // the card was being dragged
        event.preventDefault();
        document.getElementById("choice-title").textContent = link.querySelector("h4").textContent;
        document.getElementById("choice-text").textContent = link.querySelector(".slide-text p").textContent;
        document.getElementById("choice-live").href = link.href;
        document.getElementById("choice-code").href = link.dataset.code;
        choice.showModal();
      });
    });
    choice.addEventListener("click", event => { if (event.target === choice) choice.close(); });
  }

  // Cards lean towards the mouse (postcard in Contact, the three cards in About).
  if (!reduceMotion) {
    document.querySelectorAll("[data-tilt]").forEach(card => {
      card.addEventListener("pointermove", event => {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        const base = Number(card.dataset.tiltBase) || 0; // the card's resting lean
        const lean = Number(card.dataset.tiltStrength) || 14; // how far the card leans, in degrees
        card.style.transform = `perspective(900px) rotate(${base}deg) rotateY(${x * lean}deg) rotateX(${-y * lean}deg) translateZ(24px) scale(1.03)`;
        card.classList.add("lifted");
      });
      card.addEventListener("pointerleave", () => { card.style.transform = ""; card.classList.remove("lifted"); });
    });
  }

  document.getElementById("reset-day").addEventListener("click", () => {
    visited = [];
    save();
    applyStage();
  });

  applyStage();
})();
